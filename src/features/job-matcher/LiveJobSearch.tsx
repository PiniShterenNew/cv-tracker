"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ProfileSelection } from "@/lib/candidate-profile";
import { useDashboard } from "@/lib/dashboard-context";
import type { Job, MatchedJob, MatchResult } from "@/lib/job-matching";
import {
  newEntryId,
  type ExperienceLevel,
  type SearchHistoryEntry,
  type SearchOptions,
  type Seniority,
  type Workplace,
} from "@/lib/search-history";
import { downloadProfilePdf } from "@/lib/resume-export";

type LiveJob = Job & MatchResult;
type Status = "config" | "loading" | "done" | "error" | "aborted";
type SearchPlan = SearchOptions & { keywords: string[]; experience: ExperienceLevel };
type Stats = { fetched: number; filtered: number; matched: number; totalToMatch: number };
type ProcessLog = { id: string; label: string; detail?: string; state: "active" | "done" | "error" };

type StreamEvent =
  | { type: "status"; step: string; message: string; detail?: string }
  | { type: "analysis"; skills: string[]; roles: string[]; seniority: Seniority; domains: string[] }
  | { type: "search"; keywords: string[]; experience: ExperienceLevel; location: string; workplace: Workplace; limit: number }
  | { type: "stats"; fetched?: number; filtered?: number; matched?: number; totalToMatch?: number }
  | { type: "job"; matched: number; total: number; job: LiveJob }
  | { type: "result"; stats: { fetched: number; filtered: number; matched: number }; jobs: MatchedJob[]; maybeJobs: MatchedJob[] }
  | { type: "error"; message: string };

type Props = {
  cvText: string;
  candidateMeta: { fileName: string; candidateName?: string };
  selectionSnapshot: ProfileSelection;
  initialOptions?: SearchOptions;
  runOnMount?: boolean;
  onSearchCompleted: (entry: SearchHistoryEntry) => void;
};

const DEFAULT_OPTIONS: SearchOptions = { location: "Israel", workplace: "hybrid", limit: 50 };

function workplaceLabel(workplace: Workplace): string {
  if (workplace === "remote") return "מרחוק";
  if (workplace === "hybrid") return "היברידי";
  if (workplace === "office") return "מהמשרד";
  return "הכול";
}

function scoreColor(score: number) {
  if (score >= 0.8) return { bg: "bg-secondary-container/10", border: "border-secondary/20", text: "text-secondary" };
  if (score >= 0.6) return { bg: "bg-surface-container-high", border: "border-outline-variant", text: "text-on-surface-variant" };
  return { bg: "bg-error-container/20", border: "border-error/20", text: "text-error" };
}

function requirementTone(status: LiveJob["fit"]["requirements"][number]["status"]) {
  if (status === "match") return "bg-secondary-fixed/10 text-secondary border border-secondary/20";
  if (status === "partial") return "bg-surface-container-high text-on-surface-variant border border-outline-variant";
  return "bg-error-container/20 text-error border border-error/20";
}

function requirementLabel(status: LiveJob["fit"]["requirements"][number]["status"]): string {
  if (status === "match") return "מתאים";
  if (status === "partial") return "חלקי";
  return "פער";
}

function upsertProcessLog(logs: ProcessLog[], next: ProcessLog): ProcessLog[] {
  const completed = logs.map((log) => (log.state === "active" ? { ...log, state: "done" as const } : log));
  const index = completed.findIndex((log) => log.id === next.id);
  if (index === -1) return [...completed, next];
  return completed.map((log) => (log.id === next.id ? next : log));
}

export default function LiveJobSearch({
  cvText,
  candidateMeta,
  selectionSnapshot,
  initialOptions,
  runOnMount,
  onSearchCompleted,
}: Props) {
  const { registerSearchAbort, registerLocationFocus, session } = useDashboard();
  const [status, setStatus] = useState<Status>("config");
  const [message, setMessage] = useState("בחר אזור וסוג עבודה כדי להתחיל חיפוש מדויק.");
  const [options, setOptions] = useState<SearchOptions>(initialOptions ?? DEFAULT_OPTIONS);
  const [skills, setSkills] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [domains, setDomains] = useState<string[]>([]);
  const [seniority, setSeniority] = useState<Seniority>(null);
  const [searchPlan, setSearchPlan] = useState<SearchPlan | null>(null);
  const [processLogs, setProcessLogs] = useState<ProcessLog[]>([]);
  const [stats, setStats] = useState<Stats>({ fetched: 0, filtered: 0, matched: 0, totalToMatch: 0 });
  const [liveJobs, setLiveJobs] = useState<LiveJob[]>([]);
  const [topJobs, setTopJobs] = useState<MatchedJob[]>([]);
  const [maybeJobs, setMaybeJobs] = useState<MatchedJob[]>([]);
  const [selectedJobUrl, setSelectedJobUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const locationInputRef = useRef<HTMLInputElement | null>(null);
  const stateRef = useRef({ cvText, selectionSnapshot, candidateMeta, options });
  stateRef.current = { cvText, selectionSnapshot, candidateMeta, options };
  const onCompletedRef = useRef(onSearchCompleted);
  onCompletedRef.current = onSearchCompleted;

  useEffect(() => {
    registerLocationFocus(() => { locationInputRef.current?.focus(); locationInputRef.current?.select(); });
    return () => registerLocationFocus(null);
  }, [registerLocationFocus]);

  useEffect(() => {
    registerSearchAbort(() => abortRef.current?.abort());
    return () => registerSearchAbort(null);
  }, [registerSearchAbort]);

  const progress = useMemo(() => {
    if (status === "done") return 100;
    if (status === "config" || status === "aborted") return 0;
    if (stats.totalToMatch > 0) return 45 + (stats.matched / stats.totalToMatch) * 45;
    if (stats.filtered > 0) return 40;
    if (stats.fetched > 0) return 30;
    if (skills.length > 0) return 18;
    return 8;
  }, [skills.length, stats, status]);

  const livePreview = liveJobs.filter((job) => job.score >= 0.8);
  const jobsToShow = topJobs.length > 0 ? topJobs : livePreview;
  const allJobsForSelection = [...jobsToShow, ...maybeJobs];
  const selectedJob = allJobsForSelection.find((job) => job.url === selectedJobUrl) ?? null;
  const extractedTerms = [...roles, ...domains, ...skills].slice(0, 18);
  const canSearch = options.location.trim().length > 0 && status !== "loading";

  const resetResults = () => {
    setSkills([]); setRoles([]); setDomains([]); setSeniority(null);
    setSearchPlan(null); setProcessLogs([]);
    setStats({ fetched: 0, filtered: 0, matched: 0, totalToMatch: 0 });
    setLiveJobs([]); setTopJobs([]); setMaybeJobs([]);
    setSelectedJobUrl(null); setError("");
  };

  const abortSearch = () => { abortRef.current?.abort(); abortRef.current = null; };

  const runSearch = async () => {
    const cleanCv = stateRef.current.cvText.trim();
    if (!cleanCv) { setStatus("error"); setError("אין טקסט פרופיל לחיפוש. חזור להעלאת קורות חיים או סמן פרטים בפרופיל."); return; }

    const requestOptions: SearchOptions = {
      ...options,
      location: options.location.trim(),
      limit: Math.max(10, Math.min(100, Math.round(Number(options.limit) || 50))),
    };

    abortSearch();
    const controller = new AbortController();
    abortRef.current = controller;
    resetResults();
    setStatus("loading");
    setMessage("שולח בקשת חיפוש לשרת...");
    setProcessLogs([{ id: "connect", label: "מתחבר למנוע החיפוש", detail: `${requestOptions.location}, ${workplaceLabel(requestOptions.workplace)}, עד ${requestOptions.limit} משרות.`, state: "active" }]);

    let finalAnalysis = { skills: [] as string[], roles: [] as string[], domains: [] as string[], seniority: null as Seniority };
    let finalPlan: SearchPlan | null = null;

    try {
      const response = await fetch("/api/match-jobs/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvText: cleanCv, searchOptions: requestOptions }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "לא הצלחתי להתחיל את חיפוש המשרות.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as StreamEvent;
          if (event.type === "status") { setMessage(event.message); setProcessLogs((c) => upsertProcessLog(c, { id: event.step, label: event.message, detail: event.detail, state: "active" })); }
          if (event.type === "analysis") { setSkills(event.skills); setRoles(event.roles); setDomains(event.domains); setSeniority(event.seniority); finalAnalysis = { skills: event.skills, roles: event.roles, domains: event.domains, seniority: event.seniority }; }
          if (event.type === "search") { const plan = { keywords: event.keywords, experience: event.experience, location: event.location, workplace: event.workplace, limit: event.limit }; setSearchPlan(plan); finalPlan = plan; }
          if (event.type === "stats") { setStats((c) => ({ fetched: event.fetched ?? c.fetched, filtered: event.filtered ?? c.filtered, matched: event.matched ?? c.matched, totalToMatch: event.totalToMatch ?? c.totalToMatch })); }
          if (event.type === "job") { setStats((c) => ({ ...c, matched: event.matched, totalToMatch: event.total })); setLiveJobs((c) => [event.job, ...c].slice(0, 8)); }
          if (event.type === "result") {
            setStats({ fetched: event.stats.fetched, filtered: event.stats.filtered, matched: event.stats.matched, totalToMatch: event.stats.matched });
            setTopJobs(event.jobs); setMaybeJobs(event.maybeJobs);
            setMessage(event.jobs.length > 0 ? `נמצאו ${event.jobs.length} משרות עם התאמה מעל 80%.` : "לא נמצאו משרות מעל 80%. בדוק את הקטגוריה 'שווה לבדוק'.");
            setProcessLogs((c) => c.map((l) => ({ ...l, state: "done" as const })));
            setStatus("done");
            onCompletedRef.current({
              id: newEntryId(), createdAt: new Date().toISOString(),
              fileName: stateRef.current.candidateMeta.fileName,
              candidateName: stateRef.current.candidateMeta.candidateName,
              searchOptions: requestOptions, selectionSnapshot: stateRef.current.selectionSnapshot,
              filteredCvLength: cleanCv.length, analysis: finalAnalysis,
              searchPlan: finalPlan ?? { keywords: [], experience: "mid", ...requestOptions },
              stats: event.stats, topJobs: event.jobs, maybeJobs: event.maybeJobs,
            });
          }
          if (event.type === "error") throw new Error(event.message);
        }
      }
    } catch (err) {
      if (controller.signal.aborted) {
        setStatus("aborted"); setMessage("החיפוש בוטל לפני שהסתיים.");
        setProcessLogs((c) => upsertProcessLog(c, { id: "client-abort", label: "החיפוש בוטל", detail: "אפשר להריץ שוב עם אותם פרמטרים.", state: "error" }));
        return;
      }
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
      setProcessLogs((c) => upsertProcessLog(c, { id: "client-error", label: "החיפוש נעצר", detail: errorMessage, state: "error" }));
      setStatus("error");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const runOnMountFiredRef = useRef(false);
  useEffect(() => {
    if (!runOnMount || runOnMountFiredRef.current) return;
    runOnMountFiredRef.current = true;
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runOnMount]);

  return (
    <div className="flex flex-col gap-gutter">
      {/* Search form + Progress tracker */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
        {/* Search Form */}
        <div
          className="glass-card rounded-xl p-gutter lg:col-span-2 flex flex-col gap-stack-md"
          style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
        >
          <h3 className="font-display text-h3 text-on-surface border-b border-outline-variant pb-2 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">search</span>
            חיפוש משרות
            <span className="ms-auto text-metadata text-on-surface-variant font-normal">Ctrl+K</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-stack-md">
            <div className="flex flex-col gap-unit">
              <label className="text-metadata text-on-surface-variant">מיקום</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">location_on</span>
                <input
                  ref={locationInputRef}
                  value={options.location}
                  onChange={(e) => setOptions((c) => ({ ...c, location: e.target.value }))}
                  onKeyDown={(e) => { if (e.key === "Enter" && canSearch) runSearch(); }}
                  disabled={status === "loading"}
                  placeholder="Israel, Tel Aviv..."
                  className="w-full pl-3 pr-10 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-all text-body-sm outline-none disabled:opacity-60"
                />
              </div>
            </div>
            <div className="flex flex-col gap-unit">
              <label className="text-metadata text-on-surface-variant">סוג עבודה</label>
              <div className="relative">
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">work</span>
                <select
                  value={options.workplace}
                  onChange={(e) => setOptions((c) => ({ ...c, workplace: e.target.value as Workplace }))}
                  disabled={status === "loading"}
                  className="w-full pl-3 pr-10 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-all text-body-sm outline-none appearance-none disabled:opacity-60"
                >
                  <option value="hybrid">היברידי</option>
                  <option value="remote">מרחוק (Remote)</option>
                  <option value="office">משרד</option>
                  <option value="all">הכול</option>
                </select>
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[20px]">expand_more</span>
              </div>
            </div>
          </div>
          <div className="flex justify-between items-center gap-stack-md pt-stack-sm">
            <div className="flex gap-stack-md flex-wrap">
              <div className="flex flex-col gap-unit">
                <label className="text-metadata text-on-surface-variant">כמות משרות</label>
                <input
                  type="number" min={10} max={100} step={10}
                  value={options.limit}
                  onChange={(e) => setOptions((c) => ({ ...c, limit: Number(e.target.value) || 50 }))}
                  disabled={status === "loading"}
                  className="w-24 px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-all text-body-sm outline-none disabled:opacity-60"
                />
              </div>
              <div className="flex flex-col gap-unit">
                <label className="text-metadata text-on-surface-variant">רמה מבוקשת</label>
                <div className="relative">
                  <select
                    value={options.seniorityOverride ?? ""}
                    onChange={(e) => setOptions((c) => ({ ...c, seniorityOverride: (e.target.value || null) as typeof options.seniorityOverride }))}
                    disabled={status === "loading"}
                    className="pl-3 pr-8 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-all text-body-sm outline-none appearance-none disabled:opacity-60"
                  >
                    <option value="">לפי CV</option>
                    <option value="entry">Entry</option>
                    <option value="junior">Junior</option>
                    <option value="mid">Mid</option>
                    <option value="senior">Senior</option>
                    <option value="lead">Lead</option>
                  </select>
                  <span className="material-symbols-outlined absolute left-2 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[18px]">expand_more</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-stack-sm mt-auto">
              {status === "loading" && (
                <button type="button" onClick={abortSearch} className="flex items-center gap-2 border border-error/40 text-error px-4 py-2 rounded-lg text-body-sm hover:bg-error-container transition-colors">
                  <span className="material-symbols-outlined text-[18px]">stop_circle</span>
                  בטל
                </button>
              )}
              <button
                onClick={runSearch}
                disabled={!canSearch}
                className="bg-primary-container text-on-primary px-6 py-2 rounded-lg text-body-md font-medium flex items-center gap-2 hover:bg-surface-tint transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {status === "loading" ? "progress_activity" : "search"}
                </span>
                חפש משרות
              </button>
            </div>
          </div>
          {/* progress bar */}
          {status !== "config" && (
            <div className="w-full bg-surface-container-high rounded-full h-1.5 mt-1">
              <div className="bg-secondary h-1.5 rounded-full transition-all duration-300" style={{ width: `${Math.max(4, Math.min(100, progress))}%` }} />
            </div>
          )}
        </div>

        {/* Progress Tracker */}
        <div
          className="glass-card rounded-xl p-gutter flex flex-col gap-stack-md"
          style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
        >
          <div className="flex justify-between items-center border-b border-outline-variant pb-2">
            <h3 className="font-display text-h3 text-on-surface">Live Job Search</h3>
            <span className={`material-symbols-outlined text-secondary ${status === "loading" ? "animate-pulse" : ""}`}>radar</span>
          </div>
          <p className="text-body-sm text-on-surface-variant">{message}</p>
          {processLogs.length > 0 && (
            <div className="flex flex-col gap-2">
              {processLogs.slice(-4).map((log) => (
                <div key={log.id} className="flex items-center gap-2 text-body-sm">
                  {log.state === "active" ? (
                    <span className="material-symbols-outlined text-secondary text-[18px] animate-spin" style={{ animationDuration: "1s" }}>progress_activity</span>
                  ) : log.state === "error" ? (
                    <span className="material-symbols-outlined text-error text-[18px]">error</span>
                  ) : (
                    <span className="material-symbols-outlined text-secondary text-[18px]">check_circle</span>
                  )}
                  <span className={log.state === "active" ? "text-on-surface font-medium" : "text-on-surface-variant"}>{log.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Error */}
      {status === "error" && (
        <div className="bg-error-container/30 border border-error/20 rounded-xl p-gutter text-body-sm text-on-error-container">
          {error}
        </div>
      )}

      {/* Stats + Results */}
      {status !== "config" && status !== "aborted" && (
        <>
          {/* Stats Row */}
          <section className="grid grid-cols-2 md:grid-cols-4 gap-gutter">
            <StatCard icon="work_history" label="משרות שנמצאו" value={stats.fetched} />
            <StatCard icon="filter_alt" label="סוננו על ידי AI" value={stats.filtered} />
            <StatCard icon="psychology" label="נותחו לעומק" value={stats.totalToMatch > 0 ? `${stats.matched}/${stats.totalToMatch}` : stats.matched} />
            <StatCard icon="stars" label="התאמה מעל 80%" value={jobsToShow.length} accent />
          </section>

          {/* Search plan */}
          {searchPlan && (
            <section
              className="glass-card rounded-xl p-gutter"
              style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
            >
              <div className="flex items-center gap-2 mb-stack-md">
                <span className="material-symbols-outlined text-primary text-[20px]">location_on</span>
                <h3 className="font-display text-h3 text-on-surface">תוכנית החיפוש</h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-stack-sm mb-stack-md">
                {[
                  { label: "אזור", value: searchPlan.location },
                  { label: "עבודה", value: workplaceLabel(searchPlan.workplace) },
                  { label: "יעד", value: searchPlan.limit },
                  { label: "ניסיון", value: searchPlan.experience },
                ].map((item) => (
                  <div key={item.label} className="bg-surface-container rounded-lg p-stack-sm border border-outline-variant">
                    <p className="text-metadata text-on-surface-variant">{item.label}</p>
                    <p className="text-body-sm font-semibold text-on-surface mt-0.5">{item.value}</p>
                  </div>
                ))}
              </div>
              {searchPlan.keywords.length > 0 && (
                <div className="mb-stack-sm">
                  <p className="text-metadata text-on-surface-variant mb-2">שאילתות שנשלחו לחיפוש:</p>
                  <div className="flex flex-wrap gap-2">
                    {searchPlan.keywords.map((k) => (
                      <span key={k} className="px-3 py-1 bg-secondary-fixed/10 text-secondary border border-secondary/20 rounded-full text-metadata">{k}</span>
                    ))}
                  </div>
                </div>
              )}
              {extractedTerms.length > 0 && (
                <div>
                  <p className="text-metadata text-on-surface-variant mb-2">מה AI חילץ מהפרופיל:</p>
                  <div className="flex flex-wrap gap-2">
                    {extractedTerms.map((t) => (
                      <span key={t} className="px-3 py-1 bg-surface-container-high text-on-surface-variant border border-outline-variant rounded-full text-metadata">{t}</span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Job Results */}
          <section className="flex flex-col gap-stack-lg">
            {status === "done" && jobsToShow.length === 0 && maybeJobs.length === 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter text-center">
                <p className="text-body-md font-medium text-on-surface">לא נמצאו משרות מתאימות.</p>
                <p className="mt-1 text-body-sm text-on-surface-variant">נסה לשנות אזור, סוג עבודה, או להרחיב את הפרופיל המסונן.</p>
              </div>
            ) : (
              <>
                {/* Top Matches */}
                {jobsToShow.length > 0 && (
                  <div className="flex flex-col gap-stack-md">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-secondary">check_circle</span>
                      <h2 className="font-display text-h2 text-on-surface">התאמות מובילות</h2>
                      <span className="px-3 py-1 bg-secondary-fixed/20 text-secondary border border-secondary/30 rounded-full text-label-caps font-bold">מעל 80%</span>
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter">
                      {jobsToShow.map((job, index) => (
                        <JobCard
                          key={`top-${job.url}-${index}`}
                          job={job}
                          rank={("rank" in job ? (job as MatchedJob).rank : null) ?? index + 1}
                          isTop
                          selectedUrl={selectedJobUrl}
                          onSelect={setSelectedJobUrl}
                          session={session}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {status === "loading" && livePreview.length === 0 && (
                  <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-secondary animate-spin" style={{ animationDuration: "1s" }}>progress_activity</span>
                    משרות עם התאמה מעל 80% יופיעו כאן תוך כדי הניתוח.
                  </div>
                )}

                {/* Maybe Jobs */}
                {maybeJobs.length > 0 && (
                  <div className="flex flex-col gap-stack-md">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-on-surface-variant">warning</span>
                      <h2 className="font-display text-h2 text-on-surface">שווה לבדוק</h2>
                      <span className="px-3 py-1 bg-surface-container-high text-on-surface-variant border border-outline-variant rounded-full text-label-caps font-bold">65–79%</span>
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter">
                      {maybeJobs.map((job, index) => (
                        <JobCard
                          key={`maybe-${job.url}-${index}`}
                          job={job}
                          rank={("rank" in job ? (job as MatchedJob).rank : null) ?? index + 1}
                          isTop={false}
                          selectedUrl={selectedJobUrl}
                          onSelect={setSelectedJobUrl}
                          session={session}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ icon, label, value, accent }: { icon: string; label: string; value: number | string; accent?: boolean }) {
  return (
    <div
      className={[
        "glass-card rounded-xl p-stack-md flex items-center gap-stack-md",
        accent ? "border-secondary/30 ai-glow bg-surface-container-lowest" : "",
      ].join(" ")}
      style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
    >
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${accent ? "bg-secondary-container/20 text-secondary" : "bg-surface-container text-primary"}`}>
        <span className="material-symbols-outlined" style={accent ? { fontVariationSettings: "'FILL' 1" } : {}}>{icon}</span>
      </div>
      <div>
        <p className="text-metadata text-on-surface-variant">{label}</p>
        <p className={`font-display text-h2 ${accent ? "text-secondary" : "text-on-surface"}`}>{value}</p>
      </div>
    </div>
  );
}

type JobCardProps = {
  job: LiveJob | MatchedJob;
  rank: number;
  isTop: boolean;
  selectedUrl: string | null;
  onSelect: (url: string | null) => void;
  session: ReturnType<typeof useDashboard>["session"];
};

function JobCard({ job, rank, isTop, selectedUrl, onSelect, session }: JobCardProps) {
  const isSelected = selectedUrl === job.url;
  const color = scoreColor(job.score);
  const pct = Math.round(job.score * 100);

  const rankBg = isTop
    ? rank === 1 ? "bg-secondary text-on-secondary"
    : rank <= 3 ? "bg-secondary/80 text-on-secondary"
    : "bg-secondary-fixed/20 text-secondary border border-secondary/30"
    : "bg-surface-container-high text-on-surface-variant border border-outline-variant";

  return (
    <article
      className={[
        "glass-card rounded-xl p-gutter flex flex-col hover:shadow-card-hover transition-shadow relative overflow-hidden",
        isTop ? "border-l-4 border-l-secondary" : "",
        isSelected ? "ring-2 ring-secondary/30" : "",
      ].join(" ")}
    >
      {isTop && <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-secondary-fixed to-transparent opacity-20 pointer-events-none" />}

      <div className="flex justify-between items-start mb-stack-md">
        <div className="flex gap-stack-md items-start">
          {/* Rank circle */}
          <div className={`w-9 h-9 rounded-full flex items-center justify-center text-body-sm font-bold shrink-0 ${rankBg}`}>
            {rank}
          </div>
          <div>
            <h3 className="font-display text-h3 text-on-surface">{job.title}</h3>
            <p className="text-body-sm text-on-surface-variant">{job.company}{job.location ? ` · ${job.location}` : ""}</p>
          </div>
        </div>
        {/* Score badge */}
        <div className={`flex flex-col items-center px-3 py-2 rounded-lg border ${color.bg} ${color.border}`}>
          <span className="text-label-caps text-on-surface-variant uppercase tracking-wider">AI Match</span>
          <span className={`font-display text-h2 ${color.text}`}>{pct}%</span>
        </div>
      </div>

      {/* Reason */}
      <p className="text-body-sm text-on-surface-variant mb-stack-md flex-1">{job.reason}</p>

      {/* Actions */}
      <div className="flex gap-stack-sm border-t border-outline-variant pt-stack-sm mt-auto flex-wrap">
        <button
          type="button"
          onClick={() => onSelect(isSelected ? null : job.url)}
          className="flex-1 bg-transparent border border-primary text-primary text-body-sm py-2 rounded-lg hover:bg-surface-container-lowest transition-colors"
        >
          פרטי התאמה
        </button>
        {session && (
          <button
            type="button"
            onClick={() => downloadProfilePdf(session.profile, job)}
            className="flex-1 bg-[#10b981] text-white text-body-sm py-2 rounded-lg hover:bg-[#059669] transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            צור CV מותאם
          </button>
        )}
        <a
          href={job.url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 border border-outline-variant text-on-surface-variant px-3 py-2 rounded-lg text-body-sm hover:bg-surface-container transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">open_in_new</span>
          פתח
        </a>
      </div>

      {/* Expanded detail */}
      {isSelected && <JobDetail job={job as LiveJob} />}
    </article>
  );
}

function JobDetail({ job }: { job: LiveJob }) {
  const pct = Math.round(job.score * 100);
  return (
    <div className="mt-stack-md border-t border-outline-variant pt-stack-md">
      <div className="flex flex-col lg:flex-row gap-gutter">
        {/* Left: Requirements breakdown */}
        <div className="lg:w-2/3 bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md">
          <div className="flex items-center justify-between mb-stack-md">
            <h3 className="font-display text-h3 text-on-surface">פירוק דרישות</h3>
            {/* Circular score */}
            <div className="relative w-16 h-16">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path className="text-surface-container-high" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="100, 100" strokeWidth="3" />
                <path className="text-primary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${pct}, 100`} strokeLinecap="round" strokeWidth="3" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-body-sm font-bold text-primary">{pct}%</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {job.fit.requirements.length > 0 ? job.fit.requirements.map((item, i) => (
              <div key={`${item.requirement}-${i}`} className="rounded-lg border border-outline-variant bg-surface p-stack-sm">
                <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
                  <p className="text-body-sm font-medium text-on-surface">{item.requirement}</p>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-metadata font-bold ${requirementTone(item.status)}`}>
                    {requirementLabel(item.status)}
                  </span>
                </div>
                <p className="mt-1 text-metadata text-on-surface-variant leading-5">{item.evidence}</p>
              </div>
            )) : <p className="text-body-sm text-on-surface-variant">אין פירוק דרישות למשרה הזו.</p>}
          </div>
        </div>

        {/* Right: Strengths / Gaps / Recommendations */}
        <div className="lg:w-1/3 flex flex-col gap-stack-md">
          <InsightBlock icon="thumb_up" iconColor="text-secondary" title="חוזקות" items={job.fit.strengths} />
          <InsightBlock icon="trending_down" iconColor="text-tertiary" title="פערים" items={job.fit.gaps} />
          <InsightBlock icon="lightbulb" iconColor="text-primary" title="המלצות לשיפור" items={job.fit.recommendations} />
        </div>
      </div>
    </div>
  );
}

function InsightBlock({ icon, iconColor, title, items }: { icon: string; iconColor: string; title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md">
      <div className="flex items-center gap-2 mb-stack-sm">
        <span className={`material-symbols-outlined text-[18px] ${iconColor}`}>{icon}</span>
        <h4 className="text-metadata font-bold text-on-surface">{title}</h4>
      </div>
      <ul className="flex flex-col gap-1">
        {items.map((item, i) => <li key={`${item}-${i}`} className="text-body-sm text-on-surface-variant">{item}</li>)}
      </ul>
    </div>
  );
}

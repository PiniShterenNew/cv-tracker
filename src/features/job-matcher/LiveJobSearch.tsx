"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Radar,
  Search,
  ShieldCheck,
  TriangleAlert,
  X,
} from "lucide-react";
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

type SearchPlan = SearchOptions & {
  keywords: string[];
  experience: ExperienceLevel;
};

type Stats = {
  fetched: number;
  filtered: number;
  matched: number;
  totalToMatch: number;
};

type ProcessLog = {
  id: string;
  label: string;
  detail?: string;
  state: "active" | "done" | "error";
};

type StreamEvent =
  | { type: "status"; step: string; message: string; detail?: string }
  | {
      type: "analysis";
      skills: string[];
      roles: string[];
      seniority: Seniority;
      domains: string[];
    }
  | {
      type: "search";
      keywords: string[];
      experience: ExperienceLevel;
      location: string;
      workplace: Workplace;
      limit: number;
    }
  | {
      type: "stats";
      fetched?: number;
      filtered?: number;
      matched?: number;
      totalToMatch?: number;
    }
  | { type: "job"; matched: number; total: number; job: LiveJob }
  | {
      type: "result";
      stats: { fetched: number; filtered: number; matched: number };
      jobs: MatchedJob[];
    }
  | { type: "error"; message: string };

type Props = {
  cvText: string;
  candidateMeta: { fileName: string; candidateName?: string };
  selectionSnapshot: ProfileSelection;
  initialOptions?: SearchOptions;
  runOnMount?: boolean;
  onSearchCompleted: (entry: SearchHistoryEntry) => void;
};

const DEFAULT_OPTIONS: SearchOptions = {
  location: "Israel",
  workplace: "hybrid",
  limit: 50,
};

function scoreTone(score: number): string {
  if (score >= 0.8) return "border-green-500/30 bg-green-500/10 text-green-300";
  if (score >= 0.6) return "border-yellow-500/30 bg-yellow-500/10 text-yellow-300";
  return "border-red-500/30 bg-red-500/10 text-red-300";
}

function requirementTone(status: LiveJob["fit"]["requirements"][number]["status"]): string {
  if (status === "match") return "border-green-500/30 bg-green-500/10 text-green-300";
  if (status === "partial") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-300";
  return "border-red-500/30 bg-red-500/10 text-red-300";
}

function requirementLabel(status: LiveJob["fit"]["requirements"][number]["status"]): string {
  if (status === "match") return "מתאים";
  if (status === "partial") return "חלקי";
  return "פער";
}

function workplaceLabel(workplace: Workplace): string {
  if (workplace === "remote") return "רימוט";
  if (workplace === "hybrid") return "הייבריד";
  if (workplace === "office") return "מהמשרד";
  return "הכול";
}

function upsertProcessLog(logs: ProcessLog[], next: ProcessLog): ProcessLog[] {
  const completed = logs.map((log) =>
    log.state === "active" ? { ...log, state: "done" as const } : log
  );
  const idx = completed.findIndex((log) => log.id === next.id);
  if (idx === -1) return [...completed, next];
  return completed.map((log) => (log.id === next.id ? next : log));
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
      <div
        className="h-full rounded-full bg-green-400 transition-all duration-300"
        style={{ width: `${Math.max(8, Math.min(100, value))}%` }}
      />
    </div>
  );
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
  const [message, setMessage] = useState("בחר איפה ואיך לחפש משרות.");
  const [options, setOptions] = useState<SearchOptions>(initialOptions ?? DEFAULT_OPTIONS);
  const [skills, setSkills] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [domains, setDomains] = useState<string[]>([]);
  const [seniority, setSeniority] = useState<Seniority>(null);
  const [searchPlan, setSearchPlan] = useState<SearchPlan | null>(null);
  const [processLogs, setProcessLogs] = useState<ProcessLog[]>([]);
  const [stats, setStats] = useState<Stats>({
    fetched: 0,
    filtered: 0,
    matched: 0,
    totalToMatch: 0,
  });
  const [liveJobs, setLiveJobs] = useState<LiveJob[]>([]);
  const [topJobs, setTopJobs] = useState<MatchedJob[]>([]);
  const [selectedJobUrl, setSelectedJobUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const locationInputRef = useRef<HTMLInputElement | null>(null);

  // Latest values that the abort/focus callbacks need without re-registering each render.
  const stateRef = useRef({
    cvText,
    selectionSnapshot,
    candidateMeta,
    options,
  });
  stateRef.current = { cvText, selectionSnapshot, candidateMeta, options };

  const onCompletedRef = useRef(onSearchCompleted);
  onCompletedRef.current = onSearchCompleted;

  // Register the location-focus callback once.
  useEffect(() => {
    registerLocationFocus(() => {
      locationInputRef.current?.focus();
      locationInputRef.current?.select();
    });
    return () => registerLocationFocus(null);
  }, [registerLocationFocus]);

  const progress = useMemo(() => {
    if (status === "done") return 100;
    if (status === "config" || status === "aborted") return 0;
    if (stats.totalToMatch > 0) return 45 + (stats.matched / stats.totalToMatch) * 45;
    if (stats.filtered > 0) return 40;
    if (stats.fetched > 0) return 30;
    if (skills.length > 0) return 18;
    return 8;
  }, [skills.length, stats, status]);

  const jobsToShow =
    topJobs.length > 0 ? topJobs : liveJobs.filter((job) => job.score >= 0.45);
  const selectedJob = jobsToShow.find((job) => job.url === selectedJobUrl) ?? null;
  const extractedTerms = [...roles, ...domains, ...skills].slice(0, 18);
  const canSearch =
    options.location.trim().length > 0 && status !== "loading";

  const resetResults = () => {
    setSkills([]);
    setRoles([]);
    setDomains([]);
    setSeniority(null);
    setSearchPlan(null);
    setProcessLogs([]);
    setStats({ fetched: 0, filtered: 0, matched: 0, totalToMatch: 0 });
    setLiveJobs([]);
    setTopJobs([]);
    setSelectedJobUrl(null);
    setError("");
  };

  const abortSearch = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  };

  useEffect(() => {
    registerSearchAbort(() => {
      if (abortRef.current) abortRef.current.abort();
    });
    return () => registerSearchAbort(null);
  }, [registerSearchAbort]);

  const runSearch = async () => {
    const cleanCv = stateRef.current.cvText.trim();
    if (!cleanCv) {
      setStatus("error");
      setError("אין טקסט פרופיל לחיפוש. סמן לפחות כישור אחד או חזור להעלאת קורות חיים.");
      return;
    }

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
    setProcessLogs([
      {
        id: "connect",
        label: "מתחבר לשרת החיפוש",
        detail: `מחפש באזור ${requestOptions.location}, במצב ${workplaceLabel(requestOptions.workplace)}, עד ${requestOptions.limit} משרות.`,
        state: "active",
      },
    ]);

    let finalAnalysis = { skills: [] as string[], roles: [] as string[], domains: [] as string[], seniority: null as Seniority };
    let finalPlan: SearchPlan | null = null;

    try {
      const response = await fetch("/api/match-jobs/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvText: cleanCv, searchOptions: requestOptions }),
        signal: controller.signal,
      });

      setProcessLogs((current) =>
        upsertProcessLog(current, {
          id: "connect",
          label: "השרת קיבל את בקשת החיפוש",
          detail: `סטטוס HTTP ${response.status}. מתחיל לקרוא עדכונים חיים.`,
          state: "done",
        })
      );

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

          if (event.type === "status") {
            setMessage(event.message);
            setProcessLogs((current) =>
              upsertProcessLog(current, {
                id: event.step,
                label: event.message,
                detail: event.detail,
                state: "active",
              })
            );
          }

          if (event.type === "analysis") {
            setSkills(event.skills);
            setRoles(event.roles);
            setDomains(event.domains);
            setSeniority(event.seniority);
            finalAnalysis = {
              skills: event.skills,
              roles: event.roles,
              domains: event.domains,
              seniority: event.seniority,
            };
          }

          if (event.type === "search") {
            const plan: SearchPlan = {
              keywords: event.keywords,
              experience: event.experience,
              location: event.location,
              workplace: event.workplace,
              limit: event.limit,
            };
            setSearchPlan(plan);
            finalPlan = plan;
          }

          if (event.type === "stats") {
            setStats((current) => ({
              fetched: event.fetched ?? current.fetched,
              filtered: event.filtered ?? current.filtered,
              matched: event.matched ?? current.matched,
              totalToMatch: event.totalToMatch ?? current.totalToMatch,
            }));
          }

          if (event.type === "job") {
            setStats((current) => ({
              ...current,
              matched: event.matched,
              totalToMatch: event.total,
            }));
            setLiveJobs((current) => [event.job, ...current].slice(0, 8));
          }

          if (event.type === "result") {
            setStats({
              fetched: event.stats.fetched,
              filtered: event.stats.filtered,
              matched: event.stats.matched,
              totalToMatch: event.stats.matched,
            });
            setTopJobs(event.jobs);
            setMessage("החיפוש הסתיים. אלו המשרות הכי מתאימות.");
            setProcessLogs((current) => current.map((log) => ({ ...log, state: "done" })));
            setStatus("done");

            const entry: SearchHistoryEntry = {
              id: newEntryId(),
              createdAt: new Date().toISOString(),
              fileName: stateRef.current.candidateMeta.fileName,
              candidateName: stateRef.current.candidateMeta.candidateName,
              searchOptions: requestOptions,
              selectionSnapshot: stateRef.current.selectionSnapshot,
              filteredCvLength: cleanCv.length,
              analysis: finalAnalysis,
              searchPlan: finalPlan ?? {
                keywords: [],
                experience: "mid",
                ...requestOptions,
              },
              stats: event.stats,
              topJobs: event.jobs,
            };
            onCompletedRef.current(entry);
          }

          if (event.type === "error") throw new Error(event.message);
        }
      }
    } catch (err) {
      if (controller.signal.aborted) {
        setStatus("aborted");
        setMessage("החיפוש בוטל לפני שהסתיים.");
        setProcessLogs((current) =>
          upsertProcessLog(current, {
            id: "client-abort",
            label: "החיפוש בוטל",
            detail: "תוצאות חלקיות נמחקו. אפשר להריץ שוב.",
            state: "error",
          })
        );
        return;
      }
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
      setProcessLogs((current) =>
        upsertProcessLog(current, {
          id: "client-error",
          label: "החיפוש נעצר",
          detail: errorMessage,
          state: "error",
        })
      );
      setStatus("error");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  // Auto-run on mount when requested by a rerun.
  const runOnMountFiredRef = useRef(false);
  useEffect(() => {
    if (!runOnMount || runOnMountFiredRef.current) return;
    runOnMountFiredRef.current = true;
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runOnMount]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-green-500/20 bg-green-500/10">
            {status === "done" ? (
              <CheckCircle2 className="h-5 w-5 text-green-400" />
            ) : status === "error" ? (
              <AlertCircle className="h-5 w-5 text-red-300" />
            ) : (
              <Radar className="h-5 w-5 text-green-400" />
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-white">חיפוש משרות חי</h1>
            <p className="text-sm text-slate-400">{message}</p>
          </div>
          {status === "loading" && (
            <button
              type="button"
              onClick={abortSearch}
              className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/20"
            >
              <X className="h-4 w-4" />
              בטל חיפוש (Esc)
            </button>
          )}
        </div>
        <ProgressBar value={progress} />
      </header>

      <section className="glass rounded-lg p-5">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-green-400" />
          <h2 className="text-sm font-semibold text-white">איפה לחפש</h2>
          <span className="ms-auto text-xs text-slate-500">⌘/Ctrl + K</span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[1.2fr_1fr_0.6fr_auto] md:items-end">
          <label className="flex flex-col gap-2">
            <span className="text-xs text-slate-500">מדינה / עיר / אזור</span>
            <input
              ref={locationInputRef}
              value={options.location}
              onChange={(event) =>
                setOptions((current) => ({ ...current, location: event.target.value }))
              }
              onKeyDown={(event) => {
                if (event.key === "Enter" && canSearch) {
                  event.preventDefault();
                  runSearch();
                }
              }}
              disabled={status === "loading"}
              placeholder="Israel, Tel Aviv, Jerusalem..."
              className="rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white outline-none focus:border-green-500/40 disabled:opacity-60"
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-xs text-slate-500">אופן עבודה</span>
            <select
              value={options.workplace}
              onChange={(event) =>
                setOptions((current) => ({
                  ...current,
                  workplace: event.target.value as Workplace,
                }))
              }
              disabled={status === "loading"}
              className="rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white outline-none focus:border-green-500/40 disabled:opacity-60"
            >
              <option value="hybrid">הייבריד</option>
              <option value="remote">רימוט</option>
              <option value="office">מהמשרד</option>
              <option value="all">הכול</option>
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-xs text-slate-500">כמות</span>
            <input
              type="number"
              min={10}
              max={100}
              step={10}
              value={options.limit}
              onChange={(event) =>
                setOptions((current) => ({
                  ...current,
                  limit: Number(event.target.value) || 50,
                }))
              }
              disabled={status === "loading"}
              className="rounded-lg border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white outline-none focus:border-green-500/40 disabled:opacity-60"
            />
          </label>

          <button
            onClick={runSearch}
            disabled={!canSearch}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-green-500 px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-green-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {status === "loading" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            חפש
          </button>
        </div>
      </section>

      {status === "error" && (
        <section className="rounded-lg border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-300">
          {error}
        </section>
      )}

      {status !== "config" && status !== "aborted" && (
        <>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="נשלפו מ-Apify" value={stats.fetched} />
            <Stat label="עברו סינון" value={stats.filtered} />
            <Stat
              label="נותחו ב-AI"
              value={
                stats.totalToMatch > 0
                  ? `${stats.matched}/${stats.totalToMatch}`
                  : stats.matched
              }
            />
            <Stat label="תוצאות" value={jobsToShow.length} />
          </section>

          <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
            <div className="glass rounded-lg p-5">
              <div className="flex items-center gap-2">
                <Radar className="h-4 w-4 text-green-400" />
                <h2 className="text-sm font-semibold text-white">תהליך החיפוש</h2>
              </div>
              <div className="mt-4 flex flex-col gap-3">
                {processLogs.map((log) => (
                  <div key={log.id} className="rounded-lg border border-white/10 bg-black/15 p-3">
                    <div className="flex items-center gap-2 text-sm font-medium text-white">
                      {log.state === "active" ? (
                        <Loader2 className="h-4 w-4 animate-spin text-green-400" />
                      ) : log.state === "error" ? (
                        <AlertCircle className="h-4 w-4 text-red-300" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-green-400" />
                      )}
                      {log.label}
                    </div>
                    {log.detail && (
                      <p className="mt-1 text-xs leading-5 text-slate-500">{log.detail}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="glass rounded-lg p-5">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-green-400" />
                <h2 className="text-sm font-semibold text-white">פרטי החיפוש</h2>
              </div>

              <div className="mt-4 flex flex-col gap-4">
                {searchPlan && (
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                    <MiniStat label="אזור" value={searchPlan.location} />
                    <MiniStat label="אופן עבודה" value={workplaceLabel(searchPlan.workplace)} />
                    <MiniStat label="יעד שליפה" value={searchPlan.limit} />
                    <MiniStat label="רמת ניסיון" value={searchPlan.experience} />
                  </div>
                )}

                {searchPlan && (
                  <TagGroup title="מילות חיפוש ל-Apify" items={searchPlan.keywords} />
                )}
                {extractedTerms.length > 0 && (
                  <TagGroup title="מה AI חילץ מהפרופיל" items={extractedTerms} />
                )}

                {seniority && (
                  <p className="text-xs text-slate-500">
                    רמת ניסיון מזוהה:{" "}
                    <span className="text-slate-300">{seniority}</span>
                  </p>
                )}
              </div>
            </div>
          </section>

          {status === "loading" && (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              החיפוש עדיין רץ. משרות שעוברות התאמה טובה יופיעו כאן תוך כדי.
            </div>
          )}

          <section className="flex flex-col gap-3">
            {jobsToShow.length === 0 && status === "done" ? (
              <div className="glass rounded-lg p-6 text-sm text-slate-300">
                לא נמצאו משרות שעברו את סף ההתאמה. אפשר לשנות מיקום או אופן עבודה ולהריץ שוב.
              </div>
            ) : (
              jobsToShow.map((job, index) => (
                <article
                  key={`${job.url}-${index}`}
                  className={`glass glass-hover flex flex-col gap-4 rounded-lg p-5 ${
                    selectedJob?.url === job.url ? "border-green-500/40" : ""
                  }`}
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                        <BriefcaseBusiness className="h-5 w-5 text-green-400" />
                      </div>
                      <div>
                        <h2 className="text-base font-semibold text-white">{job.title}</h2>
                        <p className="text-sm text-slate-400">
                          {job.company}
                          {job.location ? ` · ${job.location}` : ""}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`self-start rounded-lg border px-3 py-1.5 text-sm font-bold ${scoreTone(job.score)}`}
                    >
                      {Math.round(job.score * 100)}%
                    </div>
                  </div>

                  <p className="text-sm leading-6 text-slate-300">{job.reason}</p>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedJobUrl(selectedJob?.url === job.url ? null : job.url)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-green-500/30 hover:text-green-300"
                    >
                      <FileText className="h-4 w-4" />
                      מסך משרה
                    </button>
                    {session && (
                      <button
                        type="button"
                        onClick={() => downloadProfilePdf(session.profile, job)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-green-500 px-3 py-2 text-sm font-semibold text-black transition-colors hover:bg-green-400"
                      >
                        <Download className="h-4 w-4" />
                        צור קורות חיים מותאמים
                      </button>
                    )}
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-green-400 transition-colors hover:border-green-500/30 hover:text-green-300"
                    >
                      פתח משרה
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>

                  {selectedJob?.url === job.url && <JobDetail job={job} />}
                </article>
              ))
            )}
          </section>
        </>
      )}
    </div>
  );
}

function JobDetail({ job }: { job: LiveJob }) {
  return (
    <div className="mt-1 border-t border-white/10 pt-4">
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-lg border border-white/10 bg-black/15 p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">פירוק התאמה מול דרישות המשרה</h3>
            <span className={`rounded-lg border px-3 py-1 text-sm font-bold ${scoreTone(job.score)}`}>
              {Math.round(job.score * 100)}%
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {job.fit.requirements.length > 0 ? (
              job.fit.requirements.map((item, index) => (
                <div
                  key={`${item.requirement}-${index}`}
                  className="rounded-lg border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <p className="text-sm font-medium text-white">{item.requirement}</p>
                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-bold ${requirementTone(item.status)}`}
                    >
                      {requirementLabel(item.status)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-400">{item.evidence}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">
                אין עדיין פירוק דרישות למשרה הזו. חיפוש חדש יפיק פירוט מלא.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <InsightList
            icon={<ShieldCheck className="h-4 w-4 text-green-400" />}
            title="חוזקות"
            items={job.fit.strengths}
          />
          <InsightList
            icon={<TriangleAlert className="h-4 w-4 text-yellow-300" />}
            title="פערים"
            items={job.fit.gaps}
          />
          <InsightList
            icon={<FileText className="h-4 w-4 text-sky-300" />}
            title="מה לשפר לפני הגשה"
            items={job.fit.recommendations}
          />
        </div>
      </div>
    </div>
  );
}

function InsightList({
  icon,
  title,
  items,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/15 p-4">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold text-white">{title}</h3>
      </div>
      {items.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-2">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="text-sm leading-6 text-slate-300">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-500">אין פריטים להצגה.</p>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="glass rounded-lg p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function TagGroup({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-slate-500">{title}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span
            key={item}
            className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  BriefcaseBusiness,
  Calendar,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileText,
  FileJson,
  History as HistoryIcon,
  MapPin,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { useDashboard } from "@/lib/dashboard-context";
import {
  exportHistoryEntryAsCsv,
  exportHistoryEntryAsJson,
  type SearchHistoryEntry,
} from "@/lib/search-history";
import { downloadProfilePdf } from "@/lib/resume-export";

function workplaceLabel(workplace: string): string {
  if (workplace === "remote") return "רימוט";
  if (workplace === "hybrid") return "הייבריד";
  if (workplace === "office") return "מהמשרד";
  return "הכול";
}

function scoreTone(score: number): string {
  if (score >= 0.8) return "border-green-500/30 bg-green-500/10 text-green-300";
  if (score >= 0.6) return "border-yellow-500/30 bg-yellow-500/10 text-yellow-300";
  return "border-red-500/30 bg-red-500/10 text-red-300";
}

function requirementLabel(status: SearchHistoryEntry["topJobs"][number]["fit"]["requirements"][number]["status"]): string {
  if (status === "match") return "מתאים";
  if (status === "partial") return "חלקי";
  return "פער";
}

function requirementTone(status: SearchHistoryEntry["topJobs"][number]["fit"]["requirements"][number]["status"]): string {
  if (status === "match") return "border-green-500/30 bg-green-500/10 text-green-300";
  if (status === "partial") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-300";
  return "border-red-500/30 bg-red-500/10 text-red-300";
}

function JobFitSummary({ job }: { job: SearchHistoryEntry["topJobs"][number] }) {
  return (
    <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.03] p-3">
      {job.fit.requirements.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-500">דרישות מול הפרופיל</p>
          <div className="flex flex-col gap-2">
            {job.fit.requirements.map((item, index) => (
              <div key={`${item.requirement}-${index}`} className="rounded-md border border-white/10 p-2">
                <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
                  <p className="text-xs font-medium text-white">{item.requirement}</p>
                  <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold ${requirementTone(item.status)}`}>
                    {requirementLabel(item.status)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-slate-400">{item.evidence}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <MiniList title="חוזקות" items={job.fit.strengths} />
        <MiniList title="פערים" items={job.fit.gaps} />
      </div>
      {job.fit.recommendations.length > 0 && (
        <MiniList title="שיפורים להגשה" items={job.fit.recommendations} />
      )}
    </div>
  );
}

function MiniList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-slate-500">{title}</p>
      {items.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="text-xs leading-5 text-slate-300">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-slate-500">אין פריטים.</p>
      )}
    </div>
  );
}

export default function HistoryView() {
  const { history, removeHistory, clearHistory, requestRerun, setView, session } = useDashboard();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [expandedJob, setExpandedJob] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  const handleRerun = (entry: SearchHistoryEntry) => {
    requestRerun({
      searchOptions: entry.searchOptions,
      selection: entry.selectionSnapshot,
    });
    setView("search");
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-white">
            <HistoryIcon className="h-5 w-5 text-green-400" />
            היסטוריית חיפושים
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            עד 20 חיפושים אחרונים. הריצו מחדש, ייצאו ל-CSV/JSON, או נקו את הרשימה.
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmingClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    clearHistory();
                    setConfirmingClear(false);
                  }}
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20"
                >
                  אישור מחיקה
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-400 hover:text-white"
                >
                  ביטול
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 hover:border-red-500/30 hover:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                נקה הכל
              </button>
            )}
          </div>
        )}
      </header>

      {history.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-300">
          <HistoryIcon className="mx-auto h-8 w-8 text-slate-600" />
          <p className="mt-3">לא הרצת עדיין חיפוש. כל חיפוש שיסתיים יישמר כאן אוטומטית.</p>
          <button
            type="button"
            onClick={() => setView("search")}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-green-500 px-4 py-2 text-sm font-semibold text-black hover:bg-green-400"
          >
            הרץ חיפוש ראשון
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {history.map((entry) => {
            const isExpanded = expanded === entry.id;
            const date = new Date(entry.createdAt).toLocaleString("he-IL", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <article
                key={entry.id}
                className="glass flex flex-col gap-3 rounded-lg p-5"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {entry.searchOptions.location}
                      </span>
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5">
                        {workplaceLabel(entry.searchOptions.workplace)}
                      </span>
                      <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5">
                        עד {entry.searchOptions.limit}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-baseline gap-3">
                      <p className="text-base font-semibold text-white">
                        {entry.stats.matched} משרות עברו AI
                      </p>
                      <p className="text-xs text-slate-500">
                        מתוך {entry.stats.fetched} שנשלפו · {entry.topJobs.length} בראש
                      </p>
                    </div>

                    {entry.topJobs.length > 0 && (
                      <p className="mt-2 line-clamp-2 text-sm text-slate-400">
                        {entry.topJobs
                          .slice(0, 3)
                          .map((job) => `${job.title} @ ${job.company}`)
                          .join(" · ")}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRerun(entry)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-green-500 px-3 py-2 text-xs font-semibold text-black hover:bg-green-400"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      הרץ מחדש
                    </button>
                    <button
                      type="button"
                      onClick={() => exportHistoryEntryAsCsv(entry)}
                      title="ייצא ל-CSV"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-slate-300 hover:border-white/20 hover:text-white"
                    >
                      <Download className="h-3.5 w-3.5" />
                      CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => exportHistoryEntryAsJson(entry)}
                      title="ייצא ל-JSON"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-slate-300 hover:border-white/20 hover:text-white"
                    >
                      <FileJson className="h-3.5 w-3.5" />
                      JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpanded(isExpanded ? null : entry.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-slate-300 hover:border-white/20 hover:text-white"
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                      {isExpanded ? "סגור" : "הצג"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeHistory(entry.id)}
                      title="מחק רשומה"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-slate-400 hover:border-red-500/30 hover:text-red-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-white/5 pt-3">
                    {entry.searchPlan.keywords.length > 0 && (
                      <div className="mb-3">
                        <p className="mb-1.5 text-xs font-semibold text-slate-500">
                          מילות חיפוש ל-Apify
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {entry.searchPlan.keywords.map((kw) => (
                            <span
                              key={kw}
                              className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-slate-300"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col gap-2">
                      {entry.topJobs.map((job) => (
                        <div
                          key={`${entry.id}-${job.url}-${job.rank}`}
                          className="rounded-lg border border-white/10 bg-black/15 p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2">
                              <BriefcaseBusiness className="mt-0.5 h-4 w-4 shrink-0 text-green-400" />
                              <div>
                                <p className="text-sm font-semibold text-white">
                                  {job.title}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {job.company}
                                  {job.location ? ` · ${job.location}` : ""}
                                </p>
                              </div>
                            </div>
                            <div
                              className={`rounded-md border px-2 py-0.5 text-xs font-bold ${scoreTone(job.score)}`}
                            >
                              {Math.round(job.score * 100)}%
                            </div>
                          </div>
                          <p className="mt-1.5 text-xs leading-5 text-slate-400">
                            {job.reason}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const key = `${entry.id}-${job.url}-${job.rank}`;
                                setExpandedJob(expandedJob === key ? null : key);
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs text-slate-300 hover:border-green-500/30 hover:text-green-300"
                            >
                              <FileText className="h-3 w-3" />
                              פירוט
                            </button>
                            {session && (
                              <button
                                type="button"
                                onClick={() => downloadProfilePdf(session.profile, job)}
                                className="inline-flex items-center gap-1 rounded-md bg-green-500 px-2 py-1 text-xs font-semibold text-black hover:bg-green-400"
                              >
                                <Download className="h-3 w-3" />
                                CV מותאם
                              </button>
                            )}
                            <a
                              href={job.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-green-400 hover:text-green-300"
                            >
                              פתח משרה <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>

                          {expandedJob === `${entry.id}-${job.url}-${job.rank}` && (
                            <JobFitSummary job={job} />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

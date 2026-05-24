"use client";

import { useState } from "react";
import { useDashboard } from "@/lib/dashboard-context";
import {
  exportHistoryEntryAsCsv,
  exportHistoryEntryAsJson,
  type SearchHistoryEntry,
} from "@/lib/search-history";
import { downloadProfilePdf } from "@/lib/resume-export";

function workplaceLabel(workplace: string): string {
  if (workplace === "remote") return "רימוט";
  if (workplace === "hybrid") return "היברידי";
  if (workplace === "office") return "מהמשרד";
  return "הכול";
}

function scoreColor(score: number) {
  if (score >= 0.8) return "bg-secondary-fixed/20 text-secondary border border-secondary/30";
  if (score >= 0.6) return "bg-surface-container-high text-on-surface-variant border border-outline-variant";
  return "bg-error-container/20 text-error border border-error/20";
}

function requirementTone(status: SearchHistoryEntry["topJobs"][number]["fit"]["requirements"][number]["status"]) {
  if (status === "match") return "bg-secondary-fixed/10 text-secondary border border-secondary/20";
  if (status === "partial") return "bg-surface-container-high text-on-surface-variant border border-outline-variant";
  return "bg-error-container/20 text-error border border-error/20";
}

function requirementLabel(status: SearchHistoryEntry["topJobs"][number]["fit"]["requirements"][number]["status"]): string {
  if (status === "match") return "מתאים";
  if (status === "partial") return "חלקי";
  return "פער";
}

export default function HistoryView() {
  const { history, removeHistory, clearHistory, requestRerun, setView, session } = useDashboard();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [expandedJob, setExpandedJob] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  const handleRerun = (entry: SearchHistoryEntry) => {
    requestRerun({ searchOptions: entry.searchOptions, selection: entry.selectionSnapshot });
    setView("search");
  };

  return (
    <div className="flex flex-col gap-stack-lg">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-stack-md">
        <div>
          <h1 className="font-display text-h1 text-on-surface mb-stack-sm">Search History</h1>
          <p className="text-body-md text-on-surface-variant">עד 20 חיפושים אחרונים. הריצו מחדש, ייצאו ל-CSV/JSON, או נקו את הרשימה.</p>
        </div>
        {history.length > 0 && (
          <div className="flex items-center gap-stack-sm">
            {confirmingClear ? (
              <>
                <button
                  type="button"
                  onClick={() => { clearHistory(); setConfirmingClear(false); }}
                  className="flex items-center gap-2 border border-error/40 text-error px-4 py-2 rounded-xl text-body-sm hover:bg-error-container/30 transition-colors"
                >
                  אישור מחיקה
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="flex items-center gap-2 border border-outline-variant text-on-surface-variant px-4 py-2 rounded-xl text-body-sm hover:bg-surface-container transition-colors"
                >
                  ביטול
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="flex items-center gap-2 border border-outline text-on-surface px-4 py-2 rounded-xl text-body-sm hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">delete_sweep</span>
                נקה הכל
              </button>
            )}
          </div>
        )}
      </div>

      {/* Empty state */}
      {history.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-16 text-center">
          <div className="w-16 h-16 rounded-xl bg-surface-container flex items-center justify-center mx-auto mb-stack-md">
            <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: "32px" }}>history</span>
          </div>
          <p className="text-body-md text-on-surface-variant mb-stack-md">
            לא הרצת עדיין חיפוש. כל חיפוש שיסתיים יישמר כאן אוטומטית.
          </p>
          <button
            type="button"
            onClick={() => setView("search")}
            className="inline-flex items-center gap-2 bg-primary-container text-on-primary px-6 py-2.5 rounded-lg text-body-md hover:bg-surface-tint transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">search</span>
            הרץ חיפוש ראשון
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-stack-md">
          {history.map((entry) => {
            const isExpanded = expanded === entry.id;
            const date = new Date(entry.createdAt).toLocaleString("he-IL", {
              day: "2-digit", month: "2-digit", year: "numeric",
              hour: "2-digit", minute: "2-digit",
            });

            return (
              <div
                key={entry.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden shadow-card hover:shadow-card-hover transition-shadow"
              >
                {/* Summary Header */}
                <div className="p-gutter border-b border-outline-variant bg-surface-bright flex flex-col md:flex-row justify-between items-start md:items-center gap-stack-md">
                  <div className="flex flex-col gap-stack-sm">
                    <div className="flex items-center gap-stack-sm flex-wrap">
                      <span className="font-display text-h3 text-on-surface">
                        {entry.topJobs.slice(0, 3).map((j) => j.title).join(", ") || entry.searchOptions.location}
                      </span>
                      <span className="bg-secondary-fixed/20 text-secondary border border-secondary/30 px-2 py-1 rounded-full text-label-caps flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
                        AI Matched
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter text-on-surface-variant text-metadata flex-wrap">
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                        {date}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">location_on</span>
                        {entry.searchOptions.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">work</span>
                        {workplaceLabel(entry.searchOptions.workplace)}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">bar_chart</span>
                        {entry.stats.matched} מתוך {entry.stats.fetched}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-stack-sm w-full md:w-auto justify-end flex-wrap">
                    <button
                      type="button"
                      title="ייצא ל-CSV"
                      onClick={() => exportHistoryEntryAsCsv(entry)}
                      className="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors"
                    >
                      <span className="material-symbols-outlined text-[20px]">download</span>
                    </button>
                    <button
                      type="button"
                      title="ייצא ל-JSON"
                      onClick={() => exportHistoryEntryAsJson(entry)}
                      className="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors"
                    >
                      <span className="material-symbols-outlined text-[20px]">data_object</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRerun(entry)}
                      className="flex items-center gap-2 bg-transparent border border-primary text-primary px-4 py-2 rounded-xl text-body-sm hover:bg-primary/5 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">refresh</span>
                      Rerun
                    </button>
                    <button
                      type="button"
                      title="מחק"
                      onClick={() => removeHistory(entry.id)}
                      className="p-2 text-on-surface-variant hover:text-error hover:bg-error-container/30 rounded-lg transition-colors"
                    >
                      <span className="material-symbols-outlined text-[20px]">delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpanded(isExpanded ? null : entry.id)}
                      className="p-2 text-on-surface-variant hover:bg-surface-container rounded-lg transition-colors"
                    >
                      <span className="material-symbols-outlined text-[20px]">{isExpanded ? "expand_less" : "expand_more"}</span>
                    </button>
                  </div>
                </div>

                {/* Expanded content */}
                {isExpanded && (
                  <div className="p-gutter bg-surface-container-lowest">
                    {/* Search keywords */}
                    {entry.searchPlan.keywords.length > 0 && (
                      <div className="mb-stack-md">
                        <p className="text-metadata text-on-surface-variant mb-2 uppercase tracking-wider">מילות חיפוש</p>
                        <div className="flex flex-wrap gap-2">
                          {entry.searchPlan.keywords.map((kw) => (
                            <span key={kw} className="px-3 py-1 bg-secondary-fixed/10 text-secondary border border-secondary/20 rounded-full text-metadata">{kw}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Top jobs */}
                    <p className="text-metadata text-on-surface-variant mb-stack-md uppercase tracking-wider">Top Matches</p>
                    <div className="flex flex-col gap-stack-md">
                      {entry.topJobs.map((job) => {
                        const jobKey = `${entry.id}-${job.url}-${job.rank}`;
                        const jobExpanded = expandedJob === jobKey;
                        const pct = Math.round(job.score * 100);
                        return (
                          <div
                            key={jobKey}
                            className="border border-outline-variant rounded-lg p-stack-md hover:border-primary/30 transition-colors bg-surface"
                          >
                            <div className="flex items-start justify-between gap-stack-md">
                              <div className="flex items-start gap-stack-sm">
                                <div className="w-9 h-9 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center text-primary">
                                  <span className="material-symbols-outlined text-[18px]">work</span>
                                </div>
                                <div>
                                  <p className="font-display text-h3 text-on-surface">{job.title}</p>
                                  <p className="text-body-sm text-on-surface-variant">{job.company}{job.location ? ` · ${job.location}` : ""}</p>
                                </div>
                              </div>
                              <span className={`px-3 py-1 rounded-full text-metadata font-bold shrink-0 ${scoreColor(job.score)}`}>{pct}%</span>
                            </div>
                            <p className="text-body-sm text-on-surface-variant mt-stack-sm">{job.reason}</p>
                            <div className="flex flex-wrap gap-2 mt-stack-sm">
                              <button
                                type="button"
                                onClick={() => setExpandedJob(jobExpanded ? null : jobKey)}
                                className="flex items-center gap-1 border border-outline-variant text-on-surface-variant px-3 py-1.5 rounded-lg text-body-sm hover:border-primary/50 transition-colors"
                              >
                                <span className="material-symbols-outlined text-[16px]">description</span>
                                פירוט
                              </button>
                              {session && (
                                <button
                                  type="button"
                                  onClick={() => downloadProfilePdf(session.profile, job)}
                                  className="flex items-center gap-1 bg-[#10b981] text-white px-3 py-1.5 rounded-lg text-body-sm hover:bg-[#059669] transition-colors"
                                >
                                  <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                                  CV מותאם
                                </button>
                              )}
                              <a
                                href={job.url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1 border border-outline-variant text-on-surface-variant px-3 py-1.5 rounded-lg text-body-sm hover:bg-surface-container transition-colors"
                              >
                                <span className="material-symbols-outlined text-[16px]">open_in_new</span>
                                פתח
                              </a>
                            </div>

                            {/* Expanded job detail */}
                            {jobExpanded && (
                              <div className="mt-stack-md border-t border-outline-variant pt-stack-md">
                                {job.fit.requirements.length > 0 && (
                                  <div className="mb-stack-md">
                                    <p className="text-metadata text-on-surface-variant mb-2 font-bold">דרישות מול הפרופיל</p>
                                    <div className="flex flex-col gap-2">
                                      {job.fit.requirements.map((item, i) => (
                                        <div key={`${item.requirement}-${i}`} className="border border-outline-variant rounded-lg p-stack-sm bg-surface-container-low">
                                          <div className="flex items-start justify-between gap-2">
                                            <p className="text-body-sm font-medium text-on-surface">{item.requirement}</p>
                                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-metadata font-bold ${requirementTone(item.status)}`}>
                                              {requirementLabel(item.status)}
                                            </span>
                                          </div>
                                          <p className="text-metadata text-on-surface-variant mt-1">{item.evidence}</p>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-stack-md">
                                  {job.fit.strengths.length > 0 && (
                                    <div>
                                      <p className="text-metadata font-bold text-secondary mb-1">חוזקות</p>
                                      <ul className="flex flex-col gap-1">
                                        {job.fit.strengths.map((s, i) => <li key={i} className="text-body-sm text-on-surface-variant">{s}</li>)}
                                      </ul>
                                    </div>
                                  )}
                                  {job.fit.gaps.length > 0 && (
                                    <div>
                                      <p className="text-metadata font-bold text-tertiary mb-1">פערים</p>
                                      <ul className="flex flex-col gap-1">
                                        {job.fit.gaps.map((g, i) => <li key={i} className="text-body-sm text-on-surface-variant">{g}</li>)}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

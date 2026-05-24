import type { ProfileSelection } from "./candidate-profile";
import type { MatchedJob } from "./job-matching";

export type Workplace = "all" | "remote" | "hybrid" | "office";
export type Seniority = "entry" | "junior" | "mid" | "senior" | "lead" | null;
export type ExperienceLevel = "entry" | "junior" | "mid" | "senior" | "lead";

export type SearchOptions = {
  location: string;
  workplace: Workplace;
  limit: number;
  seniorityOverride?: Seniority;
};

export type SearchHistoryEntry = {
  id: string;
  createdAt: string;
  fileName: string;
  candidateName?: string;
  searchOptions: SearchOptions;
  selectionSnapshot: ProfileSelection;
  filteredCvLength: number;
  analysis: {
    skills: string[];
    roles: string[];
    domains: string[];
    seniority: Seniority;
  };
  searchPlan: {
    keywords: string[];
    experience: ExperienceLevel;
  };
  stats: {
    fetched: number;
    filtered: number;
    matched: number;
  };
  topJobs: MatchedJob[];
  maybeJobs: MatchedJob[];
};

export type RerunPayload = {
  searchOptions: SearchOptions;
  selection: ProfileSelection;
};

export const HISTORY_STORAGE_KEY = "cv-tracker:search-history";
export const HISTORY_MAX_ENTRIES = 20;
export const JOBS_PER_ENTRY = 30;

function normalizeJob(job: MatchedJob): MatchedJob {
  if (job.fit) return job;
  return {
    ...job,
    fit: {
      requirements: [],
      strengths: job.reason ? [job.reason] : [],
      gaps: [],
      recommendations: [],
    },
  };
}

function normalizeEntry(entry: SearchHistoryEntry): SearchHistoryEntry {
  return {
    ...entry,
    topJobs: (entry.topJobs ?? []).map(normalizeJob),
    maybeJobs: (entry.maybeJobs ?? []).map(normalizeJob),
  };
}

export function loadHistory(): SearchHistoryEntry[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SearchHistoryEntry[]).map(normalizeEntry) : [];
  } catch {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    return [];
  }
}

function persist(history: SearchHistoryEntry[]): void {
  window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
}

export function appendHistory(
  current: SearchHistoryEntry[],
  entry: SearchHistoryEntry
): SearchHistoryEntry[] {
  const trimmed = {
    ...entry,
    topJobs: entry.topJobs.slice(0, JOBS_PER_ENTRY),
    maybeJobs: (entry.maybeJobs ?? []).slice(0, JOBS_PER_ENTRY),
  };
  const next = [trimmed, ...current].slice(0, HISTORY_MAX_ENTRIES);
  persist(next);
  return next;
}

export function deleteHistoryEntry(
  current: SearchHistoryEntry[],
  id: string
): SearchHistoryEntry[] {
  const next = current.filter((item) => item.id !== id);
  persist(next);
  return next;
}

export function clearHistory(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  }
}

export function newEntryId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function safeFilename(entry: SearchHistoryEntry): string {
  const date = entry.createdAt.replace(/[:.]/g, "-").slice(0, 19);
  const loc = entry.searchOptions.location.replace(/[^\w֐-׿-]+/g, "_");
  return `cv-tracker_${date}_${loc}`;
}

export function exportHistoryEntryAsJson(entry: SearchHistoryEntry): void {
  const blob = new Blob([JSON.stringify(entry, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  downloadBlob(blob, `${safeFilename(entry)}.json`);
}

function csvEscape(value: string | number | undefined): string {
  if (value === undefined || value === null) return "";
  const text = String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function exportHistoryEntryAsCsv(entry: SearchHistoryEntry): void {
  const headers = [
    "rank",
    "score",
    "title",
    "company",
    "location",
    "url",
    "reason",
    "strengths",
    "gaps",
  ];
  const rows = entry.topJobs.map((job) =>
    [
      job.rank,
      Math.round(job.score * 100) / 100,
      job.title,
      job.company,
      job.location ?? "",
      job.url,
      job.reason,
      job.fit.strengths.join(" | "),
      job.fit.gaps.join(" | "),
    ]
      .map(csvEscape)
      .join(",")
  );
  const csv = [headers.join(","), ...rows].join("\r\n");
  // BOM so Excel detects UTF-8 (matters for Hebrew + special chars)
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  downloadBlob(blob, `${safeFilename(entry)}.csv`);
}

export function summarizeEntry(entry: SearchHistoryEntry): string {
  const date = new Date(entry.createdAt);
  const time = date.toLocaleString("he-IL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${time} · ${entry.searchOptions.location} · ${entry.stats.matched} משרות`;
}

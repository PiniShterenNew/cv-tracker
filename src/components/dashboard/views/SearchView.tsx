"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildFilteredCvText,
  type CandidateProfile,
} from "@/lib/candidate-profile";
import { useDashboard } from "@/lib/dashboard-context";
import LiveJobSearch from "@/features/job-matcher/LiveJobSearch";
import ProfileFilter, { SelectionSummary } from "@/features/profile-builder/ProfileFilter";
import type { SearchHistoryEntry, SearchOptions } from "@/lib/search-history";

function getCandidateTitle(profile: CandidateProfile): string {
  const { classification, experience } = profile.profile;
  const latestTitle = experience.find((item) => item.title)?.title;
  if (latestTitle) return latestTitle;
  const seniority = classification.seniority ? `${classification.seniority} ` : "";
  const domain = classification.domain ? `${classification.domain} developer` : "";
  return `${seniority}${domain}`.trim() || "Candidate";
}

export default function SearchView() {
  const { session, selection, setSelection, addHistory, consumeRerun } = useDashboard();
  const [filterOpen, setFilterOpen] = useState(false);
  const [rerun] = useState(() => consumeRerun());

  useEffect(() => {
    if (rerun?.selection) setSelection(rerun.selection);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const initialOptions: SearchOptions | undefined = rerun?.searchOptions;

  const filteredText = useMemo(() => {
    if (!session || !selection) return "";
    return buildFilteredCvText(session.profile, selection);
  }, [session, selection]);

  if (!session || !selection) return null;

  const skillsActive = Object.values(selection.skills).filter(Boolean).length;
  const cvForSearch = filteredText.trim().length > 60 ? filteredText : session.cvText;
  const title = getCandidateTitle(session.profile);

  return (
    <div className="flex flex-col gap-gutter">
      {/* Profile Header Bento */}
      <section
        className="glass-card rounded-xl p-gutter flex flex-col md:flex-row gap-gutter items-start md:items-center relative overflow-hidden"
        style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
      >
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-secondary-fixed/20 rounded-full blur-3xl z-0 pointer-events-none" />

        {/* Avatar */}
        <div className="w-16 h-16 rounded-xl bg-surface-container border-2 border-surface z-10 shrink-0 flex items-center justify-center">
          <span className="material-symbols-outlined text-primary" style={{ fontSize: "32px" }}>person</span>
        </div>

        {/* Info */}
        <div className="flex-1 z-10 flex flex-col gap-stack-sm">
          <p className="text-metadata text-on-surface-variant">פרופיל פעיל</p>
          <h2 className="font-display text-h1 text-on-surface">
            {session.profile.profile.basics.name ?? "מועמד ללא שם"}
          </h2>
          <p className="text-body-lg text-on-surface-variant">{title}</p>
          <div className="flex flex-wrap gap-2 mt-1">
            <SelectionSummary profile={session.profile} selection={selection} />
          </div>
        </div>

        {/* Filter toggle */}
        <div className="z-10">
          <div className="inline-flex items-center gap-2 bg-surface px-4 py-2 rounded-lg border border-outline-variant shadow-sm">
            <span className="material-symbols-outlined text-primary text-[18px]">check_circle</span>
            <span className="text-body-sm text-on-surface font-medium">קורות חיים נותחו</span>
          </div>
        </div>
      </section>

      {/* Filter toggle button */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setFilterOpen((v) => !v)}
          className="inline-flex items-center gap-2 border border-outline text-on-surface px-4 py-2 rounded-xl text-body-sm hover:bg-surface-container transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">tune</span>
          {filterOpen ? "סגור פילטר" : "ערוך מה לכלול בחיפוש"}
        </button>
      </div>

      {/* ProfileFilter */}
      {filterOpen && (
        <section
          className="glass-card rounded-xl p-gutter"
          style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
        >
          <ProfileFilter
            profile={session.profile}
            selection={selection}
            onChange={setSelection}
          />
          <p className="mt-3 text-metadata text-on-surface-variant">
            {filteredText.length.toLocaleString()} תווים יישלחו לחיפוש.
          </p>
        </section>
      )}

      {skillsActive === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter text-body-sm text-on-surface-variant">
          סמן לפחות כישור אחד בפילטר כדי שהחיפוש יוכל לבנות שאילתה משמעותית.
        </div>
      ) : (
        <LiveJobSearch
          cvText={cvForSearch}
          candidateMeta={{
            fileName: session.fileName,
            candidateName: session.profile.profile.basics.name ?? undefined,
          }}
          selectionSnapshot={selection}
          initialOptions={initialOptions}
          runOnMount={Boolean(rerun)}
          onSearchCompleted={(entry: SearchHistoryEntry) => addHistory(entry)}
        />
      )}
    </div>
  );
}

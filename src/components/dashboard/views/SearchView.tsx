"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, User } from "lucide-react";
import {
  buildFilteredCvText,
  type CandidateProfile,
} from "@/lib/candidate-profile";
import { useDashboard } from "@/lib/dashboard-context";
import LiveJobSearch from "@/features/job-matcher/LiveJobSearch";
import ProfileFilter, {
  SelectionSummary,
} from "@/features/profile-builder/ProfileFilter";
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
  const [filterOpen, setFilterOpen] = useState(true);

  // Read any pending rerun ONCE on mount so re-renders don't re-trigger.
  const [rerun] = useState(() => consumeRerun());

  // Apply the rerun's selection (if any) once.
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

  const handleSearchCompleted = (entry: SearchHistoryEntry) => {
    addHistory(entry);
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="glass rounded-lg p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
              <User className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500">פרופיל פעיל</p>
              <h2 className="mt-0.5 text-lg font-bold text-white">
                {session.profile.profile.basics.name ?? "מועמד ללא שם"}
              </h2>
              <p className="text-sm text-green-300">{title}</p>
              <div className="mt-2">
                <SelectionSummary profile={session.profile} selection={selection} />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFilterOpen((v) => !v)}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white"
          >
            {filterOpen ? (
              <>
                <ChevronUp className="h-4 w-4" />
                סגור פילטר
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                ערוך מה לכלול בחיפוש
              </>
            )}
          </button>
        </div>

        {filterOpen && (
          <div className="mt-5">
            <ProfileFilter
              profile={session.profile}
              selection={selection}
              onChange={setSelection}
            />
            <p className="mt-3 text-[11px] text-slate-500">
              תצוגה מקדימה: {filteredText.length.toLocaleString()} תווים יישלחו לחיפוש.
            </p>
          </div>
        )}
      </section>

      {skillsActive === 0 ? (
        <div className="glass rounded-lg p-6 text-sm text-slate-300">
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
          onSearchCompleted={handleSearchCompleted}
        />
      )}
    </div>
  );
}

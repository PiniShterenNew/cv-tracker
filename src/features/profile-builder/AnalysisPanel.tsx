"use client";

import type { CandidateProfile } from "@/lib/candidate-profile";

interface Props {
  analysis: CandidateProfile["analysis"];
}

function Section({ icon, iconColor, label, items, borderColor }: {
  icon: string;
  iconColor: string;
  label: string;
  items: string[];
  borderColor: string;
}) {
  if (items.length === 0) return null;
  return (
    <div className={`bg-surface-container-lowest border border-outline-variant rounded-xl p-stack-md border-r-2 ${borderColor}`}>
      <div className="flex items-center gap-2 mb-stack-sm">
        <span className={`material-symbols-outlined text-[18px] ${iconColor}`}>{icon}</span>
        <p className="text-body-sm font-semibold text-on-surface">{label}</p>
      </div>
      <ul className="flex flex-col gap-1.5">
        {items.map((item, i) => (
          <li key={i} className="text-body-sm text-on-surface-variant flex gap-2">
            <span className="shrink-0 mt-0.5 text-outline">·</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AnalysisPanel({ analysis }: Props) {
  return (
    <div className="flex flex-col gap-stack-md">
      <Section icon="trending_up" iconColor="text-secondary" label="חוזקות" items={analysis.strengths} borderColor="border-r-secondary" />
      <Section icon="warning" iconColor="text-on-surface-variant" label="פערים" items={analysis.gaps} borderColor="border-r-outline" />
      <Section icon="sticky_note_2" iconColor="text-on-surface-variant" label="הערות" items={analysis.notes} borderColor="border-r-outline-variant" />
    </div>
  );
}

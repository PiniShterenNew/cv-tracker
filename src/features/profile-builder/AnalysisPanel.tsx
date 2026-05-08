"use client";

import type { CandidateProfile } from "@/lib/candidate-profile";
import { TrendingUp, AlertTriangle, StickyNote } from "lucide-react";

interface Props {
  analysis: CandidateProfile["analysis"];
}

function Section({
  icon,
  label,
  items,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  items: string[];
  color: string;
}) {
  if (items.length === 0) return null;
  return (
    <div className={`glass rounded-2xl p-5 border-l-2 ${color}`}>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <p className="text-sm font-semibold text-white">{label}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={i} className="text-sm text-slate-300 flex gap-2">
            <span className="shrink-0 mt-0.5 opacity-40">·</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AnalysisPanel({ analysis }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <Section
        icon={<TrendingUp className="w-4 h-4 text-green-400" />}
        label="Strengths"
        items={analysis.strengths}
        color="border-green-500/40"
      />
      <Section
        icon={<AlertTriangle className="w-4 h-4 text-yellow-400" />}
        label="Gaps"
        items={analysis.gaps}
        color="border-yellow-500/40"
      />
      <Section
        icon={<StickyNote className="w-4 h-4 text-slate-400" />}
        label="Notes"
        items={analysis.notes}
        color="border-slate-500/40"
      />
    </div>
  );
}

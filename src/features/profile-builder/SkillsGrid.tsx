"use client";

import type { CandidateProfile } from "@/lib/candidate-profile";
import SkillBadge from "./SkillBadge";

const CATEGORY_LABELS: Record<string, string> = {
  languages: "Languages",
  frameworks: "Frameworks",
  databases: "Databases",
  cloud: "Cloud",
  tools: "Tools",
  testing: "Testing",
  concepts: "Concepts",
};

interface Props {
  skills: CandidateProfile["profile"]["skills"];
}

export default function SkillsGrid({ skills }: Props) {
  const categories = Object.entries(skills) as [
    keyof typeof skills,
    (typeof skills)[keyof typeof skills],
  ][];

  const nonEmpty = categories.filter(([, list]) => list.length > 0);

  if (nonEmpty.length === 0) {
    return <p className="text-slate-500 text-sm">No skills extracted.</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      {nonEmpty.map(([cat, list]) => (
        <div key={cat}>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2">
            {CATEGORY_LABELS[cat] ?? cat}
          </p>
          <div className="flex flex-wrap gap-2">
            {list.map((skill) => (
              <SkillBadge key={skill.name} skill={skill} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

"use client";

import type { Skill } from "@/lib/candidate-profile";

interface Props {
  skill: Skill;
}

function levelStyle(score: number): string {
  if (score >= 0.8) return "bg-secondary-fixed/10 text-secondary border-secondary/20";
  if (score >= 0.6) return "bg-primary-fixed/10 text-primary border-primary/20";
  if (score >= 0.4) return "bg-surface-container-high text-on-surface-variant border-outline-variant";
  return "bg-surface-container text-on-surface-variant border-outline-variant";
}

function levelLabel(score: number): string {
  if (score >= 0.8) return "מומחה";
  if (score >= 0.6) return "מיומן";
  if (score >= 0.4) return "מכיר";
  return "מתחיל";
}

export default function SkillBadge({ skill }: Props) {
  const style = levelStyle(skill.levelScore);
  return (
    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-metadata ${style}`}>
      <span className="font-medium">{skill.name}</span>
      <span className="opacity-60">{levelLabel(skill.levelScore)}</span>
      {skill.years != null && (
        <span className="opacity-50">{skill.years}ש'</span>
      )}
    </div>
  );
}

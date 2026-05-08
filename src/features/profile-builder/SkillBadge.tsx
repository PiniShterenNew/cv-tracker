"use client";

import type { Skill } from "@/lib/candidate-profile";

interface Props {
  skill: Skill;
}

function levelColor(score: number): string {
  if (score >= 0.8) return "text-green-400 border-green-500/30 bg-green-500/10";
  if (score >= 0.6) return "text-blue-400 border-blue-500/30 bg-blue-500/10";
  if (score >= 0.4) return "text-yellow-400 border-yellow-500/30 bg-yellow-500/10";
  return "text-slate-400 border-slate-500/30 bg-slate-500/10";
}

function levelLabel(score: number): string {
  if (score >= 0.8) return "Expert";
  if (score >= 0.6) return "Proficient";
  if (score >= 0.4) return "Familiar";
  return "Beginner";
}

export default function SkillBadge({ skill }: Props) {
  const colors = levelColor(skill.levelScore);
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm ${colors}`}>
      <span className="font-medium">{skill.name}</span>
      <span className="text-xs opacity-70">{levelLabel(skill.levelScore)}</span>
      {skill.years != null && (
        <span className="text-xs opacity-50">{skill.years}y</span>
      )}
    </div>
  );
}

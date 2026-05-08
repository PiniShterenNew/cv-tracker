"use client";

import type { Experience } from "@/lib/candidate-profile";
import { Briefcase, MapPin } from "lucide-react";

interface Props {
  experience: Experience[];
}

export default function ExperienceList({ experience }: Props) {
  if (experience.length === 0) {
    return <p className="text-slate-500 text-sm">No experience extracted.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {experience.map((exp, i) => (
        <div key={i} className="glass rounded-2xl p-5 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-white text-sm">{exp.title ?? "—"}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <Briefcase className="w-3 h-3 text-slate-500" />
                <span className="text-slate-400 text-sm">{exp.company ?? "—"}</span>
                {exp.location && (
                  <>
                    <span className="text-slate-600">·</span>
                    <MapPin className="w-3 h-3 text-slate-500" />
                    <span className="text-slate-400 text-sm">{exp.location}</span>
                  </>
                )}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <span className="text-xs text-slate-500">
                {exp.startDate ?? "?"} – {exp.isCurrent ? "Present" : (exp.endDate ?? "?")}
              </span>
              {exp.isCurrent && (
                <span className="ml-2 px-1.5 py-0.5 rounded-md text-xs bg-green-500/10 text-green-400 border border-green-500/20">
                  Current
                </span>
              )}
            </div>
          </div>

          {exp.highlights.length > 0 && (
            <ul className="flex flex-col gap-1">
              {exp.highlights.map((h, j) => (
                <li key={j} className="flex gap-2 text-sm text-slate-300">
                  <span className="text-green-500 mt-0.5 shrink-0">›</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}

          {exp.technologies.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/5">
              {exp.technologies.map((tech) => (
                <span
                  key={tech}
                  className="px-2 py-0.5 rounded-md text-xs bg-white/5 text-slate-400 border border-white/10"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

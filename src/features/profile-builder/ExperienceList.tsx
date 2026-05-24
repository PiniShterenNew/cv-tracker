"use client";

import type { Experience } from "@/lib/candidate-profile";

interface Props {
  experience: Experience[];
}

export default function ExperienceList({ experience }: Props) {
  if (experience.length === 0) {
    return <p className="text-body-sm text-on-surface-variant">לא נמצא ניסיון תעסוקתי.</p>;
  }

  return (
    <div className="flex flex-col gap-stack-md">
      {experience.map((exp, i) => (
        <div key={i} className="bg-surface-container-low border border-outline-variant rounded-xl p-stack-md flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-h3 text-on-surface">{exp.title ?? "—"}</p>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="material-symbols-outlined text-on-surface-variant text-[14px]">work</span>
                <span className="text-body-sm text-on-surface-variant">{exp.company ?? "—"}</span>
                {exp.location && (
                  <>
                    <span className="text-outline">·</span>
                    <span className="material-symbols-outlined text-on-surface-variant text-[14px]">location_on</span>
                    <span className="text-body-sm text-on-surface-variant">{exp.location}</span>
                  </>
                )}
              </div>
            </div>
            <div className="shrink-0 text-right flex flex-col items-end gap-1">
              <span className="text-metadata text-on-surface-variant">
                {exp.startDate ?? "?"} – {exp.isCurrent ? "עד היום" : (exp.endDate ?? "?")}
              </span>
              {exp.isCurrent && (
                <span className="px-2 py-0.5 rounded-full text-metadata bg-secondary-fixed/20 text-secondary border border-secondary/30">
                  נוכחי
                </span>
              )}
            </div>
          </div>

          {exp.highlights.length > 0 && (
            <ul className="flex flex-col gap-1">
              {exp.highlights.map((h, j) => (
                <li key={j} className="flex gap-2 text-body-sm text-on-surface-variant">
                  <span className="text-secondary mt-0.5 shrink-0">›</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}

          {exp.technologies.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-outline-variant">
              {exp.technologies.map((tech) => (
                <span key={tech} className="px-2 py-0.5 rounded-full text-metadata bg-secondary-fixed/10 text-secondary border border-secondary/20">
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

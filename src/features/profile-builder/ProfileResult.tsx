"use client";

import type { CandidateProfile } from "@/lib/candidate-profile";
import { downloadProfilePdf } from "@/lib/resume-export";
import SkillsGrid from "./SkillsGrid";
import ExperienceList from "./ExperienceList";
import AnalysisPanel from "./AnalysisPanel";
import ProfileQuestions from "./ProfileQuestions";

interface Props {
  profile: CandidateProfile;
  onReset: () => void;
}

function ContactItem({ icon, value, href }: { icon: string; value: string | null; href?: string }) {
  if (!value) return null;
  const content = (
    <span className="flex items-center gap-1.5 text-body-sm text-on-surface-variant hover:text-primary transition-colors">
      <span className="material-symbols-outlined text-[16px]">{icon}</span>
      <span className="truncate max-w-[180px]">{value}</span>
    </span>
  );
  if (href) return <a href={href} target="_blank" rel="noreferrer">{content}</a>;
  return <div>{content}</div>;
}

function DomainBadge({ domain }: { domain: CandidateProfile["profile"]["classification"]["domain"] }) {
  if (!domain) return null;
  const colors: Record<string, string> = {
    frontend: "bg-surface-container-high text-on-surface border border-outline",
    backend: "bg-primary-container/20 text-primary-container border border-primary-container/30",
    fullstack: "bg-secondary-fixed/20 text-secondary border border-secondary/30",
  };
  return (
    <span className={`px-3 py-1 rounded-full text-metadata font-bold ${colors[domain] ?? "bg-surface-container-high text-on-surface-variant border border-outline-variant"}`}>
      {domain.charAt(0).toUpperCase() + domain.slice(1)}
    </span>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div
      className="bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter flex flex-col gap-stack-md"
      style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
    >
      <h2 className="text-label-caps text-on-surface-variant uppercase">{title}</h2>
      {children}
    </div>
  );
}

export default function ProfileResult({ profile, onReset }: Props) {
  const { basics, classification, skills, experience, projects, education, certifications, languagesSpoken } =
    profile.profile;

  return (
    <div className="w-full flex flex-col gap-gutter">
      {/* Header Card */}
      <div
        className="glass-card rounded-xl p-gutter relative overflow-hidden"
        style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
      >
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-secondary-fixed/20 rounded-full blur-3xl z-0 pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start justify-between gap-gutter z-10 relative">
          <div className="flex items-start gap-stack-md">
            {/* Avatar */}
            <div className="w-16 h-16 rounded-xl bg-surface-container border-2 border-outline-variant flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-primary" style={{ fontSize: "32px" }}>person</span>
            </div>
            <div className="flex flex-col gap-stack-sm">
              <h1 className="font-display text-h1 text-on-surface">
                {basics.name ?? "מועמד לא ידוע"}
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <DomainBadge domain={classification.domain} />
                {classification.seniority && (
                  <span className="px-3 py-1 rounded-full text-metadata bg-surface-container-high text-on-surface-variant border border-outline-variant capitalize">
                    {classification.seniority}
                  </span>
                )}
                {classification.confidence > 0 && (
                  <span className="text-metadata text-on-surface-variant">
                    {Math.round(classification.confidence * 100)}% ביטחון
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                <ContactItem icon="mail" value={basics.email} href={basics.email ? `mailto:${basics.email}` : undefined} />
                <ContactItem icon="phone" value={basics.phone} />
                <ContactItem icon="location_on" value={basics.location} />
                <ContactItem icon="link" value={basics.linkedin} href={basics.linkedin ?? undefined} />
                <ContactItem icon="code" value={basics.github} href={basics.github ?? undefined} />
                <ContactItem icon="language" value={basics.website} href={basics.website ?? undefined} />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-stack-sm shrink-0">
            <button
              onClick={() => downloadProfilePdf(profile)}
              className="inline-flex items-center gap-2 bg-primary-container text-on-primary px-4 py-2 rounded-lg text-body-sm font-medium hover:bg-surface-tint transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              הורד PDF
            </button>
            <button
              onClick={onReset}
              className="text-body-sm text-on-surface-variant underline underline-offset-2 hover:text-primary transition-colors"
            >
              התחל מחדש
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
        {/* Left column — 2/3 */}
        <div className="lg:col-span-2 flex flex-col gap-gutter">
          <SectionCard title="כישורים">
            <SkillsGrid skills={skills} />
          </SectionCard>

          <SectionCard title={`ניסיון תעסוקתי (${experience.length})`}>
            <ExperienceList experience={experience} />
          </SectionCard>

          {projects.length > 0 && (
            <SectionCard title={`פרויקטים (${projects.length})`}>
              <div className="flex flex-col gap-stack-md">
                {projects.map((p, i) => (
                  <div key={i} className="bg-surface-container-low border border-outline-variant rounded-xl p-stack-md flex flex-col gap-2">
                    <p className="font-display text-h3 text-on-surface">{p.name ?? "ללא שם"}</p>
                    {p.description && <p className="text-body-sm text-on-surface-variant">{p.description}</p>}
                    {p.tech.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {p.tech.slice(0, 5).map((t) => (
                          <span key={t} className="px-2 py-0.5 rounded-full text-metadata bg-secondary-fixed/10 text-secondary border border-secondary/20">{t}</span>
                        ))}
                      </div>
                    )}
                    {p.highlights.length > 0 && (
                      <ul className="flex flex-col gap-1 mt-1">
                        {p.highlights.map((h, j) => (
                          <li key={j} className="text-body-sm text-on-surface-variant flex gap-2">
                            <span className="text-secondary mt-0.5 shrink-0">›</span>
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>

        {/* Right column — 1/3 */}
        <div className="flex flex-col gap-gutter">
          <ProfileQuestions profile={profile} />

          <SectionCard title="ניתוח">
            <AnalysisPanel analysis={profile.analysis} />
          </SectionCard>

          {education.length > 0 && (
            <SectionCard title="השכלה">
              <div className="flex flex-col gap-stack-md">
                {education.map((edu, i) => (
                  <div key={i} className="flex flex-col gap-0.5">
                    <p className="font-display text-h3 text-on-surface">{edu.degree ?? "—"}</p>
                    <p className="text-body-sm text-on-surface-variant">{edu.institution ?? "—"}</p>
                    {(edu.startDate || edu.endDate) && (
                      <p className="text-metadata text-on-surface-variant">
                        {edu.startDate} – {edu.endDate ?? "עד היום"}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {certifications.length > 0 && (
            <SectionCard title="הסמכות">
              <div className="flex flex-col gap-stack-md">
                {certifications.map((c, i) => (
                  <div key={i} className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary text-[16px]">verified</span>
                      <p className="text-body-sm text-on-surface font-medium">{c.name ?? "—"}</p>
                    </div>
                    {c.issuer && <p className="text-metadata text-on-surface-variant pr-6">{c.issuer}</p>}
                    {c.date && <p className="text-metadata text-on-surface-variant pr-6">{c.date}</p>}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {languagesSpoken.length > 0 && (
            <SectionCard title="שפות">
              <div className="flex flex-wrap gap-2">
                {languagesSpoken.map((l, i) => (
                  <div key={i} className="bg-surface-container border border-outline-variant rounded-lg px-3 py-2">
                    <p className="text-body-sm font-medium text-on-surface">{l.language ?? "—"}</p>
                    {l.level && <p className="text-metadata text-on-surface-variant">{l.level}</p>}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}

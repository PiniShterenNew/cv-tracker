"use client";

import type { CandidateProfile } from "@/lib/candidate-profile";
import { User, Mail, Phone, MapPin, Linkedin, Github, Globe, Tag, Download } from "lucide-react";
import { downloadProfilePdf } from "@/lib/resume-export";
import SkillsGrid from "./SkillsGrid";
import ExperienceList from "./ExperienceList";
import AnalysisPanel from "./AnalysisPanel";

interface Props {
  profile: CandidateProfile;
  onReset: () => void;
}

function ContactItem({
  icon,
  value,
}: {
  icon: React.ReactNode;
  value: string | null;
}) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-2 text-sm text-slate-400">
      <span className="text-slate-500">{icon}</span>
      <span>{value}</span>
    </div>
  );
}

function DomainBadge({ domain }: { domain: CandidateProfile["profile"]["classification"]["domain"] }) {
  if (!domain) return null;
  const colors: Record<string, string> = {
    frontend: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    backend: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    fullstack: "bg-green-500/10 text-green-400 border-green-500/20",
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${colors[domain] ?? ""}`}>
      {domain.charAt(0).toUpperCase() + domain.slice(1)}
    </span>
  );
}

function SeniorityBadge({
  seniority,
}: {
  seniority: CandidateProfile["profile"]["classification"]["seniority"];
}) {
  if (!seniority) return null;
  return (
    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/5 text-slate-300 border border-white/10 capitalize">
      {seniority}
    </span>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-lg p-6 flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-500">{title}</h2>
      {children}
    </div>
  );
}

export default function ProfileResult({ profile, onReset }: Props) {
  const { basics, classification, skills, experience, projects, education, certifications, languagesSpoken } =
    profile.profile;

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header */}
      <div className="glass rounded-lg p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-500/10 ring-1 ring-green-500/20">
                <User className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">
                  {basics.name ?? "Unknown Candidate"}
                </h1>
                <div className="flex items-center gap-2 mt-1">
                  <DomainBadge domain={classification.domain} />
                  <SeniorityBadge seniority={classification.seniority} />
                  {classification.confidence > 0 && (
                    <span className="text-xs text-slate-500">
                      {Math.round(classification.confidence * 100)}% confidence
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <ContactItem icon={<Mail className="w-3.5 h-3.5" />} value={basics.email} />
              <ContactItem icon={<Phone className="w-3.5 h-3.5" />} value={basics.phone} />
              <ContactItem icon={<MapPin className="w-3.5 h-3.5" />} value={basics.location} />
              <ContactItem icon={<Linkedin className="w-3.5 h-3.5" />} value={basics.linkedin} />
              <ContactItem icon={<Github className="w-3.5 h-3.5" />} value={basics.github} />
              <ContactItem icon={<Globe className="w-3.5 h-3.5" />} value={basics.website} />
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              onClick={() => downloadProfilePdf(profile)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-green-500 px-3 py-2 text-xs font-semibold text-black transition-colors hover:bg-green-400"
            >
              <Download className="h-3.5 w-3.5" />
              הורד PDF
            </button>
            <button
              onClick={onReset}
              className="cursor-pointer text-xs text-slate-500 underline underline-offset-2 transition-colors hover:text-white"
            >
              Start over
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <SectionCard title="Skills">
            <SkillsGrid skills={skills} />
          </SectionCard>

          <SectionCard title={`Experience (${experience.length})`}>
            <ExperienceList experience={experience} />
          </SectionCard>

          {projects.length > 0 && (
            <SectionCard title={`Projects (${projects.length})`}>
              <div className="flex flex-col gap-4">
                {projects.map((p, i) => (
                  <div key={i} className="glass rounded-lg p-4 flex flex-col gap-2">
                    <p className="font-semibold text-white text-sm">{p.name ?? "Unnamed"}</p>
                    {p.description && (
                      <p className="text-slate-400 text-sm">{p.description}</p>
                    )}
                    {p.tech.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {p.tech.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded-md text-xs bg-white/5 text-slate-400 border border-white/10"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {p.highlights.length > 0 && (
                      <ul className="flex flex-col gap-1">
                        {p.highlights.map((h, j) => (
                          <li key={j} className="text-sm text-slate-300 flex gap-2">
                            <span className="text-green-500 mt-0.5 shrink-0">›</span>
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

        {/* Right column */}
        <div className="flex flex-col gap-6">
          <SectionCard title="Analysis">
            <AnalysisPanel analysis={profile.analysis} />
          </SectionCard>

          {education.length > 0 && (
            <SectionCard title="Education">
              <div className="flex flex-col gap-3">
                {education.map((edu, i) => (
                  <div key={i} className="flex flex-col gap-1">
                    <p className="font-medium text-white text-sm">{edu.degree ?? "—"}</p>
                    <p className="text-slate-400 text-sm">{edu.institution ?? "—"}</p>
                    {(edu.startDate || edu.endDate) && (
                      <p className="text-xs text-slate-500">
                        {edu.startDate} – {edu.endDate ?? "Present"}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {certifications.length > 0 && (
            <SectionCard title="Certifications">
              <div className="flex flex-col gap-3">
                {certifications.map((c, i) => (
                  <div key={i} className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <Tag className="w-3.5 h-3.5 text-green-400 shrink-0" />
                      <p className="text-sm text-white font-medium">{c.name ?? "—"}</p>
                    </div>
                    {c.issuer && <p className="text-xs text-slate-400 pl-5">{c.issuer}</p>}
                    {c.date && <p className="text-xs text-slate-500 pl-5">{c.date}</p>}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          {languagesSpoken.length > 0 && (
            <SectionCard title="Languages Spoken">
              <div className="flex flex-wrap gap-2">
                {languagesSpoken.map((l, i) => (
                  <div key={i} className="glass flex flex-col gap-0.5 rounded-lg px-3 py-2">
                    <p className="text-sm font-medium text-white">{l.language ?? "—"}</p>
                    {l.level && <p className="text-xs text-slate-500">{l.level}</p>}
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

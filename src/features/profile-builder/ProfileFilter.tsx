"use client";

import { useMemo, useState } from "react";
import {
  Briefcase,
  ChevronDown,
  CircleCheck,
  CircleSlash,
  GraduationCap,
  Layers,
  Lightbulb,
  Wrench,
} from "lucide-react";
import {
  SKILL_CATEGORIES,
  SKILL_CATEGORY_LABELS,
  skillKey,
  type CandidateProfile,
  type ProfileSelection,
  type SkillCategory,
} from "@/lib/candidate-profile";

type Props = {
  profile: CandidateProfile;
  selection: ProfileSelection;
  onChange: (next: ProfileSelection) => void;
};

type SectionKey = "skills" | "experience" | "projects" | "education";

const SECTION_META: Record<SectionKey, { label: string; icon: React.ReactNode }> = {
  skills: { label: "כישורים", icon: <Wrench className="h-4 w-4" /> },
  experience: { label: "ניסיון תעסוקתי", icon: <Briefcase className="h-4 w-4" /> },
  projects: { label: "פרויקטים", icon: <Layers className="h-4 w-4" /> },
  education: { label: "השכלה", icon: <GraduationCap className="h-4 w-4" /> },
};

export default function ProfileFilter({ profile, selection, onChange }: Props) {
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({
    skills: true,
    experience: false,
    projects: false,
    education: false,
  });

  const totals = useMemo(() => {
    const skillsTotal = SKILL_CATEGORIES.reduce(
      (acc, c) => acc + profile.profile.skills[c].length,
      0
    );
    const skillsActive = Object.values(selection.skills).filter(Boolean).length;

    const countActive = (map: Record<number, boolean>, length: number) => ({
      active: Array.from({ length }, (_, i) => map[i]).filter(Boolean).length,
      total: length,
    });

    return {
      skills: { active: skillsActive, total: skillsTotal },
      experience: countActive(selection.experienceIndexes, profile.profile.experience.length),
      projects: countActive(selection.projectIndexes, profile.profile.projects.length),
      education: countActive(selection.educationIndexes, profile.profile.education.length),
    };
  }, [profile, selection]);

  const toggleSection = (key: SectionKey) =>
    setOpen((current) => ({ ...current, [key]: !current[key] }));

  const setSkill = (category: SkillCategory, name: string, value: boolean) => {
    onChange({ ...selection, skills: { ...selection.skills, [skillKey(category, name)]: value } });
  };

  const setIndex = (
    field: "experienceIndexes" | "projectIndexes" | "educationIndexes",
    index: number,
    value: boolean
  ) => {
    onChange({ ...selection, [field]: { ...selection[field], [index]: value } });
  };

  const setAllSkillsInCategory = (category: SkillCategory, value: boolean) => {
    const next = { ...selection.skills };
    for (const skill of profile.profile.skills[category]) {
      if (skill.name) next[skillKey(category, skill.name)] = value;
    }
    onChange({ ...selection, skills: next });
  };

  const setAllIndexes = (
    field: "experienceIndexes" | "projectIndexes" | "educationIndexes",
    length: number,
    value: boolean
  ) => {
    const map: Record<number, boolean> = {};
    for (let i = 0; i < length; i += 1) map[i] = value;
    onChange({ ...selection, [field]: map });
  };

  return (
    <div className="glass rounded-lg p-5">
      <div className="flex flex-col gap-1 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-green-400" />
          <h3 className="text-sm font-semibold text-white">מה לכלול בחיפוש</h3>
        </div>
        <p className="text-xs leading-5 text-slate-500">
          סמן רק את החלקים שאתה רוצה שישפיעו על תוצאות החיפוש. שינויים נשמרים אוטומטית.
        </p>
      </div>

      <label className="mt-4 flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-black/15 p-3 transition-colors hover:bg-white/5">
        <div>
          <p className="text-sm font-medium text-white">לכלול תקציר וחוזקות</p>
          <p className="mt-1 text-xs text-slate-500">
            התקציר ש-AI ניסח מקורות החיים שלך.
          </p>
        </div>
        <Toggle
          checked={selection.includeSummary}
          onChange={(v) => onChange({ ...selection, includeSummary: v })}
        />
      </label>

      <div className="mt-3 flex flex-col gap-3">
        <Section
          meta={SECTION_META.skills}
          counts={totals.skills}
          isOpen={open.skills}
          onToggle={() => toggleSection("skills")}
          onAll={(v) => {
            const next = { ...selection.skills };
            for (const key of Object.keys(next)) next[key] = v;
            onChange({ ...selection, skills: next });
          }}
        >
          <div className="flex flex-col gap-3">
            {SKILL_CATEGORIES.map((category) => {
              const items = profile.profile.skills[category];
              if (items.length === 0) return null;
              const activeCount = items.filter(
                (s) => s.name && selection.skills[skillKey(category, s.name)]
              ).length;
              return (
                <div key={category}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400">
                      {SKILL_CATEGORY_LABELS[category]} ({activeCount}/{items.length})
                    </span>
                    <div className="flex gap-1">
                      <SmallButton onClick={() => setAllSkillsInCategory(category, true)}>הכל</SmallButton>
                      <SmallButton onClick={() => setAllSkillsInCategory(category, false)}>כלום</SmallButton>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {items.map((skill) => {
                      if (!skill.name) return null;
                      const key = skillKey(category, skill.name);
                      const active = selection.skills[key] !== false;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSkill(category, skill.name as string, !active)}
                          className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                            active
                              ? "border-green-500/40 bg-green-500/10 text-green-200"
                              : "border-white/10 bg-white/0 text-slate-500 line-through"
                          }`}
                        >
                          {skill.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        {profile.profile.experience.length > 0 && (
          <Section
            meta={SECTION_META.experience}
            counts={totals.experience}
            isOpen={open.experience}
            onToggle={() => toggleSection("experience")}
            onAll={(v) =>
              setAllIndexes("experienceIndexes", profile.profile.experience.length, v)
            }
          >
            <div className="flex flex-col gap-2">
              {profile.profile.experience.map((job, index) => {
                const active = selection.experienceIndexes[index] !== false;
                return (
                  <ItemRow
                    key={index}
                    active={active}
                    onChange={(v) => setIndex("experienceIndexes", index, v)}
                    title={[job.title, job.company].filter(Boolean).join(" · ") || `משרה #${index + 1}`}
                    subtitle={[job.startDate, job.isCurrent ? "Present" : job.endDate]
                      .filter(Boolean)
                      .join(" – ")}
                  />
                );
              })}
            </div>
          </Section>
        )}

        {profile.profile.projects.length > 0 && (
          <Section
            meta={SECTION_META.projects}
            counts={totals.projects}
            isOpen={open.projects}
            onToggle={() => toggleSection("projects")}
            onAll={(v) =>
              setAllIndexes("projectIndexes", profile.profile.projects.length, v)
            }
          >
            <div className="flex flex-col gap-2">
              {profile.profile.projects.map((project, index) => {
                const active = selection.projectIndexes[index] !== false;
                return (
                  <ItemRow
                    key={index}
                    active={active}
                    onChange={(v) => setIndex("projectIndexes", index, v)}
                    title={project.name ?? `פרויקט #${index + 1}`}
                    subtitle={project.tech.slice(0, 5).join(" · ")}
                  />
                );
              })}
            </div>
          </Section>
        )}

        {profile.profile.education.length > 0 && (
          <Section
            meta={SECTION_META.education}
            counts={totals.education}
            isOpen={open.education}
            onToggle={() => toggleSection("education")}
            onAll={(v) =>
              setAllIndexes("educationIndexes", profile.profile.education.length, v)
            }
          >
            <div className="flex flex-col gap-2">
              {profile.profile.education.map((edu, index) => {
                const active = selection.educationIndexes[index] !== false;
                return (
                  <ItemRow
                    key={index}
                    active={active}
                    onChange={(v) => setIndex("educationIndexes", index, v)}
                    title={[edu.degree, edu.institution].filter(Boolean).join(", ") || `השכלה #${index + 1}`}
                    subtitle={[edu.startDate, edu.endDate].filter(Boolean).join(" – ")}
                  />
                );
              })}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({
  meta,
  counts,
  isOpen,
  onToggle,
  onAll,
  children,
}: {
  meta: { label: string; icon: React.ReactNode };
  counts: { active: number; total: number };
  isOpen: boolean;
  onToggle: () => void;
  onAll: (value: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/15">
      <div className="flex items-center justify-between gap-3 p-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex flex-1 items-center gap-2 text-right text-sm font-medium text-white"
        >
          <span className="text-green-400">{meta.icon}</span>
          {meta.label}
          <span className="text-xs text-slate-500">
            ({counts.active}/{counts.total})
          </span>
          <ChevronDown
            className={`mr-auto h-4 w-4 text-slate-500 transition-transform ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        <div className="flex gap-1">
          <SmallButton onClick={() => onAll(true)}>הכל</SmallButton>
          <SmallButton onClick={() => onAll(false)}>כלום</SmallButton>
        </div>
      </div>
      {isOpen && <div className="border-t border-white/5 p-3">{children}</div>}
    </div>
  );
}

function ItemRow({
  active,
  onChange,
  title,
  subtitle,
}: {
  active: boolean;
  onChange: (v: boolean) => void;
  title: string;
  subtitle?: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3 transition-colors ${
        active
          ? "border-white/10 bg-white/5 hover:bg-white/[0.08]"
          : "border-white/5 bg-transparent text-slate-500"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${active ? "text-white" : "text-slate-500 line-through"}`}>
          {title}
        </p>
        {subtitle && (
          <p className={`mt-0.5 text-xs ${active ? "text-slate-500" : "text-slate-600"}`}>
            {subtitle}
          </p>
        )}
      </div>
      <Toggle checked={active} onChange={onChange} />
    </label>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onChange(!checked);
      }}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-green-500" : "bg-slate-700"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? "translate-x-0.5" : "-translate-x-3.5"
        }`}
      />
    </button>
  );
}

function SmallButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-400 transition-colors hover:border-white/20 hover:text-white"
    >
      {children}
    </button>
  );
}

export function SelectionSummary({
  profile,
  selection,
}: {
  profile: CandidateProfile;
  selection: ProfileSelection;
}) {
  const totalSkills = SKILL_CATEGORIES.reduce(
    (acc, c) => acc + profile.profile.skills[c].length,
    0
  );
  const activeSkills = Object.values(selection.skills).filter(Boolean).length;
  const expActive = Object.values(selection.experienceIndexes).filter(Boolean).length;
  const projActive = Object.values(selection.projectIndexes).filter(Boolean).length;

  const allSkills = activeSkills === totalSkills;
  const Icon = allSkills ? CircleCheck : CircleSlash;
  const tone = allSkills ? "text-green-400" : "text-yellow-300";

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
      <Icon className={`h-3.5 w-3.5 ${tone}`} />
      <span>
        {activeSkills}/{totalSkills} כישורים
      </span>
      <span className="text-slate-600">·</span>
      <span>
        {expActive}/{profile.profile.experience.length} משרות
      </span>
      {profile.profile.projects.length > 0 && (
        <>
          <span className="text-slate-600">·</span>
          <span>
            {projActive}/{profile.profile.projects.length} פרויקטים
          </span>
        </>
      )}
    </div>
  );
}

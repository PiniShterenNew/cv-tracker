export type Skill = {
  name: string;
  levelScore: number;
  years: number | null;
  recencyInMonths: number | null;
  confidence: number;
  contextMentions: string[];
};

export type Experience = {
  title: string | null;
  company: string | null;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
  highlights: string[];
  technologies: string[];
};

export type Project = {
  name: string | null;
  description: string | null;
  tech: string[];
  highlights: string[];
};

export type Education = {
  degree: string | null;
  institution: string | null;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  details: string[];
};

export type Certification = {
  name: string | null;
  issuer: string | null;
  date: string | null;
};

export type CandidateProfile = {
  profile: {
    basics: {
      name: string | null;
      email: string | null;
      phone: string | null;
      location: string | null;
      linkedin: string | null;
      github: string | null;
      website: string | null;
    };
    classification: {
      domain: "frontend" | "backend" | "fullstack" | null;
      seniority: "junior" | "mid" | "senior" | "lead" | null;
      confidence: number;
    };
    skills: {
      languages: Skill[];
      frameworks: Skill[];
      databases: Skill[];
      cloud: Skill[];
      tools: Skill[];
      testing: Skill[];
      concepts: Skill[];
    };
    experience: Experience[];
    projects: Project[];
    education: Education[];
    certifications: Certification[];
    languagesSpoken: {
      language: string | null;
      level: string | null;
    }[];
  };
  analysis: {
    strengths: string[];
    gaps: string[];
    notes: string[];
  };
};

export type SkillCategory =
  | "languages"
  | "frameworks"
  | "databases"
  | "cloud"
  | "tools"
  | "testing"
  | "concepts";

export const SKILL_CATEGORIES: SkillCategory[] = [
  "languages",
  "frameworks",
  "databases",
  "cloud",
  "tools",
  "testing",
  "concepts",
];

export const SKILL_CATEGORY_LABELS: Record<SkillCategory, string> = {
  languages: "שפות תכנות",
  frameworks: "פריימוורקים",
  databases: "מסדי נתונים",
  cloud: "ענן ותשתית",
  tools: "כלים",
  testing: "בדיקות",
  concepts: "מושגים ומתודולוגיות",
};

/**
 * What the user chose to include from their profile when running a job search.
 * Skills are tracked by `category:name` so toggles survive across profile re-uploads.
 */
export type ProfileSelection = {
  includeSummary: boolean;
  skills: Record<string, boolean>;
  experienceIndexes: Record<number, boolean>;
  projectIndexes: Record<number, boolean>;
  educationIndexes: Record<number, boolean>;
  certificationIndexes: Record<number, boolean>;
};

export function skillKey(category: SkillCategory, name: string): string {
  return `${category}:${name.toLowerCase()}`;
}

export function defaultSelection(profile: CandidateProfile): ProfileSelection {
  const skills: Record<string, boolean> = {};
  for (const category of SKILL_CATEGORIES) {
    for (const skill of profile.profile.skills[category]) {
      if (!skill.name) continue;
      skills[skillKey(category, skill.name)] = true;
    }
  }

  const indexMap = (length: number): Record<number, boolean> => {
    const map: Record<number, boolean> = {};
    for (let i = 0; i < length; i += 1) map[i] = true;
    return map;
  };

  return {
    includeSummary: true,
    skills,
    experienceIndexes: indexMap(profile.profile.experience.length),
    projectIndexes: indexMap(profile.profile.projects.length),
    educationIndexes: indexMap(profile.profile.education.length),
    certificationIndexes: indexMap(profile.profile.certifications.length),
  };
}

/**
 * Reconciles a stored selection with the current profile shape.
 * - new skills/items default to "on"
 * - selections for items that no longer exist are dropped
 */
export function reconcileSelection(
  profile: CandidateProfile,
  stored: Partial<ProfileSelection> | null | undefined
): ProfileSelection {
  const base = defaultSelection(profile);
  if (!stored) return base;

  if (typeof stored.includeSummary === "boolean") base.includeSummary = stored.includeSummary;

  if (stored.skills) {
    for (const key of Object.keys(base.skills)) {
      if (key in stored.skills) base.skills[key] = !!stored.skills[key];
    }
  }

  const reconcileIndexes = (
    target: Record<number, boolean>,
    source: Record<number, boolean> | undefined
  ) => {
    if (!source) return;
    for (const key of Object.keys(target)) {
      const numKey = Number(key);
      if (numKey in source) target[numKey] = !!source[numKey];
    }
  };

  reconcileIndexes(base.experienceIndexes, stored.experienceIndexes);
  reconcileIndexes(base.projectIndexes, stored.projectIndexes);
  reconcileIndexes(base.educationIndexes, stored.educationIndexes);
  reconcileIndexes(base.certificationIndexes, stored.certificationIndexes);

  return base;
}

function joinDates(start: string | null, end: string | null, isCurrent?: boolean): string {
  const startText = start?.trim() ?? "";
  const endText = isCurrent ? "Present" : (end?.trim() ?? "");
  if (!startText && !endText) return "";
  if (!startText) return endText;
  if (!endText) return startText;
  return `${startText} – ${endText}`;
}

/**
 * Builds a clean, AI-friendly text representation from only the profile pieces
 * the user chose to include. This text is what gets sent to the job-matching
 * pipeline, so it controls exactly what the search "sees".
 */
export function buildFilteredCvText(
  profile: CandidateProfile,
  selection: ProfileSelection
): string {
  const lines: string[] = [];
  const { basics, classification, skills, experience, projects, education } = profile.profile;

  if (basics.name) lines.push(`Name: ${basics.name}`);
  if (basics.location) lines.push(`Location: ${basics.location}`);
  if (classification.domain || classification.seniority) {
    lines.push(
      `Profile: ${[classification.seniority, classification.domain].filter(Boolean).join(" ")} developer`
    );
  }

  if (selection.includeSummary && profile.analysis.strengths.length > 0) {
    lines.push("", "Summary:");
    for (const strength of profile.analysis.strengths) lines.push(`- ${strength}`);
  }

  const groupedSkills: string[] = [];
  for (const category of SKILL_CATEGORIES) {
    const names = skills[category]
      .filter((s) => s.name && selection.skills[skillKey(category, s.name)])
      .sort((a, b) => b.levelScore - a.levelScore)
      .map((s) => s.name as string);
    if (names.length > 0) {
      groupedSkills.push(`${SKILL_CATEGORY_LABELS[category]}: ${names.join(", ")}`);
    }
  }
  if (groupedSkills.length > 0) {
    lines.push("", "Skills:");
    for (const line of groupedSkills) lines.push(line);
  }

  const includedExperience = experience.filter((_, i) => selection.experienceIndexes[i]);
  if (includedExperience.length > 0) {
    lines.push("", "Experience:");
    for (const job of includedExperience) {
      const header = [job.title, job.company].filter(Boolean).join(" @ ");
      const dates = joinDates(job.startDate, job.endDate, job.isCurrent);
      lines.push(`- ${header}${dates ? ` (${dates})` : ""}`);
      for (const highlight of job.highlights) lines.push(`  • ${highlight}`);
      if (job.technologies.length > 0) lines.push(`  Tech: ${job.technologies.join(", ")}`);
    }
  }

  const includedProjects = projects.filter((_, i) => selection.projectIndexes[i]);
  if (includedProjects.length > 0) {
    lines.push("", "Projects:");
    for (const project of includedProjects) {
      lines.push(`- ${project.name ?? "Project"}`);
      if (project.description) lines.push(`  ${project.description}`);
      if (project.tech.length > 0) lines.push(`  Tech: ${project.tech.join(", ")}`);
    }
  }

  const includedEducation = education.filter((_, i) => selection.educationIndexes[i]);
  if (includedEducation.length > 0) {
    lines.push("", "Education:");
    for (const edu of includedEducation) {
      const header = [edu.degree, edu.institution].filter(Boolean).join(", ");
      const dates = joinDates(edu.startDate, edu.endDate);
      lines.push(`- ${header}${dates ? ` (${dates})` : ""}`);
    }
  }

  return lines.join("\n");
}

export function countActiveSkills(selection: ProfileSelection): number {
  return Object.values(selection.skills).filter(Boolean).length;
}

export function totalSkills(profile: CandidateProfile): number {
  return SKILL_CATEGORIES.reduce(
    (acc, category) => acc + profile.profile.skills[category].length,
    0
  );
}

import type { CandidateProfile, Skill } from "./candidate-profile";

const SKILL_CATEGORIES = [
  "languages",
  "frameworks",
  "databases",
  "cloud",
  "tools",
  "testing",
  "concepts",
] as const;

function isValidScore(v: unknown): boolean {
  return typeof v === "number" && v >= 0 && v <= 1;
}

function validateSkill(skill: unknown, path: string): string[] {
  const errs: string[] = [];
  if (typeof skill !== "object" || skill === null) {
    errs.push(`${path}: expected object`);
    return errs;
  }
  const s = skill as Record<string, unknown>;
  if (typeof s.name !== "string") errs.push(`${path}.name: must be string`);
  if (!isValidScore(s.levelScore)) errs.push(`${path}.levelScore: must be 0-1`);
  if (!isValidScore(s.confidence)) errs.push(`${path}.confidence: must be 0-1`);
  if (!Array.isArray(s.contextMentions)) errs.push(`${path}.contextMentions: must be array`);
  return errs;
}

function validateSkills(
  skills: unknown,
  path: string
): string[] {
  const errs: string[] = [];
  if (typeof skills !== "object" || skills === null) {
    return [`${path}: expected object`];
  }
  const s = skills as Record<string, unknown>;
  for (const cat of SKILL_CATEGORIES) {
    if (!Array.isArray(s[cat])) {
      errs.push(`${path}.${cat}: must be array`);
      continue;
    }
    (s[cat] as unknown[]).forEach((skill, i) => {
      errs.push(...validateSkill(skill, `${path}.${cat}[${i}]`));
    });
  }
  return errs;
}

export type ValidationResult =
  | { valid: true }
  | { valid: false; errors: string[] };

export function validateProfile(data: unknown): ValidationResult {
  const errs: string[] = [];

  if (typeof data !== "object" || data === null) {
    return { valid: false, errors: ["root: expected object"] };
  }

  const root = data as Record<string, unknown>;

  if (typeof root.profile !== "object" || root.profile === null) {
    return { valid: false, errors: ["profile: expected object"] };
  }

  const profile = root.profile as Record<string, unknown>;

  if (typeof profile.basics !== "object" || profile.basics === null) {
    errs.push("profile.basics: expected object");
  }

  if (typeof profile.classification !== "object" || profile.classification === null) {
    errs.push("profile.classification: expected object");
  } else {
    const cls = profile.classification as Record<string, unknown>;
    if (!isValidScore(cls.confidence)) errs.push("profile.classification.confidence: must be 0-1");
  }

  errs.push(...validateSkills(profile.skills, "profile.skills"));

  for (const key of ["experience", "projects", "education", "certifications", "languagesSpoken"]) {
    if (!Array.isArray(profile[key])) errs.push(`profile.${key}: must be array`);
  }

  if (typeof root.analysis !== "object" || root.analysis === null) {
    errs.push("analysis: expected object");
  } else {
    const analysis = root.analysis as Record<string, unknown>;
    for (const key of ["strengths", "gaps", "notes"]) {
      if (!Array.isArray(analysis[key])) errs.push(`analysis.${key}: must be array`);
    }
  }

  return errs.length === 0 ? { valid: true } : { valid: false, errors: errs };
}

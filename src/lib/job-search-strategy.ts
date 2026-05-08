import type { CvAnalysis, Job } from "./job-matching";

export type SearchExperience = "entry" | "junior" | "mid" | "senior" | "lead";
export type Workplace = "all" | "remote" | "hybrid" | "office";

export type SearchOptions = {
  location: string;
  workplace: Workplace;
  limit: number;
};

export type JobSearchPlan = {
  keywords: string[];
  experience: SearchExperience;
  aiCandidateLimit: number;
  minimumScore: number;
};

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, " ").replace(/\s+/g, " ").trim();
}

function unique(values: string[], limit: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const clean = value.replace(/\s+/g, " ").trim();
    const key = normalize(clean);
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= limit) break;
  }

  return result;
}

function hasAny(text: string, terms: string[]): boolean {
  return terms.some((term) => text.includes(term));
}

function getPrimaryDomain(cvAnalysis: CvAnalysis): "frontend" | "backend" | "fullstack" | "software" {
  const haystack = normalize(
    [
      ...cvAnalysis.domains,
      ...cvAnalysis.targetRoles,
      ...cvAnalysis.skills.slice(0, 20),
      ...cvAnalysis.keywords.slice(0, 20),
    ].join(" ")
  );

  const frontend = hasAny(haystack, [
    "frontend",
    "front-end",
    "front end",
    "react",
    "next.js",
    "vue",
    "angular",
    "ui",
  ]);
  const backend = hasAny(haystack, [
    "backend",
    "back-end",
    "back end",
    "node",
    "express",
    "api",
    "java",
    "spring",
    "python",
    "django",
    ".net",
    "c#",
    "sql",
  ]);

  if (hasAny(haystack, ["fullstack", "full stack"]) || (frontend && backend)) return "fullstack";
  if (backend) return "backend";
  if (frontend) return "frontend";
  return "software";
}

function withSeniority(role: string, seniority: CvAnalysis["seniority"]): string {
  if (seniority !== "senior" && seniority !== "lead") return role;
  if (/^(senior|lead|staff|principal)\b/i.test(role)) return role;
  return `${seniority === "lead" ? "Lead" : "Senior"} ${role}`;
}

function topSkill(cvAnalysis: CvAnalysis, aliases: string[]): string | null {
  const skills = cvAnalysis.skills.map((skill) => skill.toLowerCase());
  return aliases.find((alias) => skills.some((skill) => skill.includes(alias))) ?? null;
}

export function buildJobSearchPlan(cvAnalysis: CvAnalysis, limit = 50): JobSearchPlan {
  const domain = getPrimaryDomain(cvAnalysis);
  const roles = cvAnalysis.targetRoles
    .filter((role) => !/\b(manager|director|leadership|recruiter|sales)\b/i.test(role))
    .map((role) => withSeniority(role, cvAnalysis.seniority));

  const frontendFramework = topSkill(cvAnalysis, ["react", "next.js", "nextjs", "vue", "angular"]);
  const backendRuntime = topSkill(cvAnalysis, ["node", "java", "python", "c#", ".net", "go", "php", "ruby"]);
  const language = topSkill(cvAnalysis, ["typescript", "javascript", "python", "java", "c#", "go"]);

  const domainQueries: Record<typeof domain, string[]> = {
    frontend: [
      frontendFramework ? `${frontendFramework} Developer` : "",
      "Frontend Developer",
      "Web Developer",
      language ? `${language} Frontend Developer` : "",
    ],
    backend: [
      backendRuntime ? `${backendRuntime} Backend Developer` : "",
      "Backend Developer",
      "Software Engineer Backend",
      language ? `${language} Developer` : "",
    ],
    fullstack: [
      frontendFramework && backendRuntime ? `${frontendFramework} ${backendRuntime} Developer` : "",
      "Full Stack Developer",
      "Fullstack Developer",
      language ? `${language} Full Stack Developer` : "",
    ],
    software: [
      language ? `${language} Developer` : "",
      "Software Developer",
      "Software Engineer",
    ],
  };

  return {
    keywords: unique([...roles, ...domainQueries[domain]], 6),
    experience: getSearchExperience(cvAnalysis),
    aiCandidateLimit: Math.min(40, Math.max(18, Math.ceil(limit * 0.65))),
    minimumScore: cvAnalysis.seniority === "entry" || cvAnalysis.seniority === "junior" ? 0.52 : 0.56,
  };
}

export function getSearchExperience(cvAnalysis: CvAnalysis): SearchExperience {
  if (cvAnalysis.seniority === "entry") return "entry";
  if (cvAnalysis.seniority === "junior") return "junior";
  if (cvAnalysis.seniority === "senior") return "senior";
  if (cvAnalysis.seniority === "lead") return "lead";
  return "mid";
}

export function mergeJobs(jobs: Job[], extraJobs: Job[]): Job[] {
  const seen = new Set<string>();
  const merged: Job[] = [];

  for (const job of [...jobs, ...extraJobs]) {
    const key = `${job.title}|${job.company}|${job.url}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(job);
  }

  return merged;
}


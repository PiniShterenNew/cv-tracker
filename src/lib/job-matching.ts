export type Job = {
  title: string;
  description: string;
  company: string;
  url: string;
  location?: string;
  source?: string;
};

export type CvAnalysis = {
  skills: string[];
  keywords: string[];
  targetRoles: string[];
  seniority: "entry" | "junior" | "mid" | "senior" | "lead" | null;
  domains: string[];
};

export type MatchResult = {
  score: number;
  reason: string;
  fit: {
    requirements: {
      requirement: string;
      status: "match" | "partial" | "gap";
      evidence: string;
    }[];
    strengths: string[];
    gaps: string[];
    recommendations: string[];
  };
};

export type MatchedJob = Job &
  MatchResult & {
    rank: number;
  };

export type RankedCandidateJob = Job & {
  relevanceScore: number;
  relevanceSignals: string[];
};

const DOMAIN_KEYWORDS = {
  frontend: ["frontend", "front-end", "front end", "web developer", "ui developer", "react", "next.js", "vue", "angular"],
  backend: ["backend", "back-end", "back end", "server", "api", "node", "java", "spring", "python", "django", ".net", "c#"],
  fullstack: ["fullstack", "full stack", "full-stack"],
};

const HARD_NEGATIVE_KEYWORDS = [
  "account manager",
  "customer success",
  "business development",
  "head of",
  "director",
  "vp ",
  "vice president",
  "sales",
  "marketing",
  "customer support",
  "help desk",
  "recruiter",
  "talent acquisition",
  "product manager",
  "project manager",
  "business analyst",
];

const ROLE_MISMATCH_KEYWORDS = [
  "qa automation",
  "devops",
  "data engineer",
  "data analyst",
  "data scientist",
  "machine learning",
  "ml engineer",
];

const SENIORITY_NEGATIVE_KEYWORDS = [
  "staff",
  "principal",
  "architect",
  "10+ years",
  "8+ years",
  "7+ years",
];

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeJob(raw: unknown): Job | null {
  if (!raw || typeof raw !== "object") return null;

  const item = raw as Record<string, unknown>;
  const title = firstString(item.title, item.positionName, item.jobTitle, item.name);
  const description = stripHtml(
    firstString(
      item.description,
      item.descriptionText,
      item.descriptionHtml,
      item.jobDescription,
      item.text,
      item.summary
    )
  );
  const company = firstString(
    item.company,
    item.companyName,
    item.organization,
    item.hiringOrganization
  );
  const url = firstString(item.url, item.applyUrl, item.jobUrl, item.link, item.linkedinUrl);
  const location = firstString(item.location, item.jobLocation, item.place);
  const source = firstString(item.source, item.platform);

  if (!title || !description || !url) return null;

  return {
    title,
    description,
    company: company || "Unknown company",
    url,
    location: location || undefined,
    source: source || undefined,
  };
}

export function filterRelevantJobs(jobs: Job[], cvAnalysis?: CvAnalysis): Job[] {
  return selectJobsForAi(jobs, cvAnalysis, 30).map(({ relevanceScore, relevanceSignals, ...job }) => job);
}

function includesTerm(text: string, term: string): boolean {
  const normalized = normalizeText(term);
  if (normalized.length < 2) return false;
  if (normalized.length <= 2) {
    return text.split(/\s+/).includes(normalized);
  }
  return text.includes(normalized);
}

function getSeniorityPenaltyTerms(seniority?: CvAnalysis["seniority"]): string[] {
  if (seniority === "senior" || seniority === "lead") return [];
  return ["senior", "lead", "staff", "principal", "architect", "6+ years", "5+ years"];
}

function inferCandidateDomain(cvAnalysis?: CvAnalysis): keyof typeof DOMAIN_KEYWORDS | "software" {
  const text = normalizeText(
    [
      ...(cvAnalysis?.domains ?? []),
      ...(cvAnalysis?.targetRoles ?? []),
      ...(cvAnalysis?.skills ?? []).slice(0, 20),
      ...(cvAnalysis?.keywords ?? []).slice(0, 20),
    ].join(" ")
  );

  const frontend = DOMAIN_KEYWORDS.frontend.some((term) => includesTerm(text, term));
  const backend = DOMAIN_KEYWORDS.backend.some((term) => includesTerm(text, term));
  const fullstack = DOMAIN_KEYWORDS.fullstack.some((term) => includesTerm(text, term));

  if (fullstack || (frontend && backend)) return "fullstack";
  if (backend) return "backend";
  if (frontend) return "frontend";
  return "software";
}

function domainSignals(domain: ReturnType<typeof inferCandidateDomain>): string[] {
  if (domain === "software") return [];
  if (domain === "fullstack") {
    return [...DOMAIN_KEYWORDS.fullstack, ...DOMAIN_KEYWORDS.frontend, ...DOMAIN_KEYWORDS.backend];
  }
  return DOMAIN_KEYWORDS[domain];
}

function unrelatedDomainPenalty(fullText: string, domain: ReturnType<typeof inferCandidateDomain>): string | null {
  if (domain === "fullstack" || domain === "software") return null;
  if (domain === "frontend" && DOMAIN_KEYWORDS.backend.some((term) => includesTerm(fullText, term))) {
    const hasFrontend = DOMAIN_KEYWORDS.frontend.some((term) => includesTerm(fullText, term));
    return hasFrontend ? null : "backend-only mismatch";
  }
  if (domain === "backend" && DOMAIN_KEYWORDS.frontend.some((term) => includesTerm(fullText, term))) {
    const hasBackend = DOMAIN_KEYWORDS.backend.some((term) => includesTerm(fullText, term));
    return hasBackend ? null : "frontend-only mismatch";
  }
  return null;
}

function roleMismatchPenalty(fullText: string, cvAnalysis?: CvAnalysis): boolean {
  const allowedText = normalizeText(
    [...(cvAnalysis?.targetRoles ?? []), ...(cvAnalysis?.skills ?? []), ...(cvAnalysis?.domains ?? [])].join(" ")
  );
  return ROLE_MISMATCH_KEYWORDS.some(
    (term) => includesTerm(fullText, term) && !includesTerm(allowedText, term)
  );
}

function scoreJobRelevance(job: Job, cvAnalysis?: CvAnalysis): Pick<RankedCandidateJob, "relevanceScore" | "relevanceSignals"> {
  const title = normalizeText(job.title);
  const description = normalizeText(job.description);
  const location = normalizeText(job.location ?? "");
  const fullText = `${title} ${description} ${location}`;
  const domain = inferCandidateDomain(cvAnalysis);
  const cvTerms = [
    ...(cvAnalysis?.skills ?? []),
    ...(cvAnalysis?.keywords ?? []),
    ...(cvAnalysis?.targetRoles ?? []),
    ...(cvAnalysis?.domains ?? []),
  ]
    .map(normalizeText)
    .filter((term) => term.length > 2);

  let score = 0;
  const signals: string[] = [];

  for (const term of cvAnalysis?.targetRoles ?? []) {
    const normalized = normalizeText(term);
    if (!normalized) continue;
    if (title.includes(normalized)) {
      score += 12;
      signals.push(`title role: ${term}`);
    } else if (description.includes(normalized)) {
      score += 5;
      signals.push(`role: ${term}`);
    }
  }

  for (const signal of domainSignals(domain)) {
    if (includesTerm(title, signal)) {
      score += 5;
      signals.push(`title domain: ${signal}`);
    } else if (includesTerm(description, signal)) {
      score += 2;
      signals.push(`domain: ${signal}`);
    }
  }

  for (const skill of (cvAnalysis?.skills ?? []).slice(0, 18)) {
    if (includesTerm(title, skill)) {
      score += 6;
      signals.push(`title skill: ${skill}`);
    } else if (includesTerm(description, skill)) {
      score += 3;
      signals.push(`skill: ${skill}`);
    }
  }

  for (const term of cvTerms.slice(0, 35)) {
    if (title.includes(term)) score += 2;
    else if (description.includes(term)) score += 1;
  }

  const hardPenalty = HARD_NEGATIVE_KEYWORDS.some((term) => fullText.includes(term));
  const roleMismatch = roleMismatchPenalty(fullText, cvAnalysis);
  const domainMismatch = unrelatedDomainPenalty(fullText, domain);
  const seniorityPenalty = getSeniorityPenaltyTerms(cvAnalysis?.seniority).some((term) =>
    fullText.includes(term)
  );
  if (hardPenalty) {
    score -= 16;
    signals.push("hard negative");
  }
  if (roleMismatch) {
    score -= 10;
    signals.push("role mismatch");
  }
  if (domainMismatch) {
    score -= 8;
    signals.push(domainMismatch);
  }
  if (seniorityPenalty) {
    score -= 8;
    signals.push("seniority mismatch");
  }

  return {
    relevanceScore: score,
    relevanceSignals: Array.from(new Set(signals)).slice(0, 8),
  };
}

export function selectJobsForAi(
  jobs: Job[],
  cvAnalysis?: CvAnalysis,
  limit = 30
): RankedCandidateJob[] {
  const seen = new Set<string>();
  const ranked: RankedCandidateJob[] = [];

  for (const job of jobs) {
    const key = `${job.title}|${job.company}|${job.url}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const relevance = scoreJobRelevance(job, cvAnalysis);
    ranked.push({ ...job, ...relevance });
  }

  const sorted = ranked.sort((a, b) => b.relevanceScore - a.relevanceScore);
  const positive = sorted.filter((job) => job.relevanceScore > 0);

  return (positive.length > 0 ? positive : sorted).slice(0, limit);
}

function trimForStorage(job: Job & MatchResult): Job & MatchResult {
  return {
    ...job,
    description: job.description.slice(0, 3500),
    reason: job.reason.slice(0, 280),
    fit: {
      requirements: job.fit.requirements.slice(0, 8).map((item) => ({
        requirement: item.requirement.slice(0, 180),
        status: item.status,
        evidence: item.evidence.slice(0, 180),
      })),
      strengths: job.fit.strengths.slice(0, 6).map((item) => item.slice(0, 180)),
      gaps: job.fit.gaps.slice(0, 6).map((item) => item.slice(0, 180)),
      recommendations: job.fit.recommendations.slice(0, 5).map((item) => item.slice(0, 180)),
    },
  };
}

export type RankedResults = {
  topJobs: MatchedJob[];
  maybeJobs: MatchedJob[];
};

export function rankTopMatches(results: (Job & MatchResult)[], minimumScore = 0.8): RankedResults {
  const sorted = results.slice().sort((a, b) => b.score - a.score);

  const topJobs = sorted
    .filter((job) => job.score >= minimumScore)
    .slice(0, 10)
    .map((job, index) => ({ ...trimForStorage(job), rank: index + 1 }));

  const topUrls = new Set(topJobs.map((job) => job.url));
  const maybeJobs = sorted
    .filter((job) => job.score >= 0.65 && job.score < minimumScore && !topUrls.has(job.url))
    .slice(0, 10)
    .map((job, index) => ({ ...trimForStorage(job), rank: index + 1 }));

  return { topJobs, maybeJobs };
}

export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  mapper: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      results[currentIndex] = await mapper(items[currentIndex], currentIndex);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(Math.max(limit, 1), items.length) }, () => worker())
  );

  return results;
}

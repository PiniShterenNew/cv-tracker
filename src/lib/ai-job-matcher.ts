import { GoogleGenerativeAI } from "@google/generative-ai";
import type { CvAnalysis, Job, MatchResult } from "./job-matching";

const cache = new Map<string, MatchResult>();

function stripCodeFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();
}

function getModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY environment variable is not set");

  return new GoogleGenerativeAI(apiKey).getGenerativeModel({ model: "gemini-2.5-flash" });
}

async function generateJson(prompt: string): Promise<unknown> {
  const result = await getModel().generateContent(prompt);
  const cleaned = stripCodeFences(result.response.text());

  try {
    return JSON.parse(cleaned) as unknown;
  } catch {
    throw new Error(`Gemini returned invalid JSON:\n${cleaned.slice(0, 300)}`);
  }
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
}

function defaultFit(reason: string): MatchResult["fit"] {
  return {
    requirements: [],
    strengths: reason ? [reason] : [],
    gaps: [],
    recommendations: [],
  };
}

function asFit(value: unknown, reason: string): MatchResult["fit"] {
  const record = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const rawRequirements = Array.isArray(record.requirements) ? record.requirements : [];

  const requirements = rawRequirements
    .map((item) => {
      const req = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      const status = req.status;
      if (typeof req.requirement !== "string" || !req.requirement.trim()) return null;
      return {
        requirement: req.requirement.trim(),
        status:
          status === "match" || status === "partial" || status === "gap"
            ? status
            : ("partial" as const),
        evidence:
          typeof req.evidence === "string" && req.evidence.trim()
            ? req.evidence.trim()
            : "No specific evidence provided.",
      };
    })
    .filter((item): item is MatchResult["fit"]["requirements"][number] => Boolean(item))
    .slice(0, 8);

  const fit = {
    requirements,
    strengths: asStringArray(record.strengths).slice(0, 6),
    gaps: asStringArray(record.gaps).slice(0, 6),
    recommendations: asStringArray(record.recommendations).slice(0, 5),
  };

  if (
    fit.requirements.length === 0 &&
    fit.strengths.length === 0 &&
    fit.gaps.length === 0 &&
    fit.recommendations.length === 0
  ) {
    return defaultFit(reason);
  }

  return fit;
}

export async function analyzeCv(cvText: string): Promise<CvAnalysis> {
  const parsed = await generateJson(`Analyze the CV text and return ONLY JSON with this schema:
{
  "skills": string[],
  "keywords": string[],
  "targetRoles": string[],
  "seniority": "entry" | "junior" | "mid" | "senior" | "lead" | null,
  "domains": string[]
}

Focus on job-search matching terms. Use canonical tech names. Prefer roles the candidate can credibly apply for now.
Do not invent experience. Avoid broad or inflated roles that are not supported by the CV.

CV:
${cvText.slice(0, 16000)}`);

  const record = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  const seniority = record.seniority;

  return {
    skills: asStringArray(record.skills).slice(0, 40),
    keywords: asStringArray(record.keywords).slice(0, 30),
    targetRoles: asStringArray(record.targetRoles).slice(0, 10),
    seniority:
      seniority === "entry" ||
      seniority === "junior" ||
      seniority === "mid" ||
      seniority === "senior" ||
      seniority === "lead"
        ? seniority
        : null,
    domains: asStringArray(record.domains).slice(0, 10),
  };
}

function cacheKey(job: Job, cvAnalysis: CvAnalysis): string {
  return JSON.stringify({
    title: job.title,
    company: job.company,
    url: job.url,
    skills: cvAnalysis.skills.slice(0, 20),
    roles: cvAnalysis.targetRoles,
  });
}

export async function matchJob(job: Job, cvAnalysis: CvAnalysis, cvText: string): Promise<MatchResult> {
  const key = cacheKey(job, cvAnalysis);
  const cached = cache.get(key);
  if (cached) return cached;

  const parsed = await generateJson(`You are a precise job matching engine.
Return ONLY JSON:
{
  "score": number,
  "reason": string,
  "fit": {
    "requirements": [
      {
        "requirement": string,
        "status": "match" | "partial" | "gap",
        "evidence": string
      }
    ],
    "strengths": string[],
    "gaps": string[],
    "recommendations": string[]
  }
}

Scoring rules:
- score must be between 0 and 1.
- 0.85-1.0: excellent match across role title, core requirements, seniority, and work mode/location if stated.
- 0.70-0.84: good match with a few realistic gaps.
- 0.55-0.69: possible match, but only if role and domain are clearly aligned.
- below 0.55: role/domain/seniority mismatch, weak skill overlap, or not enough evidence.
- Judge the candidate's actual target roles/domains from CV analysis. Do not assume frontend unless the CV says frontend.
- Penalize management, sales, support, QA, data, DevOps, or unrelated domains unless the CV analysis explicitly supports them.
- Penalize senior/staff/principal/lead roles when the CV analysis is entry/junior/mid.
- A job title/domain mismatch must usually score below 0.55 even if a few technologies overlap.
- Keep reason under 28 words and mention the strongest fit plus any notable gap.
- Extract 4-8 concrete job requirements from the exact job description.
- Mark each requirement as match, partial, or gap using only evidence from the CV.
- Strengths and gaps must be specific and directly tied to the job requirements.
- Recommendations should be practical resume/application improvements for this role.

CV analysis:
${JSON.stringify(cvAnalysis)}

CV excerpt:
${cvText.slice(0, 8000)}

Job:
${JSON.stringify({
  title: job.title,
  company: job.company,
  location: job.location,
  description: job.description.slice(0, 6000),
})}`);

  const record = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  const rawScore = typeof record.score === "number" ? record.score : 0;
  const reason =
    typeof record.reason === "string" && record.reason.trim()
      ? record.reason.trim()
      : "AI did not provide a specific reason.";
  const result = {
    score: Math.max(0, Math.min(1, rawScore)),
    reason,
    fit: asFit(record.fit, reason),
  };

  cache.set(key, result);
  return result;
}

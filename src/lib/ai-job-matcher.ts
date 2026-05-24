import { GoogleGenerativeAI } from "@google/generative-ai";
import type { CvAnalysis, Job, MatchResult } from "./job-matching";

const cache = new Map<string, MatchResult>();

function stripCodeFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();
}

function getModel(maxOutputTokens = 4096) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY environment variable is not set");

  return new GoogleGenerativeAI(apiKey).getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      maxOutputTokens,
      // @ts-expect-error thinkingConfig is a valid Gemini 2.5 parameter not yet in SDK types
      thinkingConfig: { thinkingBudget: 0 },
    },
  });
}

function repairTruncatedJson(text: string): string {
  // Close any open string by appending a quote if needed
  let s = text.trimEnd();
  // Count unescaped quotes to detect open string
  let inString = false;
  let escaped = false;
  for (const ch of s) {
    if (escaped) { escaped = false; continue; }
    if (ch === "\\") { escaped = true; continue; }
    if (ch === '"') inString = !inString;
  }
  if (inString) s += '"';

  // Close open arrays and objects
  const stack: string[] = [];
  inString = false;
  escaped = false;
  for (const ch of s) {
    if (escaped) { escaped = false; continue; }
    if (ch === "\\") { escaped = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === "{") stack.push("}");
    else if (ch === "[") stack.push("]");
    else if (ch === "}" || ch === "]") stack.pop();
  }
  // Remove trailing comma before closing
  s = s.replace(/,\s*$/, "");
  for (const closer of stack.reverse()) s += closer;
  return s;
}

async function generateJson(prompt: string, maxOutputTokens = 4096): Promise<unknown> {
  const result = await getModel(maxOutputTokens).generateContent(prompt);

  const text = result.response.text();
  const cleaned = stripCodeFences(text);

  try {
    return JSON.parse(cleaned) as unknown;
  } catch {
    const repaired = repairTruncatedJson(cleaned);
    try {
      return JSON.parse(repaired) as unknown;
    } catch {
      throw new Error(`Gemini returned invalid JSON:\n${cleaned.slice(0, 300)}`);
    }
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
    .slice(0, 6);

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
  const parsed = await generateJson(`Analyze the CV and return ONLY JSON matching this exact schema — no extra fields:
{
  "skills": string[],
  "keywords": string[],
  "targetRoles": string[],
  "seniority": "entry" | "junior" | "mid" | "senior" | "lead" | null,
  "domains": string[]
}

Rules:
- skills: up to 20 items. Canonical tech names only (TypeScript not TS). Proven by experience/projects.
- keywords: up to 15 items. Concrete technologies, domain terms, role synonyms for job-board search.
- targetRoles: up to 5 items. Search-ready titles the candidate can credibly apply for now.
- seniority: single value based on years and signals in CV.
- domains: up to 5 items. High-level areas (e.g. frontend, backend, devops).
- Do not invent experience. Exclude weakly-implied technologies.

CV:
${cvText.slice(0, 12000)}`, 4096);

  const record = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  const seniority = record.seniority;

  return {
    skills: asStringArray(record.skills).slice(0, 20),
    keywords: asStringArray(record.keywords).slice(0, 15),
    targetRoles: asStringArray(record.targetRoles).slice(0, 5),
    seniority:
      seniority === "entry" ||
      seniority === "junior" ||
      seniority === "mid" ||
      seniority === "senior" ||
      seniority === "lead"
        ? seniority
        : null,
    domains: asStringArray(record.domains).slice(0, 5),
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
Return ONLY JSON — ALL text fields (reason, requirement, evidence, strengths, gaps, recommendations) MUST be written in Hebrew:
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

Language rule: Write ALL descriptive text in Hebrew. Only technical terms (TypeScript, React, Node.js, etc.) stay in English within the Hebrew text.

Scoring rules:
- score must be between 0 and 1. Be STRICT — most jobs should score below 0.80.
- 0.80-1.0: STRONG match only. Candidate meets 75%+ of stated requirements with direct CV evidence. Role title, domain, seniority all align. Reserve this range for genuinely excellent fits.
- 0.65-0.79: Reasonable match with clear gaps. Worth considering but not a top pick.
- 0.50-0.64: Partial match — role or domain aligned but meaningful requirements missing.
- below 0.50: Mismatch in role, domain, or seniority; weak skill overlap.
- Gate rule: if 2+ must-have requirements are gaps → score must be below 0.65.
- Gate rule: if role title or domain clearly mismatches → score must be below 0.55.
- Seniority gate: use the seniority in the CV analysis (it may be overridden by the user). If seniority is entry/junior/mid and the job explicitly requires 5+ years experience, team leadership, or staff/principal/architect titles → score must be below 0.60. If seniority is senior/lead and the job targets junior/entry → score must be below 0.60.
- Do NOT round up scores generously. When uncertain between two bands, choose the lower one.
- Judge the candidate's actual target roles/domains from CV analysis. Do not assume frontend unless the CV says frontend.
- Penalize management, sales, support, QA, data, DevOps, or unrelated domains unless the CV analysis explicitly supports them.
- Keep reason under 28 words (in Hebrew) and mention the strongest fit plus any notable gap.
- Extract 4-6 concrete job requirements from the exact job description.
- Mark each requirement as match, partial, or gap using only evidence from the CV.
- Strengths and gaps must be specific and directly tied to the job requirements.
- Recommendations should be honest, practical resume/application improvements for this role. Do not suggest adding skills the candidate has not claimed.

CV analysis:
${JSON.stringify(cvAnalysis)}

CV excerpt:
${cvText.slice(0, 8000)}

Job:
${JSON.stringify({
  title: job.title,
  company: job.company,
  location: job.location,
  description: job.description.slice(0, 4000),
})}`, 8192);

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

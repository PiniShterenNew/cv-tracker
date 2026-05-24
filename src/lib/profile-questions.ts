import { GoogleGenerativeAI } from "@google/generative-ai";
import type { CandidateProfile } from "./candidate-profile";

export type ProfileQuestion = {
  id: string;
  skill: string;
  question: string;
  reason: string;
  options: string[];
};

function stripCodeFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();
}

function asStringArray(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, limit);
}

function normalizeQuestions(value: unknown): ProfileQuestion[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, index) => {
      const record = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
      const skill = typeof record.skill === "string" ? record.skill.trim() : "";
      const question = typeof record.question === "string" ? record.question.trim() : "";
      const reason = typeof record.reason === "string" ? record.reason.trim() : "";
      const options = asStringArray(record.options, 4);
      if (!skill || !question || options.length < 2) return null;
      return {
        id: typeof record.id === "string" && record.id.trim() ? record.id.trim() : `q-${index + 1}`,
        skill,
        question,
        reason: reason || "This detail can improve matching and the tailored resume.",
        options,
      };
    })
    .filter((item): item is ProfileQuestion => Boolean(item))
    .slice(0, 6);
}

export async function generateProfileQuestions(profile: CandidateProfile): Promise<ProfileQuestion[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY environment variable is not set");

  const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      maxOutputTokens: 2048,
      // @ts-expect-error thinkingConfig is a valid Gemini 2.5 parameter not yet in SDK types
      thinkingConfig: { thinkingBudget: 0 },
    },
  });
  const result = await model.generateContent(`You generate short clarification questions after parsing a candidate CV.
Return ONLY a JSON array. No markdown.

Each item:
{
  "id": string,
  "skill": string,
  "question": string,
  "reason": string,
  "options": string[]
}

Rules:
- Ask 4-6 questions max.
- Focus on technologies, seniority, production depth, recency, ownership, and target roles.
- Ask only about ambiguous or high-impact details visible from the profile.
- Do not ask for private/sensitive information.
- Options should be concise answer choices such as "Production, 2+ years", "Small project only", "Not current".
- Keep language natural Hebrew.

Candidate profile:
${JSON.stringify(profile).slice(0, 18000)}`);

  const cleaned = stripCodeFences(result.response.text());
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`Gemini returned invalid JSON:\n${cleaned.slice(0, 300)}`);
  }

  return normalizeQuestions(parsed);
}

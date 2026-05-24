import { GoogleGenerativeAI } from "@google/generative-ai";
import type { CandidateProfile } from "./candidate-profile";
import { getCvPrompt } from "./cv-prompt";
import { validateProfile } from "./profile-validator";

function stripCodeFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();
}

export async function callGemini(rawText: string): Promise<CandidateProfile> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY environment variable is not set");

  const client = new GoogleGenerativeAI(apiKey);
  const model = client.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      maxOutputTokens: 8192,
      // @ts-expect-error thinkingConfig is a valid Gemini 2.5 parameter not yet in SDK types
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

  const prompt = getCvPrompt(rawText);
  const result = await model.generateContent(prompt);
  const responseText = result.response.text();

  const cleaned = stripCodeFences(responseText);

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`Gemini returned invalid JSON:\n${cleaned.slice(0, 300)}`);
  }

  const validation = validateProfile(parsed);
  if (!validation.valid) {
    throw new Error(`Profile schema validation failed:\n${validation.errors.join("\n")}`);
  }

  return parsed as CandidateProfile;
}

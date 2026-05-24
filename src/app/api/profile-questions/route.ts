import { NextRequest, NextResponse } from "next/server";
import { generateProfileQuestions } from "@/lib/profile-questions";
import type { CandidateProfile } from "@/lib/candidate-profile";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const profile =
    body && typeof body === "object" ? (body as Record<string, unknown>).profile : null;

  if (!profile || typeof profile !== "object") {
    return NextResponse.json({ error: "Body must contain a profile object" }, { status: 400 });
  }

  try {
    const questions = await generateProfileQuestions(profile as CandidateProfile);
    return NextResponse.json({ questions });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}

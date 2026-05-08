import { NextRequest, NextResponse } from "next/server";
import { callGemini } from "@/lib/gemini-client";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    typeof (body as Record<string, unknown>).text !== "string"
  ) {
    return NextResponse.json({ error: "Body must contain a 'text' string field" }, { status: 400 });
  }

  const text = ((body as Record<string, unknown>).text as string).trim();
  if (!text) {
    return NextResponse.json({ error: "Text field must not be empty" }, { status: 400 });
  }

  try {
    const profile = await callGemini(text);
    return NextResponse.json(profile);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}

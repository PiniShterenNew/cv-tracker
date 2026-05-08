import { NextRequest, NextResponse } from "next/server";
import { extractPdfText } from "@/lib/pdf-text";

export async function POST(req: NextRequest) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request format" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (file.type !== "application/pdf") {
    return NextResponse.json({ error: "File must be a PDF" }, { status: 400 });
  }

  try {
    const result = await extractPdfText(await file.arrayBuffer());
    if (!result.text) {
      return NextResponse.json(
        { error: "PDF contains no extractable text (scanned image?)" },
        { status: 422 }
      );
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to read PDF — file may be corrupted" },
      { status: 422 }
    );
  }
}

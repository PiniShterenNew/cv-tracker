"use client";

import { useCallback, useRef, useState } from "react";
import { AlertCircle, FileText, Loader2, Sparkles, UploadCloud } from "lucide-react";
import type { CandidateProfile } from "@/lib/candidate-profile";

type Status = "idle" | "extracting" | "building" | "error";

interface Props {
  onSuccess: (data: { profile: CandidateProfile; cvText: string; fileName: string }) => void;
}

export default function CvUpload({ onSuccess }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (file.type !== "application/pdf") {
        setError("אפשר להעלות קובץ PDF בלבד.");
        setStatus("error");
        return;
      }

      setStatus("extracting");
      setError("");

      const form = new FormData();
      form.append("file", file);

      try {
        const parseResponse = await fetch("/api/parse-cv", { method: "POST", body: form });
        const parsed = await parseResponse.json();

        if (!parseResponse.ok || typeof parsed.text !== "string") {
          setError(parsed.error ?? "לא הצלחתי לקרוא את קובץ קורות החיים.");
          setStatus("error");
          return;
        }

        setStatus("building");

        const profileResponse = await fetch("/api/build-profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: parsed.text }),
        });
        const profile = await profileResponse.json();

        if (!profileResponse.ok) {
          setError(profile.error ?? "לא הצלחתי לבנות פרופיל מהקובץ.");
          setStatus("error");
          return;
        }

        onSuccess({ profile: profile as CandidateProfile, cvText: parsed.text, fileName: file.name });
      } catch {
        setError("שגיאת רשת. נסה שוב בעוד רגע.");
        setStatus("error");
      }
    },
    [onSuccess]
  );

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setDragging(false);
      const file = event.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const retry = () => {
    setStatus("idle");
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const isWorking = status === "extracting" || status === "building";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5" dir="rtl">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        disabled={isWorking}
        className={`
          glass glass-hover flex min-h-80 w-full cursor-pointer flex-col items-center justify-center gap-6
          rounded-lg p-10 text-center outline-none transition-all duration-200
          focus-visible:ring-2 focus-visible:ring-green-500 disabled:cursor-wait
          ${dragging ? "border-green-500/60 bg-green-500/5" : ""}
          ${status === "error" ? "border-red-500/40" : ""}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) handleFile(file);
          }}
        />

        {isWorking ? (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-green-500/20 bg-green-500/10">
              <Loader2 className="h-7 w-7 animate-spin text-green-400" />
            </div>
            <div>
              <p className="text-lg font-semibold text-white">
                {status === "extracting" ? "קורא את קורות החיים" : "בונה פרופיל AI"}
              </p>
              <p className="mt-2 text-sm text-slate-400">
                {status === "extracting"
                  ? "מחלץ טקסט מה-PDF לפני שליחה לניתוח"
                  : "מזהה תפקיד, כישורים, ניסיון ופערים"}
              </p>
            </div>
          </>
        ) : status === "error" ? (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10">
              <AlertCircle className="h-7 w-7 text-red-300" />
            </div>
            <div>
              <p className="font-semibold text-red-300">{error}</p>
              <span
                role="button"
                tabIndex={0}
                onClick={(event) => {
                  event.stopPropagation();
                  retry();
                }}
                className="mt-3 inline-block text-sm text-slate-400 underline underline-offset-2 transition-colors hover:text-white"
              >
                נסה שוב
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="relative">
              <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-green-500/20 bg-green-500/10">
                <UploadCloud className="h-7 w-7 text-green-400" />
              </div>
              <div className="absolute -left-2 -top-2 flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-slate-900">
                <Sparkles className="h-4 w-4 text-green-400" />
              </div>
            </div>
            <div>
              <p className="text-xl font-semibold text-white">העלה קורות חיים</p>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
                ננתח את ה-PDF, ניצור פרופיל מועמד שמור, ואז נעביר אותך למסך הראשי.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {["PDF", "ניתוח AI", "פרופיל שמור"].map((tag) => (
                <span key={tag} className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                  {tag}
                </span>
              ))}
            </div>
          </>
        )}
      </button>
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <FileText className="h-3.5 w-3.5" />
        הקובץ עצמו לא נשמר. הפרופיל והטקסט נשמרים מקומית בדפדפן.
      </div>
    </div>
  );
}

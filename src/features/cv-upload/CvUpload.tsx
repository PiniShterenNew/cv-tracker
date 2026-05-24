"use client";

import { useCallback, useRef, useState } from "react";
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
    <div className="w-full" dir="rtl">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        disabled={isWorking}
        className={[
          "w-full bg-surface-container-lowest border rounded-xl p-16 flex flex-col items-center justify-center gap-4 cursor-pointer transition-colors relative overflow-hidden group",
          dragging ? "border-primary-container" : "border-outline-variant",
          status === "error" ? "border-error/40" : "",
        ].join(" ")}
        style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
      >
        {/* hover overlay */}
        <div className="absolute inset-0 bg-secondary-fixed/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />

        {isWorking ? (
          <>
            <div className="w-16 h-16 rounded-lg bg-surface-container-high flex items-center justify-center text-primary-container border border-outline-variant mb-2">
              <span className="material-symbols-outlined text-4xl text-secondary animate-spin" style={{ animationDuration: "1s" }}>
                progress_activity
              </span>
            </div>
            <h2 className="font-display text-h2 text-primary">
              {status === "extracting" ? "קורא את קורות החיים" : "בונה פרופיל AI"}
            </h2>
            <p className="text-body-md text-on-surface-variant">
              {status === "extracting"
                ? "מחלץ טקסט מה-PDF לפני שליחה לניתוח"
                : "מזהה תפקיד, כישורים, ניסיון ופערים"}
            </p>
          </>
        ) : status === "error" ? (
          <>
            <div className="w-16 h-16 rounded-lg bg-error-container flex items-center justify-center border border-error/20 mb-2">
              <span className="material-symbols-outlined text-4xl text-error">error</span>
            </div>
            <p className="font-display text-h3 text-error">{error}</p>
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); retry(); }}
              className="text-body-sm text-on-surface-variant underline underline-offset-2 hover:text-primary transition-colors"
            >
              נסה שוב
            </span>
          </>
        ) : (
          <>
            <div className="w-16 h-16 rounded-lg bg-surface-container-high flex items-center justify-center text-primary-container border border-outline-variant mb-2">
              <span className="material-symbols-outlined text-4xl" style={{ fontVariationSettings: "'FILL' 0" }}>
                upload_file
              </span>
            </div>
            <h2 className="font-display text-h2 text-primary">גרור ושחרר קובץ PDF לכאן</h2>
            <p className="text-body-md text-on-surface-variant">או לחץ לבחירת קובץ מהמחשב</p>
            <div className="mt-2 bg-primary-container text-on-primary text-body-md py-3 px-8 rounded-lg hover:bg-surface-tint transition-colors">
              בחר קובץ
            </div>
          </>
        )}
      </button>
    </div>
  );
}

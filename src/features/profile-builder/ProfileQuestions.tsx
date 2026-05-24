"use client";

import { useEffect, useMemo, useState } from "react";
import type { CandidateProfile } from "@/lib/candidate-profile";
import type { ProfileQuestion } from "@/lib/profile-questions";

type Status = "idle" | "loading" | "done" | "error";

export default function ProfileQuestions({ profile }: { profile: CandidateProfile }) {
  const [status, setStatus] = useState<Status>("idle");
  const [questions, setQuestions] = useState<ProfileQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const answered = useMemo(() => Object.keys(answers).length, [answers]);

  const loadQuestions = async () => {
    setStatus("loading");
    setError("");
    setAnswers({});
    try {
      const res = await fetch("/api/profile-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "לא הצלחתי לייצר שאלות דיוק.");
      setQuestions(Array.isArray(data.questions) ? data.questions : []);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "שגיאה לא ידועה");
      setStatus("error");
    }
  };

  useEffect(() => {
    loadQuestions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="bg-surface-container-lowest border border-outline-variant rounded-xl p-gutter"
      style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
    >
      <div className="flex items-start justify-between gap-stack-md mb-stack-md">
        <div className="flex items-start gap-stack-sm">
          <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center border border-outline-variant">
            <span className="material-symbols-outlined text-primary text-[20px]">help_circle</span>
          </div>
          <div>
            <h2 className="font-display text-h3 text-on-surface">שאלות דיוק אוטומטיות</h2>
            <p className="text-body-sm text-on-surface-variant mt-0.5">
              AI מזהה נקודות עמומות בקורות החיים
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadQuestions}
          disabled={status === "loading"}
          className="flex items-center gap-2 border border-outline-variant text-on-surface-variant px-3 py-2 rounded-lg text-body-sm hover:bg-surface-container transition-colors disabled:opacity-60"
        >
          <span className={`material-symbols-outlined text-[18px] ${status === "loading" ? "animate-spin" : ""}`}>
            {status === "loading" ? "progress_activity" : "refresh"}
          </span>
          רענן
        </button>
      </div>

      {status === "loading" && (
        <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-primary text-[18px] animate-spin" style={{ animationDuration: "1s" }}>progress_activity</span>
          בונה שאלות לפי המסמך שהועלה...
        </div>
      )}

      {status === "error" && (
        <div className="flex items-start gap-2 bg-error-container/30 border border-error/20 rounded-lg p-stack-sm text-body-sm text-error">
          <span className="material-symbols-outlined text-[18px] mt-0.5">error</span>
          {error}
        </div>
      )}

      {status === "done" && questions.length === 0 && (
        <p className="text-body-sm text-on-surface-variant">
          לא נמצאו שאלות דחופות. הפרופיל נראה מספיק ברור לחיפוש ראשוני.
        </p>
      )}

      {questions.length > 0 && (
        <>
          <div className="flex items-center gap-2 text-body-sm text-on-surface-variant mb-stack-md">
            <span className="material-symbols-outlined text-secondary text-[18px]">check_circle</span>
            נענו {answered}/{questions.length} שאלות
          </div>
          <div className="flex flex-col gap-stack-md">
            {questions.map((item) => (
              <div key={item.id} className="border border-outline-variant rounded-xl p-stack-md bg-surface">
                <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between mb-stack-sm">
                  <div>
                    <p className="text-metadata font-bold text-primary">{item.skill}</p>
                    <h3 className="font-display text-h3 text-on-surface mt-0.5">{item.question}</h3>
                    <p className="text-body-sm text-on-surface-variant mt-0.5">{item.reason}</p>
                  </div>
                  {answers[item.id] && (
                    <span className="shrink-0 flex items-center gap-1 border border-secondary/30 bg-secondary-fixed/10 text-secondary px-2 py-1 rounded-full text-metadata font-bold">
                      <span className="material-symbols-outlined text-[14px]">check</span>
                      נשמר זמנית
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {item.options.map((option) => {
                    const active = answers[item.id] === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setAnswers((c) => ({ ...c, [item.id]: option }))}
                        className={[
                          "rounded-lg border px-3 py-2 text-body-sm font-medium transition-colors cursor-pointer",
                          active
                            ? "border-secondary/40 bg-secondary-fixed/15 text-secondary"
                            : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary/30 hover:text-on-surface",
                        ].join(" ")}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

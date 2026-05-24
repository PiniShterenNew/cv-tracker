"use client";

import { useEffect, useState } from "react";
import type { CandidateProfile } from "@/lib/candidate-profile";
import type { ProfileQuestion } from "@/lib/profile-questions";

type Status = "loading" | "done" | "error" | "skipped";

interface Props {
  profile: CandidateProfile;
  fileName: string;
  onContinue: (answers: Record<string, string>) => void;
}

export default function OnboardingQuestions({ profile, fileName, onContinue }: Props) {
  const [status, setStatus] = useState<Status>("loading");
  const [questions, setQuestions] = useState<ProfileQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/profile-questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(data.error ?? "שגיאה");
        setQuestions(Array.isArray(data.questions) ? data.questions : []);
        setStatus("done");
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "שגיאה לא ידועה");
          setStatus("error");
        }
      }
    })();
    return () => { cancelled = true; };
  }, [profile]);

  const answered = Object.keys(answers).length;
  const total = questions.length;

  if (status === "loading") {
    return (
      <div className="onboarding-screen" dir="rtl">
        <div className="onboarding-inner">
          <div className="onboarding-icon-wrap">
            <span
              className="material-symbols-outlined text-[32px] text-secondary"
              style={{ fontVariationSettings: "'FILL' 1", animationDuration: "1s" }}
            >
              progress_activity
            </span>
          </div>
          <p className="font-display text-h2 text-on-surface text-center">מנתח את קורות החיים</p>
          <p className="text-body-md text-on-surface-variant text-center max-w-sm">
            AI מזהה נקודות עמומות ב־
            <span className="font-medium text-on-surface">{fileName}</span>
            {" "}ומנסח שאלות לדיוק הפרופיל
          </p>
          <div className="loading-dots">
            <span /><span /><span />
          </div>
        </div>
      </div>
    );
  }

  if (status === "error" || (status === "done" && questions.length === 0)) {
    return (
      <div className="onboarding-screen" dir="rtl">
        <div className="onboarding-inner">
          {status === "error" ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-error-container flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-[28px] text-error">error</span>
              </div>
              <p className="font-display text-h3 text-on-surface text-center">{error}</p>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-2xl bg-secondary-fixed/20 flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-[28px] text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>
                  check_circle
                </span>
              </div>
              <p className="font-display text-h2 text-on-surface text-center">הפרופיל נראה ברור</p>
              <p className="text-body-md text-on-surface-variant text-center max-w-sm">
                לא נמצאו נקודות עמומות — אפשר להמשיך ישירות לחיפוש
              </p>
            </>
          )}
          <button
            type="button"
            onClick={() => onContinue({})}
            className="onboarding-cta"
          >
            המשך לפרופיל
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="onboarding-screen" dir="rtl">
      {/* progress bar */}
      <div className="onboarding-progress-bar">
        <div
          className="onboarding-progress-fill"
          style={{ width: `${total > 0 ? (answered / total) * 100 : 0}%` }}
        />
      </div>

      <div className="onboarding-scroll">
        <div className="onboarding-header">
          <div className="onboarding-badge">
            <span className="material-symbols-outlined text-[16px] text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>
              auto_awesome
            </span>
            <span className="text-metadata font-semibold text-secondary">שאלות דיוק</span>
          </div>
          <h1 className="font-display text-h1 text-on-surface text-center">
            עזור ל-AI להכיר אותך טוב יותר
          </h1>
          <p className="text-body-md text-on-surface-variant text-center max-w-lg">
            ענה על {total} שאלות קצרות — כל תשובה משפרת את איכות ההתאמה למשרות
          </p>
          <div className="flex items-center gap-2">
            <div className="onboarding-counter">
              <span className="text-secondary font-bold">{answered}</span>
              <span className="text-on-surface-variant">/{total} נענו</span>
            </div>
          </div>
        </div>

        <div className="onboarding-questions">
          {questions.map((item, idx) => (
            <div key={item.id} className="question-card">
              <div className="question-card-header">
                <span className="question-index">{idx + 1}</span>
                <div>
                  <p className="text-label-caps text-secondary mb-0.5">{item.skill}</p>
                  <h3 className="font-display text-h3 text-on-surface">{item.question}</h3>
                  <p className="text-body-sm text-on-surface-variant mt-1">{item.reason}</p>
                </div>
                {answers[item.id] && (
                  <span className="answered-badge">
                    <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                    נענה
                  </span>
                )}
              </div>
              <div className="question-options">
                {item.options.map((option) => {
                  const active = answers[item.id] === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setAnswers((c) => ({ ...c, [item.id]: option }))}
                      className={`option-btn ${active ? "option-btn--active" : ""}`}
                    >
                      {active && (
                        <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                          check_circle
                        </span>
                      )}
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="onboarding-footer">
          <button
            type="button"
            onClick={() => onContinue(answers)}
            className="onboarding-cta"
          >
            {answered === total ? "סיים ועבור לפרופיל" : `המשך (${answered}/${total} נענו)`}
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          </button>
          <button
            type="button"
            onClick={() => onContinue({})}
            className="text-body-sm text-on-surface-variant hover:text-on-surface transition-colors underline underline-offset-2"
          >
            דלג על השאלות
          </button>
        </div>
      </div>
    </div>
  );
}

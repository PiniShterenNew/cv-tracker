"use client";

import { Suspense } from "react";
import CvUpload from "@/features/cv-upload/CvUpload";
import { DashboardProvider, useDashboard } from "@/lib/dashboard-context";
import DashboardLayout from "./DashboardLayout";

function DashboardBody() {
  const { ready, session, saveSession } = useDashboard();
  if (!ready) return null;

  if (!session) {
    return (
      <main
        className="bg-dot-pattern min-h-screen flex flex-col items-center justify-center p-4 md:p-10"
        dir="rtl"
      >
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-8">
          {/* Header */}
          <header className="text-center flex flex-col items-center gap-2 max-w-2xl">
            <h1 className="font-display text-display text-primary">
              העלה את קורות החיים שלך לניתוח AI מתקדם
            </h1>
            <p className="text-body-lg text-on-surface-variant">
              אנחנו ננתח את הכישורים שלך ונמצא עבורך את המשרות המתאימות ביותר
            </p>
          </header>

          {/* Upload Zone */}
          <CvUpload onSuccess={saveSession} />

          {/* 3-Step Cards */}
          <div className="w-full flex flex-col md:flex-row justify-center gap-6 mt-4 relative">
            {[
              { icon: "document_scanner", title: "חילוץ נתונים", desc: "המרת הטקסט לפורמט קריא" },
              { icon: "psychology", title: "ניתוח כישורים", desc: "זיהוי חוזקות וניסיון", ai: true },
              { icon: "handshake", title: "התאמת משרות", desc: "מציאת ההזדמנויות הטובות ביותר" },
            ].map((step) => (
              <div
                key={step.icon}
                className="flex-1 bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col items-center text-center gap-2 relative z-10"
                style={{ boxShadow: "0 4px 12px rgba(6,78,59,0.04)" }}
              >
                {step.ai && (
                  <div className="absolute -top-1 -right-1">
                    <span className="material-symbols-outlined text-secondary-fixed-dim" style={{ fontVariationSettings: "'FILL' 1" }}>
                      auto_awesome
                    </span>
                  </div>
                )}
                <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-secondary mb-1">
                  <span className="material-symbols-outlined">{step.icon}</span>
                </div>
                <h3 className="font-display text-h3 text-primary">{step.title}</h3>
                <p className="text-body-sm text-on-surface-variant">{step.desc}</p>
              </div>
            ))}
            {/* connecting line desktop */}
            <div className="hidden md:block absolute top-1/2 left-0 right-0 h-px bg-outline-variant -z-0 -translate-y-1/2 mx-8" />
          </div>

          {/* Security Badge */}
          <div className="flex items-center gap-2 bg-surface-container-low border border-outline-variant rounded-full py-2 px-6 text-on-surface-variant">
            <span className="material-symbols-outlined text-secondary text-[18px]">lock</span>
            <span className="text-metadata">המידע שלך מאובטח ונשמר מקומית בלבד</span>
          </div>
        </div>
      </main>
    );
  }

  return <DashboardLayout />;
}

export default function DashboardShell() {
  return (
    <Suspense fallback={null}>
      <DashboardProvider>
        <DashboardBody />
      </DashboardProvider>
    </Suspense>
  );
}

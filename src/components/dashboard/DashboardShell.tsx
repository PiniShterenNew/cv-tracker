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
      <main className="min-h-screen px-4 py-10">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
          <header className="flex items-center gap-4 border-b border-white/10 pb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-green-500/20 bg-green-500/10">
              <span className="text-xl">✦</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">CV Tracker</h1>
              <p className="mt-1 text-sm text-slate-400">
                העלאה אחת, פרופיל מועמד, פערים וחיפוש משרות עם Apify ו-AI.
              </p>
            </div>
          </header>

          <section className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div className="flex flex-col gap-4">
              <p className="text-sm font-semibold text-green-400">שלב ראשון</p>
              <h2 className="text-4xl font-bold tracking-tight text-white">
                מתחילים מקורות החיים שלך
              </h2>
              <p className="max-w-xl text-base leading-8 text-slate-400">
                המשתמש מעלה קובץ, המערכת מחלצת ממנו טקסט, שולחת אותו ל-AI, ומחזירה פרופיל מסודר
                שנשמר להמשך העבודה.
              </p>
            </div>
            <CvUpload onSuccess={saveSession} />
          </section>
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

"use client";

import { useEffect } from "react";
import { useDashboard } from "@/lib/dashboard-context";
import Sidebar from "./Sidebar";
import SearchView from "./views/SearchView";
import HistoryView from "./views/HistoryView";
import ProfileView from "./views/ProfileView";

export default function DashboardLayout() {
  const { view, abortActiveSearch, focusLocationInput, setView } = useDashboard();

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const isInputTarget =
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setView("search");
        setTimeout(() => focusLocationInput(), 30);
        return;
      }

      if (event.key === "Escape" && !isInputTarget) {
        abortActiveSearch();
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [abortActiveSearch, focusLocationInput, setView]);

  return (
    <div className="flex min-h-screen bg-background" dir="rtl">
      <Sidebar />
      {/* top header bar */}
      <div className="flex-1 flex flex-col min-h-screen">
        <header className="bg-surface/90 backdrop-blur-xl border-b border-outline-variant h-16 flex items-center px-margin-desktop sticky top-0 z-40">
          <h2 className="font-display text-h2 text-primary">
            {view === "search" && "חיפוש משרות"}
            {view === "history" && "היסטוריית חיפושים"}
            {view === "profile" && "הפרופיל שלי"}
          </h2>
        </header>
        <main className="flex-1 overflow-x-hidden px-margin-desktop py-stack-lg">
          <div className="mx-auto w-full max-w-6xl">
            {view === "search" && <SearchView />}
            {view === "history" && <HistoryView />}
            {view === "profile" && <ProfileView />}
          </div>
        </main>
      </div>
    </div>
  );
}

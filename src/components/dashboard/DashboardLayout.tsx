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
        // Allow the SearchView to mount before focusing.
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
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 overflow-x-hidden px-6 py-8 md:px-10">
        <div className="mx-auto w-full max-w-6xl">
          {view === "search" && <SearchView />}
          {view === "history" && <HistoryView />}
          {view === "profile" && <ProfileView />}
        </div>
      </main>
    </div>
  );
}

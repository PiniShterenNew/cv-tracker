"use client";

import {
  ChevronsLeft,
  ChevronsRight,
  History,
  LogOut,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import { useDashboard } from "@/lib/dashboard-context";
import type { DashboardView } from "@/lib/use-view-param";

type NavItem = {
  view: DashboardView;
  label: string;
  icon: React.ReactNode;
};

const NAV_ITEMS: NavItem[] = [
  { view: "search", label: "חיפוש", icon: <Search className="h-4 w-4" /> },
  { view: "history", label: "היסטוריה", icon: <History className="h-4 w-4" /> },
  { view: "profile", label: "פרופיל", icon: <User className="h-4 w-4" /> },
];

export default function Sidebar() {
  const { view, setView, sidebarCollapsed, toggleSidebar, startOver, history } = useDashboard();

  return (
    <aside
      className={`sticky top-0 flex h-screen shrink-0 flex-col border-l border-white/10 bg-black/30 py-5 backdrop-blur transition-all ${
        sidebarCollapsed ? "w-16 px-2" : "w-56 px-4"
      }`}
    >
      <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "gap-3"}`}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-green-500/20 bg-green-500/10">
          <Sparkles className="h-4 w-4 text-green-400" />
        </div>
        {!sidebarCollapsed && (
          <div>
            <p className="text-sm font-bold text-white">CV Tracker</p>
            <p className="text-[11px] text-slate-500">דאשבורד מועמד</p>
          </div>
        )}
      </div>

      <nav className="mt-8 flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = view === item.view;
          const badge = item.view === "history" && history.length > 0 ? history.length : null;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => setView(item.view)}
              title={sidebarCollapsed ? item.label : undefined}
              className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-green-500/15 text-green-300"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              } ${sidebarCollapsed ? "justify-center" : ""}`}
            >
              <span className={active ? "text-green-300" : ""}>{item.icon}</span>
              {!sidebarCollapsed && <span>{item.label}</span>}
              {badge !== null && (
                <span
                  className={`${
                    sidebarCollapsed ? "absolute -right-0.5 -top-0.5" : "ms-auto"
                  } rounded-full bg-green-500/20 px-1.5 py-0.5 text-[10px] font-bold text-green-300`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-2">
        <button
          type="button"
          onClick={startOver}
          title={sidebarCollapsed ? "העלאה חדשה" : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-500 transition-colors hover:bg-white/5 hover:text-white ${
            sidebarCollapsed ? "justify-center" : ""
          }`}
        >
          <LogOut className="h-4 w-4" />
          {!sidebarCollapsed && <span>העלאה חדשה</span>}
        </button>
        <button
          type="button"
          onClick={toggleSidebar}
          title={sidebarCollapsed ? "הרחב" : "צמצם"}
          className={`flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-400 transition-colors hover:border-white/20 hover:text-white ${
            sidebarCollapsed ? "justify-center" : ""
          }`}
        >
          {sidebarCollapsed ? (
            <ChevronsLeft className="h-4 w-4" />
          ) : (
            <ChevronsRight className="h-4 w-4" />
          )}
          {!sidebarCollapsed && <span>צמצם תפריט</span>}
        </button>
      </div>
    </aside>
  );
}

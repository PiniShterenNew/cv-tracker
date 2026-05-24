"use client";

import { useDashboard } from "@/lib/dashboard-context";
import type { DashboardView } from "@/lib/use-view-param";

type NavItem = {
  view: DashboardView;
  label: string;
  icon: string;
};

const NAV_ITEMS: NavItem[] = [
  { view: "search", label: "חיפוש", icon: "search" },
  { view: "history", label: "היסטוריה", icon: "history" },
  { view: "profile", label: "פרופיל", icon: "person" },
];

export default function Sidebar() {
  const { view, setView, sidebarCollapsed, toggleSidebar, startOver, history } = useDashboard();

  return (
    <aside
      className={[
        "sticky top-0 flex h-screen shrink-0 flex-col bg-surface border-l border-outline-variant py-stack-lg z-50 transition-all",
        sidebarCollapsed ? "w-16 px-2" : "w-64 px-gutter",
      ].join(" ")}
    >
      {/* Brand */}
      <div className={`flex items-center gap-stack-sm mb-stack-lg ${sidebarCollapsed ? "justify-center" : ""}`}>
        <span
          className="material-symbols-outlined text-primary"
          style={{ fontVariationSettings: "'FILL' 1", fontSize: "32px" }}
        >
          memory
        </span>
        {!sidebarCollapsed && (
          <div>
            <h1 className="font-display text-h2 font-bold text-primary">CV Tracker</h1>
            <p className="text-metadata text-on-surface-variant">AI Recruitment</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 flex flex-col gap-unit">
        {NAV_ITEMS.map((item) => {
          const active = view === item.view;
          const badge = item.view === "history" && history.length > 0 ? history.length : null;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => setView(item.view)}
              title={sidebarCollapsed ? item.label : undefined}
              className={[
                "relative flex items-center gap-stack-md py-stack-sm px-stack-md rounded-lg transition-colors text-body-md",
                active
                  ? "text-primary font-bold border-r-4 border-primary bg-surface-container-low"
                  : "text-on-surface-variant hover:bg-surface-container-high",
                sidebarCollapsed ? "justify-center" : "",
              ].join(" ")}
            >
              <span
                className="material-symbols-outlined"
                style={active ? { fontVariationSettings: "'FILL' 1" } : {}}
              >
                {item.icon}
              </span>
              {!sidebarCollapsed && <span>{item.label}</span>}
              {badge !== null && !sidebarCollapsed && (
                <span className="ms-auto rounded-full bg-secondary-fixed/20 text-secondary px-2 py-0.5 text-metadata font-bold">
                  {badge}
                </span>
              )}
              {badge !== null && sidebarCollapsed && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-secondary text-on-secondary text-[10px] font-bold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom actions */}
      <div className="mt-auto flex flex-col gap-2 border-t border-outline-variant pt-stack-sm">
        <button
          type="button"
          onClick={startOver}
          title={sidebarCollapsed ? "העלאה חדשה" : undefined}
          className={[
            "flex items-center gap-stack-md py-stack-sm px-stack-md rounded-lg text-on-surface-variant text-body-sm hover:bg-surface-container-high transition-colors",
            sidebarCollapsed ? "justify-center" : "",
          ].join(" ")}
        >
          <span className="material-symbols-outlined">logout</span>
          {!sidebarCollapsed && <span>העלאה חדשה</span>}
        </button>
        <button
          type="button"
          onClick={toggleSidebar}
          title={sidebarCollapsed ? "הרחב" : "צמצם"}
          className={[
            "flex items-center gap-stack-md py-stack-sm px-stack-md rounded-lg border border-outline-variant text-on-surface-variant text-body-sm hover:bg-surface-container transition-colors",
            sidebarCollapsed ? "justify-center" : "",
          ].join(" ")}
        >
          <span className="material-symbols-outlined">
            {sidebarCollapsed ? "chevron_left" : "chevron_right"}
          </span>
          {!sidebarCollapsed && <span>צמצם תפריט</span>}
        </button>
      </div>
    </aside>
  );
}

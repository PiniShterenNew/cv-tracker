"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export type DashboardView = "search" | "history" | "profile";

const DEFAULT_VIEW: DashboardView = "search";
const VALID_VIEWS: DashboardView[] = ["search", "history", "profile"];

function parseView(value: string | null): DashboardView {
  if (value && (VALID_VIEWS as string[]).includes(value)) return value as DashboardView;
  return DEFAULT_VIEW;
}

export function useViewParam(): [DashboardView, (next: DashboardView) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const paramView = parseView(searchParams.get("view"));
  const [view, setViewState] = useState<DashboardView>(paramView);

  // Sync state when the URL changes (browser back/forward).
  useEffect(() => {
    setViewState(paramView);
  }, [paramView]);

  const setView = useCallback(
    (next: DashboardView) => {
      setViewState(next);
      const params = new URLSearchParams(searchParams.toString());
      if (next === DEFAULT_VIEW) params.delete("view");
      else params.set("view", next);
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  return [view, setView];
}

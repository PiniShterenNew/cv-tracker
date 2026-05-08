"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  defaultSelection,
  reconcileSelection,
  type CandidateProfile,
  type ProfileSelection,
} from "./candidate-profile";
import {
  appendHistory,
  clearHistory as clearHistoryStorage,
  deleteHistoryEntry,
  loadHistory,
  type RerunPayload,
  type SearchHistoryEntry,
} from "./search-history";
import { useViewParam, type DashboardView } from "./use-view-param";

const PROFILE_STORAGE_KEY = "cv-tracker:candidate-profile";
const SELECTION_STORAGE_KEY = "cv-tracker:profile-selection";
const SIDEBAR_STORAGE_KEY = "cv-tracker:sidebar-collapsed";
const LEGACY_KEYS = ["cv-tracker:job-search-cv", "cv-tracker:file-name"];

export type SavedSession = {
  profile: CandidateProfile;
  cvText: string;
  fileName: string;
  createdAt: string;
};

type DashboardContextValue = {
  ready: boolean;
  session: SavedSession | null;
  selection: ProfileSelection | null;
  setSelection: (next: ProfileSelection) => void;
  saveSession: (next: Omit<SavedSession, "createdAt">) => void;
  startOver: () => void;

  history: SearchHistoryEntry[];
  addHistory: (entry: SearchHistoryEntry) => void;
  removeHistory: (id: string) => void;
  clearHistory: () => void;

  view: DashboardView;
  setView: (view: DashboardView) => void;

  requestRerun: (payload: RerunPayload) => void;
  consumeRerun: () => RerunPayload | null;

  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  registerSearchAbort: (abort: (() => void) | null) => void;
  abortActiveSearch: () => void;

  registerLocationFocus: (focus: (() => void) | null) => void;
  focusLocationInput: () => void;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<SavedSession | null>(null);
  const [selection, setSelectionState] = useState<ProfileSelection | null>(null);
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [view, setView] = useViewParam();
  const rerunRef = useRef<RerunPayload | null>(null);
  const abortRef = useRef<(() => void) | null>(null);
  const focusLocationRef = useRef<(() => void) | null>(null);

  // Hydrate from localStorage once on mount.
  useEffect(() => {
    try {
      for (const key of LEGACY_KEYS) window.localStorage.removeItem(key);

      const storedProfile = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (storedProfile) {
        const parsed = JSON.parse(storedProfile) as SavedSession;
        setSession(parsed);

        const storedSelection = window.localStorage.getItem(SELECTION_STORAGE_KEY);
        const parsedSelection = storedSelection
          ? (JSON.parse(storedSelection) as Partial<ProfileSelection>)
          : null;
        setSelectionState(reconcileSelection(parsed.profile, parsedSelection));
      }

      setHistory(loadHistory());

      const storedSidebar = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (storedSidebar === "true") setSidebarCollapsed(true);
    } catch {
      window.localStorage.removeItem(PROFILE_STORAGE_KEY);
      window.localStorage.removeItem(SELECTION_STORAGE_KEY);
    }
    setReady(true);
  }, []);

  // Persist selection changes.
  useEffect(() => {
    if (!ready || !selection) return;
    window.localStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify(selection));
  }, [selection, ready]);

  // Persist sidebar state.
  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed));
  }, [sidebarCollapsed, ready]);

  const setSelection = useCallback((next: ProfileSelection) => {
    setSelectionState(next);
  }, []);

  const saveSession = useCallback((next: Omit<SavedSession, "createdAt">) => {
    const saved: SavedSession = { ...next, createdAt: new Date().toISOString() };
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(saved));
    setSession(saved);
    setSelectionState(defaultSelection(saved.profile));
  }, []);

  const startOver = useCallback(() => {
    window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    window.localStorage.removeItem(SELECTION_STORAGE_KEY);
    setSession(null);
    setSelectionState(null);
  }, []);

  const addHistory = useCallback((entry: SearchHistoryEntry) => {
    setHistory((current) => appendHistory(current, entry));
  }, []);

  const removeHistory = useCallback((id: string) => {
    setHistory((current) => deleteHistoryEntry(current, id));
  }, []);

  const clearHistory = useCallback(() => {
    clearHistoryStorage();
    setHistory([]);
  }, []);

  const requestRerun = useCallback((payload: RerunPayload) => {
    rerunRef.current = payload;
  }, []);

  const consumeRerun = useCallback(() => {
    const payload = rerunRef.current;
    rerunRef.current = null;
    return payload;
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((current) => !current);
  }, []);

  const registerSearchAbort = useCallback((abort: (() => void) | null) => {
    abortRef.current = abort;
  }, []);

  const abortActiveSearch = useCallback(() => {
    abortRef.current?.();
  }, []);

  const registerLocationFocus = useCallback((focus: (() => void) | null) => {
    focusLocationRef.current = focus;
  }, []);

  const focusLocationInput = useCallback(() => {
    focusLocationRef.current?.();
  }, []);

  const value = useMemo<DashboardContextValue>(
    () => ({
      ready,
      session,
      selection,
      setSelection,
      saveSession,
      startOver,
      history,
      addHistory,
      removeHistory,
      clearHistory,
      view,
      setView,
      requestRerun,
      consumeRerun,
      sidebarCollapsed,
      toggleSidebar,
      registerSearchAbort,
      abortActiveSearch,
      registerLocationFocus,
      focusLocationInput,
    }),
    [
      ready,
      session,
      selection,
      setSelection,
      saveSession,
      startOver,
      history,
      addHistory,
      removeHistory,
      clearHistory,
      view,
      setView,
      requestRerun,
      consumeRerun,
      sidebarCollapsed,
      toggleSidebar,
      registerSearchAbort,
      abortActiveSearch,
      registerLocationFocus,
      focusLocationInput,
    ]
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used inside <DashboardProvider>");
  return ctx;
}

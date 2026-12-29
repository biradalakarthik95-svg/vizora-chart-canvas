import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { newChart, newId, type Chart, type Profile } from "@/lib/vizora/data";

const STORAGE_KEY = "vizora:v1";
const HISTORY_LIMIT = 100;

interface Snapshot {
  charts: Chart[];
  activeId: string | null;
}

interface History {
  present: Snapshot;
  past: Snapshot[];
  future: Snapshot[];
}

export type SaveStatus = "saved" | "saving" | "unavailable";
export type ChartPatch = Partial<Omit<Chart, "id" | "updatedAt">>;

interface VizoraValue {
  hydrated: boolean;
  profile: Profile | null;
  saveProfile: (profile: Profile) => void;
  charts: Chart[];
  activeId: string | null;
  activeChart: Chart | null;
  addChart: () => string;
  selectChart: (id: string) => void;
  deleteChart: (id: string) => void;
  duplicateChart: (id: string) => void;
  updateChart: (id: string, patch: ChartPatch, tag?: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  saveStatus: SaveStatus;
}

const VizoraContext = createContext<VizoraValue | null>(null);

const EMPTY: History = { present: { charts: [], activeId: null }, past: [], future: [] };

function readStorage(): { profile: Profile | null; snapshot: Snapshot } | null {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  const data = JSON.parse(raw) as { profile?: Profile | null; charts?: Chart[]; activeId?: string | null };
  const charts = Array.isArray(data.charts) ? data.charts.filter((c) => c && Array.isArray(c.rows)) : [];
  const activeId = charts.some((c) => c.id === data.activeId) ? (data.activeId ?? null) : (charts[0]?.id ?? null);
  return { profile: data.profile ?? null, snapshot: { charts, activeId } };
}

export function VizoraProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [history, setHistory] = useState<History>(EMPTY);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const lastEdit = useRef<{ tag: string; at: number } | null>(null);

  useEffect(() => {
    try {
      const stored = readStorage();
      if (stored) {
        setProfile(stored.profile);
        setHistory({ present: stored.snapshot, past: [], future: [] });
      }
    } catch {
      setSaveStatus("unavailable");
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    setSaveStatus((s) => (s === "unavailable" ? s : "saving"));
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ profile, charts: history.present.charts, activeId: history.present.activeId }),
        );
        setSaveStatus("saved");
      } catch {
        setSaveStatus("unavailable");
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [hydrated, profile, history.present]);

  /** Records an undoable change. Quick edits to the same field are merged into one undo step. */
  const commit = useCallback((change: (s: Snapshot) => Snapshot, tag?: string) => {
    const now = Date.now();
    const last = lastEdit.current;
    const merge = tag !== undefined && last !== null && last.tag === tag && now - last.at < 900;
    lastEdit.current = tag !== undefined ? { tag, at: now } : null;
    setHistory((h) => ({
      present: change(h.present),
      past: merge ? h.past : [...h.past, h.present].slice(-HISTORY_LIMIT),
      future: [],
    }));
  }, []);

  const addChart = useCallback(() => {
    const chart = newChart(profile?.currency ?? "USD");
    commit((s) => {
      const taken = new Set(s.charts.map((c) => c.title));
      let title = "Untitled chart";
      for (let n = 2; taken.has(title); n += 1) title = `Untitled chart ${n}`;
      return { charts: [{ ...chart, title }, ...s.charts], activeId: chart.id };
    });
    return chart.id;
  }, [commit, profile?.currency]);

  const selectChart = useCallback((id: string) => {
    lastEdit.current = null;
    setHistory((h) => ({ ...h, present: { ...h.present, activeId: id } }));
  }, []);

  const deleteChart = useCallback(
    (id: string) => {
      commit((s) => {
        const charts = s.charts.filter((c) => c.id !== id);
        return { charts, activeId: s.activeId === id ? (charts[0]?.id ?? null) : s.activeId };
      });
    },
    [commit],
  );

  const duplicateChart = useCallback(
    (id: string) => {
      const copyId = newId();
      commit((s) => {
        const source = s.charts.find((c) => c.id === id);
        if (!source) return s;
        const copy: Chart = {
          ...source,
          id: copyId,
          title: `${source.title || "Untitled chart"} (copy)`,
          rows: source.rows.map((r) => ({ ...r, id: newId() })),
          updatedAt: Date.now(),
        };
        return { charts: [copy, ...s.charts], activeId: copyId };
      });
    },
    [commit],
  );

  const updateChart = useCallback(
    (id: string, patch: ChartPatch, tag?: string) => {
      commit(
        (s) => ({
          ...s,
          charts: s.charts.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c)),
        }),
        tag,
      );
    },
    [commit],
  );

  const undo = useCallback(() => {
    lastEdit.current = null;
    setHistory((h) => {
      const previous = h.past[h.past.length - 1];
      if (!previous) return h;
      return { present: previous, past: h.past.slice(0, -1), future: [h.present, ...h.future] };
    });
  }, []);

  const redo = useCallback(() => {
    lastEdit.current = null;
    setHistory((h) => {
      const next = h.future[0];
      if (!next) return h;
      return { present: next, past: [...h.past, h.present], future: h.future.slice(1) };
    });
  }, []);

  const value = useMemo<VizoraValue>(() => {
    const { charts, activeId } = history.present;
    return {
      hydrated,
      profile,
      saveProfile: setProfile,
      charts,
      activeId,
      activeChart: charts.find((c) => c.id === activeId) ?? null,
      addChart,
      selectChart,
      deleteChart,
      duplicateChart,
      updateChart,
      undo,
      redo,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      saveStatus,
    };
  }, [hydrated, profile, history, addChart, selectChart, deleteChart, duplicateChart, updateChart, undo, redo, saveStatus]);

  return <VizoraContext.Provider value={value}>{children}</VizoraContext.Provider>;
}

export function useVizora(): VizoraValue {
  const value = useContext(VizoraContext);
  if (!value) throw new Error("useVizora must be used inside VizoraProvider");
  return value;
}

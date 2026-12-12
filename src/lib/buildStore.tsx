import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Build, CategoryId, Storage } from "@/data/types";
import { catalogue } from "@/data";

export const emptyBuild: Build = {
  cpu: null,
  motherboard: null,
  ram: null,
  gpu: null,
  cooler: null,
  storage: [],
  psu: null,
  case: null,
  fans: null,
};

export interface SavedBuild {
  id: string;
  name: string;
  createdAt: string;
  selection: Record<string, string | string[] | null>;
}

type Selection = Record<string, string | string[] | null>;

function serialise(build: Build): Selection {
  return {
    cpu: build.cpu?.id ?? null,
    motherboard: build.motherboard?.id ?? null,
    ram: build.ram?.id ?? null,
    gpu: build.gpu?.id ?? null,
    cooler: build.cooler?.id ?? null,
    storage: build.storage.map((s) => s.id),
    psu: build.psu?.id ?? null,
    case: build.case?.id ?? null,
    fans: build.fans?.id ?? null,
  };
}

function find<T extends { id: string }>(list: readonly T[], id: unknown): T | null {
  if (typeof id !== "string") return null;
  return list.find((item) => item.id === id) ?? null;
}

export function deserialise(selection: Selection): Build {
  return {
    cpu: find(catalogue.cpu, selection["cpu"]),
    motherboard: find(catalogue.motherboard, selection["motherboard"]),
    ram: find(catalogue.ram, selection["ram"]),
    gpu: find(catalogue.gpu, selection["gpu"]),
    cooler: find(catalogue.cooler, selection["cooler"]),
    storage: Array.isArray(selection["storage"])
      ? (selection["storage"].map((id) => find(catalogue.storage, id)).filter(Boolean) as Storage[])
      : [],
    psu: find(catalogue.psu, selection["psu"]),
    case: find(catalogue.case, selection["case"]),
    fans: find(catalogue.fans, selection["fans"]),
  };
}

const BUILD_KEY = "pcforge.build";
const SAVED_KEY = "pcforge.saved";

interface BuildContextValue {
  build: Build;
  select: (category: CategoryId, id: string | null) => void;
  toggleStorage: (id: string) => void;
  reset: () => void;
  loadSelection: (selection: Selection) => void;
  savedBuilds: SavedBuild[];
  saveCurrent: (name: string) => void;
  deleteSaved: (id: string) => void;
}

const BuildContext = createContext<BuildContextValue | null>(null);

export function BuildProvider({ children }: { children: ReactNode }) {
  const [build, setBuild] = useState<Build>(emptyBuild);
  const [savedBuilds, setSavedBuilds] = useState<SavedBuild[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(BUILD_KEY);
      if (raw) setBuild(deserialise(JSON.parse(raw)));
      const saved = localStorage.getItem(SAVED_KEY);
      if (saved) setSavedBuilds(JSON.parse(saved));
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(BUILD_KEY, JSON.stringify(serialise(build)));
  }, [build, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(SAVED_KEY, JSON.stringify(savedBuilds));
  }, [savedBuilds, hydrated]);

  const select = useCallback((category: CategoryId, id: string | null) => {
    setBuild((prev) => {
      if (category === "storage") {
        const drive = find(catalogue.storage, id);
        return { ...prev, storage: drive ? [drive] : [] };
      }
      const list = catalogue[category] as readonly { id: string }[];
      return { ...prev, [category]: find(list, id) } as Build;
    });
  }, []);

  const toggleStorage = useCallback((id: string) => {
    setBuild((prev) => {
      const exists = prev.storage.some((s) => s.id === id);
      if (exists) return { ...prev, storage: prev.storage.filter((s) => s.id !== id) };
      const drive = find(catalogue.storage, id);
      return drive ? { ...prev, storage: [...prev.storage, drive] } : prev;
    });
  }, []);

  const reset = useCallback(() => setBuild(emptyBuild), []);

  const loadSelection = useCallback((selection: Selection) => {
    setBuild(deserialise(selection));
  }, []);

  const saveCurrent = useCallback(
    (name: string) => {
      setSavedBuilds((prev) => [
        {
          id: `build-${Date.now()}`,
          name: name.trim() || "Untitled build",
          createdAt: new Date().toISOString(),
          selection: serialise(build),
        },
        ...prev,
      ]);
    },
    [build],
  );

  const deleteSaved = useCallback((id: string) => {
    setSavedBuilds((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const value = useMemo(
    () => ({
      build,
      select,
      toggleStorage,
      reset,
      loadSelection,
      savedBuilds,
      saveCurrent,
      deleteSaved,
    }),
    [build, select, toggleStorage, reset, loadSelection, savedBuilds, saveCurrent, deleteSaved],
  );

  return <BuildContext.Provider value={value}>{children}</BuildContext.Provider>;
}

export function useBuild() {
  const ctx = useContext(BuildContext);
  if (!ctx) throw new Error("useBuild must be used inside BuildProvider");
  return ctx;
}

export const formatPrice = (value: number) =>
  `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

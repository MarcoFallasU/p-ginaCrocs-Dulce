"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useCatalog } from "./CatalogContext";
import { track } from "@/lib/track";
import type { Product } from "@/lib/types";

const DEFAULT_KEY = "huequitos-lista";

interface ListEntry {
  pid: string;
  size: string;
}

interface ListContextValue {
  items: ListEntry[];
  drawerOpen: boolean;
  bumpKey: number;
  justAdded: string | null;
  inList: (id: string) => boolean;
  chosenSize: (p: Product, fallback?: string) => string;
  selectSize: (id: string, size: string) => void;
  add: (p: Product, fallback?: string) => void;
  remove: (id: string) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const ListContext = createContext<ListContextValue | null>(null);

/**
 * Talla de un producto: la que la clienta marcó, o la del filtro del catálogo si todavía no tocó nada.
 * Una talla guardada como "" significa que la desmarcó a propósito, y entonces no se vuelve a usar la del filtro.
 */
function resolveSize(sel: Record<string, string>, p: Product, fallback: string): string {
  if (p.id in sel) return sel[p.id];
  return fallback && p.sizes.includes(fallback) ? fallback : "";
}

export function ListProvider({ children, storageKey = DEFAULT_KEY }: { children: React.ReactNode; storageKey?: string }) {
  const KEY = storageKey;
  const { byId } = useCatalog();
  const [items, setItems] = useState<ListEntry[]>([]);
  const [sel, setSel] = useState<Record<string, string>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bumpKey, setBumpKey] = useState(0);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(() => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d) {
        setItems(Array.isArray(d.list) ? d.list.filter((l: ListEntry) => byId[l.pid]) : []);
        setSel(d.sel && typeof d.sel === "object" ? d.sel : {});
      }
    } catch {}
  }, [byId, KEY]);

  useEffect(() => {
    // Hidratar desde localStorage solo es posible en el cliente, después del primer render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    setLoaded(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) load();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [load, KEY]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ list: items, sel }));
    } catch {}
  }, [items, sel, loaded, KEY]);

  const value = useMemo<ListContextValue>(
    () => ({
      items,
      drawerOpen,
      bumpKey,
      justAdded,
      inList: (id) => items.some((l) => l.pid === id),
      chosenSize: (p, fallback = "") => resolveSize(sel, p, fallback),
      selectSize: (id, size) => {
        setSel((s) => ({ ...s, [id]: size }));
        setItems((l) => l.map((e) => (e.pid === id ? { pid: id, size } : e)));
      },
      add: (p, fallback = "") => {
        const size = resolveSize(sel, p, fallback);
        setItems((l) => l.filter((e) => e.pid !== p.id).concat([{ pid: p.id, size }]));
        setJustAdded(p.id);
        track({ type: "quiero", productId: p.id, size });
        setBumpKey((k) => k + 1);
      },
      remove: (id) => {
        track({ type: "quitar", productId: id });
        setItems((l) => l.filter((e) => e.pid !== id));
        setJustAdded(null);
      },
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
    }),
    [items, sel, drawerOpen, bumpKey, justAdded],
  );

  return <ListContext.Provider value={value}>{children}</ListContext.Provider>;
}

export function useList() {
  const ctx = useContext(ListContext);
  if (!ctx) throw new Error("useList debe usarse dentro de ListProvider");
  return ctx;
}

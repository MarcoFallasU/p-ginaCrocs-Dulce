"use client";

import { createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { useCatalog } from "./CatalogContext";
import { track } from "@/lib/track";
import type { Product } from "@/lib/types";

const DEFAULT_KEY = "huequitos-lista";

interface ListEntry {
  pid: string;
  size: string;
}

interface Stored {
  list: ListEntry[];
  /** Talla marcada por producto. "" significa que la desmarcó a propósito. */
  sel: Record<string, string>;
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

const EMPTY: Stored = { list: [], sel: {} };

/**
 * Talla de un producto: la que la clienta marcó, o la del filtro del catálogo si todavía no tocó nada.
 * Una talla guardada como "" significa que la desmarcó a propósito, y entonces no se vuelve a usar la del filtro.
 */
function resolveSize(sel: Record<string, string>, p: Product, fallback: string): string {
  if (p.id in sel) return sel[p.id];
  return fallback && p.sizes.includes(fallback) ? fallback : "";
}

/** Almacén de la lista en localStorage (con respaldo en memoria si el navegador no deja escribir). */
function createListStore(key: string) {
  const listeners = new Set<() => void>();
  let cache: { raw: string | null; value: Stored } = { raw: null, value: EMPTY };
  let memory: Stored | null = null;

  const read = (): Stored => {
    if (memory) return memory;
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {}
    if (raw === cache.raw) return cache.value;
    let value = EMPTY;
    try {
      const d = JSON.parse(raw || "null");
      if (d) value = { list: Array.isArray(d.list) ? d.list : [], sel: d.sel && typeof d.sel === "object" ? d.sel : {} };
    } catch {}
    cache = { raw, value };
    return value;
  };

  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) cb();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };

  const commit = (next: Stored) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      memory = null;
    } catch {
      memory = next;
    }
    listeners.forEach((l) => l());
  };

  return { read, subscribe, commit };
}

type ListStore = ReturnType<typeof createListStore>;

interface Shell {
  store: ListStore;
  drawerOpen: boolean;
  bumpKey: number;
  justAdded: string | null;
  setDrawerOpen: (open: boolean) => void;
  setJustAdded: (id: string | null) => void;
  bump: () => void;
}

const ListContext = createContext<Shell | null>(null);

/**
 * Provee el almacén de la lista y el estado del cajón. La lista se lee en cada consumidor con useSyncExternalStore
 * (ver useList): así, aunque una parte de la página se hidrate más tarde (dentro de un Suspense), React usa
 * primero la versión vacía del servidor y el HTML nunca se desajusta.
 */
export function ListProvider({ children, storageKey = DEFAULT_KEY }: { children: React.ReactNode; storageKey?: string }) {
  const store = useMemo(() => createListStore(storageKey), [storageKey]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bumpKey, setBumpKey] = useState(0);
  const [justAdded, setJustAdded] = useState<string | null>(null);

  const shell = useMemo<Shell>(
    () => ({ store, drawerOpen, bumpKey, justAdded, setDrawerOpen, setJustAdded, bump: () => setBumpKey((k) => k + 1) }),
    [store, drawerOpen, bumpKey, justAdded],
  );
  return <ListContext.Provider value={shell}>{children}</ListContext.Provider>;
}

export function useList(): ListContextValue {
  const shell = useContext(ListContext);
  if (!shell) throw new Error("useList debe usarse dentro de ListProvider");
  const { byId } = useCatalog();
  const { store, drawerOpen, bumpKey, justAdded, setDrawerOpen, setJustAdded, bump } = shell;
  const stored = useSyncExternalStore(store.subscribe, store.read, () => EMPTY);

  // Productos que ya no existen o se ocultaron no se muestran
  const items = useMemo(() => stored.list.filter((l) => byId[l.pid]), [stored, byId]);

  return useMemo<ListContextValue>(
    () => ({
      items,
      drawerOpen,
      bumpKey,
      justAdded,
      inList: (id) => items.some((l) => l.pid === id),
      chosenSize: (p, fallback = "") => resolveSize(stored.sel, p, fallback),
      selectSize: (id, size) => {
        const cur = store.read();
        store.commit({ list: cur.list.map((e) => (e.pid === id ? { pid: id, size } : e)), sel: { ...cur.sel, [id]: size } });
      },
      add: (p, fallback = "") => {
        const cur = store.read();
        const size = resolveSize(cur.sel, p, fallback);
        store.commit({ list: cur.list.filter((e) => e.pid !== p.id).concat([{ pid: p.id, size }]), sel: cur.sel });
        setJustAdded(p.id);
        track({ type: "quiero", productId: p.id, size });
        bump();
      },
      remove: (id) => {
        track({ type: "quitar", productId: id });
        const cur = store.read();
        store.commit({ list: cur.list.filter((e) => e.pid !== id), sel: cur.sel });
        setJustAdded(null);
      },
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
    }),
    [items, stored, drawerOpen, bumpKey, justAdded, store, setDrawerOpen, setJustAdded, bump],
  );
}

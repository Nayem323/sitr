"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type BagLine = { id: string; variant: string; shape: string; addons: string[]; qty: number; name: string; price: number; image?: string };

/** Same product with a different choice or different add-ons is a separate line. */
export const lineKey = (l: Pick<BagLine, "id" | "variant" | "shape" | "addons">) => [l.id, l.variant, l.shape, [...l.addons].sort().join("+")].join("|");

type Bag = {
  lines: BagLine[];
  ready: boolean;
  count: number;
  add: (line: BagLine) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const KEY = "sitr-bag";
const BagContext = createContext<Bag | null>(null);

function read(): BagLine[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v)
      ? v.filter((l) => l && typeof l.id === "string" && l.qty > 0).map((l) => ({ ...l, variant: l.variant ?? "", shape: l.shape ?? "", addons: Array.isArray(l.addons) ? l.addons : [] }))
      : [];
  } catch {
    return [];
  }
}

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLines(read());
    setReady(true);
    // Keep tabs in sync.
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) setLines(read()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const save = useCallback((fn: (ls: BagLine[]) => BagLine[]) => {
    setLines((ls) => {
      const next = fn(ls);
      if (next !== ls) {
        try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: bag lives for this tab only */ }
      }
      return next;
    });
  }, []);

  // Stable callbacks: effects that depend on them (ClearBag) must not re-run on every bag change.
  const add = useCallback((line: BagLine) => save((ls) => {
    const k = lineKey(line);
    const i = ls.findIndex((l) => lineKey(l) === k);
    if (i === -1) return [...ls, line];
    return ls.map((l, j) => (j === i ? { ...l, ...line, qty: Math.min(20, l.qty + line.qty) } : l));
  }), [save]);
  const setQty = useCallback((key: string, qty: number) => save((ls) =>
    ls.map((l) => (lineKey(l) === key ? { ...l, qty: Math.max(1, Math.min(20, qty)) } : l))), [save]);
  const remove = useCallback((key: string) => save((ls) => ls.filter((l) => lineKey(l) !== key)), [save]);
  // Same array back when already empty, so React skips the re-render.
  const clear = useCallback(() => save((ls) => (ls.length ? [] : ls)), [save]);

  const value = useMemo<Bag>(() => ({
    lines, ready, count: lines.reduce((s, l) => s + l.qty, 0), add, setQty, remove, clear,
  }), [lines, ready, add, setQty, remove, clear]);

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag() {
  const b = useContext(BagContext);
  if (!b) throw new Error("useBag outside BagProvider");
  return b;
}

export function BagLink() {
  const { count, ready } = useBag();
  return (
    <Link href="/cart" className="relative inline-flex items-center gap-2 rounded-md px-3 py-2 font-semibold text-ink hover:bg-ink/5">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8Z" />
        <path d="M9 10V6a3 3 0 0 1 6 0v4" />
      </svg>
      <span className="hidden sm:inline">Bag</span>
      {ready && count > 0 && (
        <span className="absolute -top-0.5 left-6 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-xs font-bold leading-5 text-white">
          {count}
          <span className="sr-only"> items in bag</span>
        </span>
      )}
    </Link>
  );
}

/** Empties the bag once an order is placed. */
export function ClearBag() {
  const { clear, ready } = useBag();
  const done = useRef(false);
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    clear();
  }, [ready, clear]);
  return null;
}

"use client";
// Idea 41 of N48: what a member keeps with a tap, wherever she is (articles, cards, looks), and the folders she makes for them.
import { useEffect } from "react";
import { type Item, useItems } from "@/lib/my-items";

/** Before 24/12 articles and looks were kept only in the browser, each in its own way: at the first visit they move here. */
const OLD = { article: "hov.journal.saved", look: "hov.looks.v1" } as const;
export type MachineLook = { s: string; own?: boolean; p: string[] };
export const lookRef = (x: MachineLook) => `${x.own ? "own" : x.s}.${x.p.join(".")}`.slice(0, 200);

export function useKept<T extends object = Record<string, never>>(kind: "article" | "card" | "look") {
  const it = useItems<T>(kind), { items, put, drop } = it;
  useEffect(() => {
    if (!items || kind === "card") return;
    let old: unknown = null;
    try { old = JSON.parse(localStorage.getItem(OLD[kind]) ?? "null"); if (old) localStorage.removeItem(OLD[kind]); } catch { /* storage blocked */ }
    if (!Array.isArray(old)) return;
    void (async () => {
      for (const x of old as unknown[]) {
        const l = x as MachineLook, ref = kind === "article" ? (typeof x === "string" ? x.slice(0, 200) : "") : Array.isArray(l?.p) && l.p.length === 3 ? lookRef(l) : "";
        if (ref && !items.some((i) => i.ref === ref)) await put(ref, (kind === "article" ? {} : l) as T);
      }
    })();
  }, [items, kind, put]);
  const has = (ref: string) => !!items?.some((x) => x.ref === ref);
  return { ...it, has, toggle: (ref: string, data: T) => (has(ref) ? drop(ref) : put(ref, data)) };
}
export type Folder = Item<{ name: string }>;
/** Folders and what is in them: a thing is known by its key («piece:…», «article:…», «card:…», «look:…», «reading:…»). */
export function useFolders() {
  const f = useItems<{ name: string }>("folder"), s = useItems<{ f: string[] }>("shelf");
  const of = (key: string) => s.items?.find((x) => x.ref === key)?.data.f ?? [];
  const set = (key: string, list: string[]) => (list.length ? s.put(key, { f: list }) : s.drop(key));
  return { folders: f.items && s.items ? [...f.items].sort((a, b) => a.data.name.localeCompare(b.data.name)) : null, add: f.put, of, set,
    /** The folder goes, what was in it stays among the saved things. */
    remove: async (ref: string) => { for (const x of s.items ?? []) if (x.data.f.includes(ref)) await set(x.ref, x.data.f.filter((y) => y !== ref)); await f.drop(ref); } };
}

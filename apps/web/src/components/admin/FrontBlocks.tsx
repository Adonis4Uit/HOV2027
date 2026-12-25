"use client";
// The lower half of the morning front page: every person chooses which parts she sees and in what order (kept on this device).
import { useLocale } from "next-intl";
import { type ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { btnGhost } from "./ui";

const T = {
  pl: { edit: "Zmień układ strony", done: "Gotowe", up: "Wyżej: {x}", down: "Niżej: {x}", reset: "Wróć do domyślnego" },
  en: { edit: "Change what the page shows", done: "Done", up: "Up: {x}", down: "Down: {x}", reset: "Back to default" },
  it: { edit: "Cambia cosa mostra la pagina", done: "Fatto", up: "Più su: {x}", down: "Più giù: {x}", reset: "Torna al predefinito" },
};
type Pref = { order: string[]; off: string[] };
const KEY = "hov.front", NONE: Pref = { order: [], off: [] };
export function FrontBlocks({ blocks }: { blocks: { k: string; name: string; node: ReactNode; wide?: boolean }[] }) {
  const t = T[useLocale() as keyof typeof T] ?? T.en, [p, setP] = useState<Pref>(NONE), [edit, setEdit] = useState(false);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Pref> | null; if (v) setP({ order: Array.isArray(v.order) ? v.order : [], off: Array.isArray(v.off) ? v.off : [] }); } catch { /* first time */ } }, []);
  const save = (v: Pref) => { setP(v); try { if (v.order.length || v.off.length) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* private window */ } };
  const rank = (k: string) => { const i = p.order.indexOf(k); return i < 0 ? 99 : i; }, list = [...blocks].sort((a, b) => rank(a.k) - rank(b.k)), show = list.filter((b) => !p.off.includes(b.k));
  const move = (i: number, by: number) => { const o = list.map((b) => b.k), x = o[i]!; o.splice(i, 1); o.splice(i + by, 0, x); save({ ...p, order: o }); };
  return (
    <>
      <div className="mt-9 grid gap-x-10 gap-y-9 md:grid-cols-2">{show.map((b) => <section key={b.k} className={cn("min-w-0", b.wide && "md:col-span-2")}>{b.node}</section>)}</div>
      <div className="mt-8">
        {!edit ? <button type="button" onClick={() => setEdit(true)} className="min-h-11 text-[15px] underline underline-offset-4">{t.edit}</button> : (
          <div className="rounded-lg bg-black/[0.03] p-4 dark:bg-white/[0.05]">
            <ul>{list.map((b, i) => (
              <li key={b.k} className="flex items-center gap-2 py-1"><label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={!p.off.includes(b.k)} onChange={(e) => save({ ...p, off: e.target.checked ? p.off.filter((k) => k !== b.k) : [...p.off, b.k] })} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{b.name}</label><button type="button" disabled={!i} aria-label={t.up.replace("{x}", b.name)} onClick={() => move(i, -1)} className={cn(btnGhost, "!h-11 !w-11 !px-0")}>↑</button><button type="button" disabled={i === list.length - 1} aria-label={t.down.replace("{x}", b.name)} onClick={() => move(i, 1)} className={cn(btnGhost, "!h-11 !w-11 !px-0")}>↓</button></li>
            ))}</ul>
            <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => setEdit(false)} className={cn(btnGhost, "h-11")}>{t.done}</button><button type="button" onClick={() => save(NONE)} className={cn(btnGhost, "h-11")}>{t.reset}</button></div>
          </div>
        )}
      </div>
    </>
  );
}

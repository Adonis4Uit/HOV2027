"use client";
// Admin › Today › Changes: who changed what and when, what it was before, and a button to put it back.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Diff } from "@/lib/admin-changes";
import { undoChange, type UndoResult } from "@/lib/actions/admin-log";
import { cn } from "@/lib/cn";
import { btnGhost, inputClass } from "./ui";

export type LogLine = { id: number; when: string; who: string; area: string; what: string; op: "insert" | "update" | "delete"; undone: boolean; list: Diff[]; more: number };
export type LogText = { empty: string; search: string; before: string; after: string; none: string; more: string; undo: string; undoing: string; undone: string; sure: string; yes: string; no: string; again: string; op: Record<LogLine["op"], string>; res: Record<UndoResult, string>; show: string; hide: string };

export function ChangesLog({ lines, t }: { lines: LogLine[]; t: LogText }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [ask, setAsk] = useState<{ id: number; force: boolean } | null>(null);
  const [say, setSay] = useState<{ id: number; r: UndoResult } | null>(null);
  const [busy, go] = useTransition();
  const router = useRouter();
  const s = q.trim().toLowerCase();
  const list = s ? lines.filter((l) => `${l.who} ${l.area} ${l.what} ${l.list.map((d) => d.path).join(" ")}`.toLowerCase().includes(s)) : lines;
  const undo = (id: number, force: boolean) => go(async () => {
    const r = await undoChange(id, force);
    setSay({ id, r }); setAsk(r === "changed" ? { id, force: true } : null);
    if (r === "ok") router.refresh();
  });
  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} className={cn(inputClass, "mb-4 h-11 max-w-md")} />
      {!list.length && <p className="py-8 text-sm text-black/55 dark:text-white/55">{t.empty}</p>}
      <ol className="divide-y divide-black/[0.06] dark:divide-white/10">
        {list.map((l) => {
          const on = open === l.id;
          return (
            <li key={l.id} className="py-3">
              <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : l.id)} className="flex min-h-11 w-full items-center gap-3 text-left">
                <span aria-hidden className={cn("h-2.5 w-2.5 shrink-0 rounded-full", l.undone ? "bg-black/20 dark:bg-white/25" : l.op === "delete" ? "bg-red-500" : l.op === "insert" ? "bg-emerald-500" : "bg-[#C6A15B]")} />
                <span className="min-w-0 flex-1"><span className={cn("block text-[15px] leading-snug break-words", l.undone && "line-through opacity-60")}>{l.area}: {l.what}</span><span className="block text-xs text-black/50 dark:text-white/50">{t.op[l.op]} · {l.who} · {l.when}{l.undone ? ` · ${t.undone}` : ""}</span></span>
                <span className="shrink-0 text-xs underline underline-offset-4">{on ? t.hide : t.show}</span>
              </button>
              {on && (
                <div className="mt-2 rounded-lg bg-black/[0.03] p-4 dark:bg-white/[0.04]">
                  {l.op === "update" && (
                    <dl className="space-y-3 text-[13px]">
                      {l.list.map((d, i) => (
                        <div key={i} className="grid gap-1 md:grid-cols-[180px_1fr_1fr] md:gap-4">
                          <dt className="font-medium break-words">{d.path || "—"}</dt>
                          <dd className="min-w-0 break-words text-red-800 dark:text-red-300"><span className="opacity-60">{t.before}: </span>{d.from || t.none}</dd>
                          <dd className="min-w-0 break-words text-emerald-800 dark:text-emerald-300"><span className="opacity-60">{t.after}: </span>{d.to || t.none}</dd>
                        </div>
                      ))}
                      {l.more > 0 && <p className="text-xs opacity-60">{t.more.replace("{n}", String(l.more))}</p>}
                    </dl>
                  )}
                  {!l.undone && l.op !== "insert" && (ask?.id === l.id ? (
                    <div className="mt-4 flex flex-wrap items-center gap-2"><p className="w-full text-[14px]">{ask.force ? t.res.changed : t.sure}</p><button type="button" disabled={busy} onClick={() => undo(l.id, ask.force)} className={btnGhost}>{busy ? t.undoing : ask.force ? t.again : t.yes}</button><button type="button" onClick={() => { setAsk(null); setSay(null); }} className={btnGhost}>{t.no}</button></div>
                  ) : <button type="button" onClick={() => setAsk({ id: l.id, force: false })} className={cn(btnGhost, "mt-4 h-11")}>{t.undo}</button>)}
                  {l.op === "insert" && <p className="text-[13px] opacity-70">{t.res.insert}</p>}
                  {say?.id === l.id && say.r !== "changed" && <p role="status" className="mt-3 text-[14px]">{t.res[say.r]}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

"use client";
import { useState, useTransition } from "react";
import { setUserFlags } from "@/lib/actions/admin";
import { useToast } from "./Toaster";
import { btnGhost, Card, inputClass } from "./ui";

type Labels = { title: string; paused: string; active: string; pause: string; restore: string; reason: string; newsletter: string; saved: string; help: string };

/** Pause or restore one account, with a private reason, and switch its newsletter. */
export function UserFlags({ id, initial, labels: t, disabled }: { id: string; initial: { blocked: boolean; reason: string; newsletter: boolean }; labels: Labels; disabled?: boolean }) {
  const [v, setV] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const save = (patch: Partial<typeof v>) => {
    const next = { ...v, ...patch };
    start(async () => {
      const r = await setUserFlags([id], { blocked: next.blocked, reason: next.reason, newsletter: next.newsletter });
      if (r.ok) setV(next);
      toast(r.ok ? t.saved : r.error, r.ok ? "ok" : "error");
    });
  };
  return (
    <Card title={t.title}>
      <div className="flex items-center justify-between gap-3">
        <span className={v.blocked ? "rounded-full bg-red-100 px-3 py-1 text-xs text-red-800 dark:bg-red-500/20 dark:text-red-200" : "rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200"}>{v.blocked ? t.paused : t.active}</span>
        <button type="button" disabled={pending || disabled} onClick={() => save({ blocked: !v.blocked })} className={btnGhost}>{v.blocked ? t.restore : t.pause}</button>
      </div>
      <p className="mt-2 text-xs text-black/50 dark:text-white/50">{t.help}</p>
      <label className="mt-3 block">
        <span className="mb-1 block text-[11px] tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{t.reason}</span>
        <input defaultValue={v.reason} onBlur={(e) => e.target.value !== v.reason && save({ reason: e.target.value })} className={inputClass} />
      </label>
      <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 text-sm">
        {t.newsletter}
        <input type="checkbox" checked={v.newsletter} disabled={pending} onChange={(e) => save({ newsletter: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />
      </label>
    </Card>
  );
}

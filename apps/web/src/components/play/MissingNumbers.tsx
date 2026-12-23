"use client";
// New idea 27 (23/12): the numbers that no letter of a name brings, with the colour that fills their place.
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { LETTER, letters } from "@/lib/numerology";

const TINT = ["#C8162C", "#E8894A", "#EAC23C", "#5B7B4A", "#3F8FC2", "#D98CA6", "#6B55A5", "#7A4B2E", "#8C1D2F"];
type N = { gift: string; miss: string; colour: string };

export function MissingNumbers() {
  const t = useTranslations("MissingNumbers"), all = t.raw("n") as N[];
  const [name, setName] = useState(""), [open, setOpen] = useState<number | null>(null);
  const got = [...letters(name)].map((c) => LETTER[c] ?? 0), many = (n: number) => got.filter((x) => x === n).length, miss = got.length ? [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !many(n)) : [], on = open ?? miss[0] ?? null, it = on ? all[on - 1]! : null;
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-16">
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <label className="mt-6 block max-w-sm"><span className="block text-sm text-muted">{t("name")}</span><input value={name} maxLength={60} autoComplete="off" onChange={(e) => { setName(e.target.value); setOpen(null); }} className="h-12 w-full border-b border-ink bg-transparent font-display text-2xl focus:outline-none" /></label>
        {got.length > 0 && <p aria-live="polite" className="mt-4 text-[15px] text-muted">{miss.length ? t("list", { n: miss.join(", ") }) : t("none")}</p>}
      </div>
      <div>
        <div className="mx-auto grid max-w-[330px] grid-cols-3 gap-3">
          {TINT.map((c, i) => { const n = i + 1, k = many(n), gap = got.length > 0 && !k; return (
            <button key={n} type="button" aria-pressed={on === n} onClick={() => setOpen(n)} className={cn("relative grid aspect-square place-items-center rounded-2xl border font-display text-4xl transition", gap ? "border-2 border-dashed" : k ? "border-transparent text-white" : "border-hairline text-muted", on === n && "ring-2 ring-gold ring-offset-2 ring-offset-bg")} style={gap ? { borderColor: c, color: c } : k ? { background: c } : undefined}>{n}{k > 1 && <span className="absolute top-1.5 right-2.5 font-sans text-[13px]">×{k}</span>}</button>); })}
        </div>
        {it && on && <div key={on} className="mx-auto mt-6 max-w-[420px] animate-[hov-fade-in_.4s_both] border-l-4 pl-5" style={{ borderColor: TINT[on - 1] }}><p className="font-display text-xl leading-tight">{it.gift}</p><p className="mt-2 text-[16px] leading-relaxed">{got.length && many(on) ? t("have", { n: on }) : it.miss}</p><p className="mt-2 text-[15px] text-muted">{t("wear")} {it.colour}</p></div>}
      </div>
    </div>
  );
}

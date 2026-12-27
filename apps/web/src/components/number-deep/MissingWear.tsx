"use client";
// G37 (switch «missingWear»): the number no letter of a name brings, put on: colour, shape, fabric, a detail, and the moment to wear it.
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { Icon } from "@/components/icons/Icon";
import { useUiMedia } from "@/components/ui/SiteUi";
import { Garment } from "@/components/venus/Garment";
import { Link } from "@/i18n/navigation";
import type { ClosetKind } from "@/lib/closet";
import { pieceName } from "@/lib/closet-names";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";
import { LETTER, letters } from "@/lib/numerology";
import { track } from "@/lib/track";

const TINT = ["#C8162C", "#E8894A", "#EAC23C", "#5B7B4A", "#3F8FC2", "#D98CA6", "#6B55A5", "#7A4B2E", "#8C1D2F"], N9 = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
/** Three garments for each number, all in its colour. */
const SET: [string, ClosetKind][][] = [[["blazer", "outer"], ["ankleboots", "shoes"], ["belt", "accessory"]], [["cardigan", "top"], ["slipdress", "dress"], ["silkscarf", "accessory"]], [["blouse", "top"], ["midiskirt", "bottom"], ["hat", "accessory"]], [["shirt", "top"], ["trousers", "bottom"], ["loafers", "shoes"]], [["trench", "outer"], ["scarf", "accessory"], ["sneakers", "shoes"]], [["daydress", "dress"], ["handbag", "bag"], ["flats", "shoes"]], [["turtleneck", "top"], ["maxiskirt", "bottom"], ["gloves", "accessory"]], [["coat", "outer"], ["heels", "shoes"], ["handbag", "bag"]], [["cape", "outer"], ["evening", "dress"], ["clutch", "bag"]]];
const src = (x: unknown) => (typeof x === "string" ? x : (x as { src?: string } | null)?.src) ?? "";
export function MissingWear({ app }: { app?: boolean }) {
  const t = useTranslations("MissingWear"), tm = useTranslations("MissingNumbers"), lc = useLocale(), tc = useTranslations("Closet"), { profile } = useAuth(), line = lineOf(app), pic = src(useUiMedia("open.missing")), all = tm.raw("n") as { gift: string; miss: string; colour: string }[];
  const [own, setOwn] = useState<string | null>(null), [name, setName] = useState(""), [pick, setPick] = useState<number | null>(null), typed = own ?? ((profile?.full_name as string | null) ?? "").trim();
  const got = [...letters(name)].map((c) => LETTER[c] ?? 0), many = (n: number) => got.filter((x) => x === n).length, miss = got.length ? N9.filter((n) => !many(n)) : [], rare = got.length ? [...N9].sort((a, b) => many(a) - many(b))[0]! : 1, n = (pick ?? miss[0] ?? rare) as 1, it = all[n - 1]!, ink = TINT[n - 1]!, cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1), kind = (k: string) => cap(pieceName(lc, k, tc(`types.${k}` as "types.shirt").split(",")[0]!.trim()));
  return (
    <div className="space-y-14 md:space-y-20">
      <section className="overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#43203a_0%,#160d14_60%)] text-[#F3E9DD] lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="p-6 sm:p-10 lg:p-14"><h1 className="font-display text-[clamp(2.6rem,7.6vw,4.7rem)] leading-[0.96] text-balance">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
          <form className="mt-8" onSubmit={(e) => { e.preventDefault(); setName(typed.trim()); setPick(null); track("nmiss.go"); }}><label className="block"><span className="text-[16px] text-white/75">{t("name")}</span><input value={typed} maxLength={60} autoComplete="name" onChange={(e) => setOwn(e.target.value)} className="mt-2 block h-13 w-full max-w-md rounded-full border border-white/30 bg-black/25 px-5 text-[17.5px] outline-none focus:border-[#C9A46A]" /></label><button type="submit" disabled={letters(typed).length < 2} className={cn(GOLD_BTN, "mt-4 disabled:opacity-50")}>{t("go")}</button></form>
          {got.length > 0 && <p role="status" className="mt-6 font-display text-[1.5rem] leading-snug text-[#E8CB8F]">{miss.length ? t("miss", { n: miss.join(", "), k: miss.length }) : t("none", { n: rare })}</p>}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic && <div aria-hidden className="aspect-[5/4] lg:aspect-auto"><img {...lightImg(pic, 1080)} alt="" className="h-full max-h-[640px] w-full object-cover" /></div>}
      </section>
      <div>
        <div role="group" aria-label={t("pick")} className="grid grid-cols-3 gap-2.5 sm:grid-cols-9">{N9.map((k) => { const gap = got.length > 0 && !many(k); return <button key={k} type="button" aria-pressed={k === n} onClick={() => { setPick(k); track("nmiss.pick"); }} className={cn("relative h-16 rounded-2xl font-display text-[2rem] leading-none transition-shadow sm:h-20", gap ? "border-2 border-dashed" : "text-white", k === n && "ring-2 ring-gold ring-offset-4 ring-offset-transparent")} style={gap ? { borderColor: TINT[k - 1] } : { background: TINT[k - 1] }}>{k}{got.length > 0 && many(k) > 1 && <span aria-hidden className="absolute top-1.5 right-2.5 font-sans text-[14px] opacity-90">×{many(k)}</span>}</button>; })}</div>
        {got.length > 0 && <p className="mt-3 text-[15.5px] opacity-70">{t("key")}</p>}
      </div>
      <section key={n} aria-live="polite" className="hov-two-in grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <div className="rounded-[24px] bg-[#F4ECDF] px-5 pt-8 pb-7 text-[#2A1A20] sm:px-8"><span aria-hidden className="block h-1 rounded-full bg-[linear-gradient(90deg,#a87d3c,#ecd49b,#a87d3c)]" /><ul className="grid grid-cols-3 gap-3">{SET[n - 1]!.map(([k, kd]) => <li key={k} className="min-w-0 text-center"><span aria-hidden className="mx-auto block h-5 w-px bg-[#a87d3c]" /><Garment p={{ id: k, kind: kd, type: k, fabric: null, ink: { hex: ink } }} className="mx-auto aspect-square w-full max-w-36" /><span className="mt-2.5 block text-[15px] leading-tight">{kind(k)}</span></li>)}</ul></div>
        <div className="min-w-0"><p className="text-[16.5px] text-gold">{t(got.length ? (many(n) ? "have" : "lack") : "num", { n })}</p><h2 className="mt-1 font-display text-[clamp(2.1rem,5.6vw,3.4rem)] leading-[1.02]">{it.gift}</h2><p className="mt-4 text-[17.5px] leading-relaxed">{got.length && many(n) ? tm("have", { n }) : it.miss}</p>
          <dl className="mt-7">{(["colour", "shape", "cloth", "detail", "when"] as const).map((k) => <div key={k} className={cn("grid gap-x-7 gap-y-0.5 border-t py-4 sm:grid-cols-[8.5rem_minmax(0,1fr)]", line)}><dt className="text-[16.5px] text-gold">{t(`q.${k}`)}</dt><dd className="flex items-center gap-3 text-[17.5px] leading-relaxed">{k === "colour" ? <><span aria-hidden className="h-6 w-6 shrink-0 rounded-full" style={{ background: ink }} />{cap(it.colour)}</> : t(`n.${n}.${k}`)}</dd></div>)}</dl></div>
      </section>
      <section className={cn("border-t pt-10", line)}><h2 className={H2}>{t("howT")}</h2><ol className="mt-7 grid gap-x-14 gap-y-8 md:grid-cols-3">{(["1", "2", "3"] as const).map((k) => <li key={k}><span className="font-display text-[2.4rem] leading-none text-gold">{k}</span><p className="mt-3 text-[17.5px] leading-relaxed">{t(`how.${k}`)}</p></li>)}</ol>
        <Link href={app ? "/hovapp/numbers-couture" : "/numerology/couture"} className="mt-8 inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("more")}<Icon name="arrow" className="h-4 w-4" /></Link></section>
    </div>
  );
}

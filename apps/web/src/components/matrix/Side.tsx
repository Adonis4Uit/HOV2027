"use client";
import { useLocale, useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { cn } from "@/lib/cn";
import { saysOf, type ArcTexts, type PointName, type Side } from "@/lib/matrix-side";
import { pickLang, type Lang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { FashionNames, useOracle } from "./OracleProvider";

/** N92: life or clothes. One choice for the whole page: the point touched, the chapters, the year, love, the couple and the long reading follow it. */
type Box = { side: Side; set: (s: Side) => void; /** The fashion side can be chosen here. */ wear: boolean };
const Ctx = createContext<Box>({ side: "classic", set: () => {}, wear: false });
export const useSide = () => useContext(Ctx);
export function SideProvider({ initial = "classic", wear = true, children }: { initial?: Side; wear?: boolean; children: ReactNode }) {
  const [side, setSide] = useState<Side>(initial);
  const v = useMemo<Box>(() => ({ side: wear || initial === "couture" ? side : "classic", wear, set: (s) => { setSide(s); track(`side.${s}`); } }), [side, wear, initial]);
  return <Ctx.Provider value={v}><FashionNames on={v.side === "couture"}>{children}</FashionNames></Ctx.Provider>;
}

const kept = new Map<Lang, Promise<ArcTexts>>();
const load = (l: Lang) => {
  let p = kept.get(l);
  if (!p) { p = fetch(`/api/arcana?lang=${l}`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<ArcTexts>; }); kept.set(l, p); p.catch(() => kept.delete(l)); }
  return p;
};
/** For who needs them outside a component (the book in PDF). */
export const arcTexts = load;
/** What the arcana say on the points, asked once for each language and kept while the page is open. */
export function useArcTexts(): ArcTexts | null {
  const lang = pickLang(useLocale()), [x, setX] = useState<ArcTexts | null>(null);
  useEffect(() => { let on = true; load(lang).then((v) => on && setX(v), () => window.setTimeout(() => { if (on) load(lang).then((v) => on && setX(v), () => {}); }, 2500)); return () => { on = false; }; }, [lang]);
  return x;
}

/** The two buttons under the date: both work out everything, each opens its own side. */
export function SideButtons({ about, app, className }: { about: "matrix" | "number"; app?: boolean; className?: string }) {
  const t = useTranslations("Side"), { wear } = useSide(), btn = "inline-flex min-h-14 w-full items-center justify-center rounded-full px-6 py-3 text-center text-[16.5px] leading-tight text-balance transition-colors";
  return (
    <div className={cn("grid gap-3", wear && "sm:grid-cols-2", className)}>
      <button type="submit" value="classic" className={cn(btn, app ? "bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] font-medium text-[#1A0410]" : "bg-ink text-bg hover:bg-plum")}>{t(`${about}.classicBtn`)}</button>
      {wear && <button type="submit" value="couture" className={cn(btn, "border", app ? "border-white/35 hover:border-[color:var(--app-gold)]" : "border-ink hover:border-gold hover:bg-gold/10")}>{t(`${about}.coutureBtn`)}</button>}
    </div>
  );
}
/** Which button sent the form. */
export const sideOf = (e: { nativeEvent: Event }): Side => ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "couture" ? "couture" : "classic";

/** «For life | For fashion», over the result. */
export function SideSwitch({ app, note = true, className }: { app?: boolean; note?: boolean; className?: string }) {
  const t = useTranslations("Side"), { side, set, wear } = useSide(), { user } = useAuth();
  if (!wear) return null;
  return (
    <div className={cn("text-center", className)} data-print-hide>
      <div role="group" aria-label={t("which")} className={cn("mx-auto grid w-full max-w-sm grid-cols-2 rounded-full border p-1", app ? "border-white/20 bg-black/20" : "border-ink/20")}>
        {(["classic", "couture"] as const).map((s) => <button key={s} type="button" aria-pressed={side === s} onClick={() => set(s)} className={cn("min-h-12 rounded-full px-4 text-[16.5px] leading-tight transition-colors", side === s ? (app ? "bg-[color:var(--app-gold)] text-[#1A0410]" : "bg-ink text-bg") : "opacity-75 hover:opacity-100")}>{t(s)}</button>)}
      </div>
      {note && <p className={cn("mx-auto mt-3 max-w-md text-[15px] leading-snug text-balance", app ? "opacity-70" : "text-muted")}>{t(user ? "bothKept" : "both")}</p>}
    </div>
  );
}

/** Name of an arcanum on this side: the tarot one for life, the one of our figure for clothes. */
export function useArcName() {
  const { arcanum } = useOracle(), { side } = useSide(), lang = pickLang(useLocale());
  return (n: number) => arcanum(n)[side === "couture" ? "title" : "name"][lang];
}

/** What arcanum `n` says on a point, on the side in use. `short`: the main sentence only. */
export function PointText({ n, k, app, short, className }: { n: number; k: PointName; app?: boolean; short?: boolean; className?: string }) {
  const t = useTranslations("Side"), tm = useTranslations("Side.part"), { arcanum } = useOracle(), { side } = useSide(), lang = pickLang(useLocale()), book = useArcTexts(), a = arcanum(n), [main, more] = saysOf(side, k);
  const say = (f: string) => (f === "style" ? a.style[lang] : f === "shade" ? a.shadow[lang] : (book?.[n]?.[f] ?? "")), first = say(main), soft = app ? "opacity-75" : "text-muted";
  if (short) return <p className={cn("text-[15.5px] leading-relaxed", soft, className)}>{first || t("wait")}</p>;
  return (
    <div className={className} data-side={side}>
      {first ? <p className="font-display text-[clamp(1.35rem,3.6vw,1.6rem)] leading-snug">{first}</p> : <p role="status" className={cn("animate-pulse text-[16px]", soft)}>{t("wait")}</p>}
      {more.some(say) && <dl className={cn("mt-5 space-y-3 border-l pl-4", app ? "border-white/20" : "border-gold/50")}>{more.filter(say).map((f) => <div key={f}><dt className={cn("text-[14.5px]", app ? "text-[color:var(--app-gold)]" : "text-gold")}>{tm(f as "plus")}</dt><dd className="mt-0.5 text-[16px] leading-relaxed">{say(f)}</dd></div>)}</dl>}
      <p className={cn("mt-5 text-[15px] leading-relaxed", soft)}>{a.keywords[lang].join(" · ")}</p>
      {side === "couture" && <p aria-hidden className="mt-4 flex flex-wrap gap-2">{a.palette.map((c) => <span key={c} className="h-8 w-8 rounded-full ring-1 ring-current/20" style={{ background: c }} />)}</p>}
    </div>
  );
}

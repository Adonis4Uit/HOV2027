"use client";
// D29 (switch «homeNumber»): the number of a home, from the building and the flat. How it feels, how to furnish it, how it gets on with
// your number, and the small number behind the door that changes it. Everything is worked out here: the address never leaves the phone.
import { useTranslations } from "next-intl";
import { useId, useMemo, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { Icon, type IconName } from "@/components/icons/Icon";
import { GOLD_BTN, H2, INPUT, lineOf, Opening } from "@/components/mine/kit";
import { ShareButton } from "@/components/ui/ShareButton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { reduce } from "@/lib/numerology";
import { track } from "@/lib/track";

/** Digits as they are, letters by their place in the alphabet reduced to one digit (A 1 … I 9, J 1). «14/16» counts all of it. */
const parts = (s: string) => [...s.normalize("NFD").toUpperCase()].flatMap((c) => (/\d/.test(c) ? [Number(c)] : /[A-Z]/.test(c) ? [((c.charCodeAt(0) - 65) % 9) + 1] : []));
type Num = { n: number; big: number | null; how: string };
function read(s: string): Num | null {
  const p = parts(s), sum = p.reduce((a, b) => a + b, 0);
  if (!sum) return null;
  const big = reduce(sum), n = reduce(sum, false), first = p.length > 1 ? `${p.join(" + ")} = ${sum}` : String(sum);
  let v = sum, how = first;
  while (v > 9) { v = [...String(v)].reduce((a, d) => a + Number(d), 0); how += ` = ${v}`; }
  return { n, big: big > 9 ? big : null, how };
}
const CREW = [[1, 5, 7], [2, 4, 8], [3, 6, 9]];
const link = (a: number, b: number) => (a === b ? "Same" : CREW.some((c) => c.includes(a) && c.includes(b)) ? "Crew" : "Far");
const TINTS: Record<number, string[]> = {
  1: ["#B3262B", "#C98A2B", "#F7F3EA", "#2A2624"], 2: ["#CFCDCB", "#F0BFA2", "#BFD0DE", "#EFE8DF"], 3: ["#F0C23C", "#EF7C62", "#2FA7A3", "#F5E9D6"], 4: ["#1F2A44", "#1F4A38", "#6B4A33", "#8C8A84"], 5: ["#DE7A2C", "#8A8358", "#86B7DC", "#EFE3CC"],
  6: ["#D98CA0", "#F2EBDD", "#9DAF93", "#B36B45"], 7: ["#5B3F78", "#1D2540", "#7C7B80", "#55613F"], 8: ["#17151A", "#6B1F33", "#C3A05A", "#46301F"], 9: ["#9E1B32", "#5C2A4D", "#A98842", "#D9764A"],
};
const ROWS: [string, "m" | "g" | "h" | "r" | "d" | "c", IconName][] = [["mood", "m", "air"], ["good", "g", "heart"], ["hard", "h", "shield"], ["room", "r", "atelier"], ["door", "d", "arrow"], ["closet", "c", "shop"]];

export function HomeNumber({ app }: { app?: boolean }) {
  const t = useTranslations("HomeNumber"), id = useId(), birth = useBirth(), box = useRef<HTMLDivElement>(null), line = lineOf(app);
  const [b, setB] = useState(""), [f, setF] = useState(""), [shown, setShown] = useState<{ b: Num | null; f: Num | null } | null>(null), [bad, setBad] = useState(false), [side, setSide] = useState<"b" | "f">("f"), [want, setWant] = useState(6);
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const nb = read(b), nf = read(f);
    if (!nb && !nf) return setBad(true);
    setBad(false); setShown({ b: nb, f: nf }); setSide(nf ? "f" : "b"); track("home.number");
    window.setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  const me = useMemo(() => (birth.date ? reduce([...birth.date.replace(/\D/g, "")].reduce((a, d) => a + Number(d), 0), false) : 0), [birth.date]);
  const on = shown?.[side] ?? shown?.f ?? shown?.b ?? null, both = !!shown?.b && !!shown?.f, which = both ? t(side === "b" ? "whichB" : "whichF") : t("whichOne");
  // The digit to write behind the door so that the home becomes the number she wants.
  const add = on ? ((want - on.n + 9) % 9) : 0;
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening pic="home" title={t("title")} lead={t("lead")} glow="#4a3320">
        <form onSubmit={go} className="mt-9 max-w-2xl" noValidate>
          <div className="grid grid-cols-2 gap-4 sm:gap-5">
            <div><label htmlFor={`${id}b`} className="text-[15px] text-white/80">{t("b")}</label><input id={`${id}b`} value={b} onChange={(e) => setB(e.target.value.slice(0, 12))} placeholder={t("bPh")} autoComplete="off" inputMode="text" aria-invalid={bad} className={INPUT} /></div>
            <div><label htmlFor={`${id}f`} className="text-[15px] text-white/80">{t("f")}</label><input id={`${id}f`} value={f} onChange={(e) => setF(e.target.value.slice(0, 12))} placeholder={t("fPh")} autoComplete="off" inputMode="text" className={INPUT} /></div>
          </div>
          {bad && <p role="alert" className="mt-3 text-[16px] text-[#F0A79A]">{t("bad")}</p>}
          <button type="submit" className={cn(GOLD_BTN, "mt-7")}>{t("go")}<Icon name="arrow" className="h-4 w-4" /></button>
        </form>
      </Opening>

      {on && shown && <div ref={box} className="scroll-mt-28 space-y-16 md:space-y-20" aria-live="polite">
        <section>
          {both && <div role="group" aria-label={t("tab")} className="mb-10 inline-flex max-w-full rounded-full border border-current/20 p-1">{(["f", "b"] as const).map((k) => <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className={cn("min-h-12 rounded-full px-6 text-[16px] transition-colors", side === k ? "bg-[#C9A46A] text-[#1A0A14]" : "opacity-80 hover:opacity-100")}>{t(k === "b" ? "whichB" : "whichF")}</button>)}</div>}
          <div className="grid gap-x-14 gap-y-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
            <div>
              <p className="font-display text-[clamp(8rem,34vw,15rem)] leading-[0.78] text-gold tabular-nums">{on.n}</p>
              <p className="mt-7 text-[15.5px] leading-relaxed opacity-75">{t("how", { sum: on.how })}</p>
              <p className="mt-7 text-[15.5px] opacity-75">{t("colours")}</p>
              <div className="mt-3 flex gap-3" aria-hidden>{TINTS[on.n]!.map((c) => <span key={c} className="h-14 w-14 rounded-full ring-1 ring-current/15" style={{ background: c }} />)}</div>
            </div>
            <div className="min-w-0">
              <p className="text-[16px] opacity-75">{which}</p>
              <h2 className={cn(H2, "mt-1")}>{t(`n.${on.n}.n` as "n.1.n")}</h2>
              {on.big && <p className="mt-4 text-[17px] leading-relaxed opacity-85">{t("master", { n: on.big })}</p>}
              <dl className={cn("mt-7 border-b", line)}>{ROWS.map(([label, k, icon]) => <div key={k} className={cn("grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-4 border-t py-5", line)}><Icon name={icon} className="mt-1 h-5 w-5 text-gold" /><div><dt className="font-display text-[1.4rem] leading-tight">{t(label as "mood")}</dt><dd className="mt-1.5 text-[17px] leading-relaxed opacity-90">{t(`n.${on.n}.${k}` as "n.1.m")}</dd></div></div>)}</dl>
            </div>
          </div>
        </section>

        <div className="grid gap-14 md:grid-cols-2 md:gap-16">
          {both && <section><h2 className={H2}>{t("two")}</h2><p className="mt-4 text-[17.5px] leading-relaxed opacity-90">{t(`two${link(shown.b!.n, shown.f!.n)}` as "twoSame")}</p></section>}
          <section data-sign-wait={birth.ready ? undefined : ""}>
            <h2 className={H2}>{t("you")}</h2>
            {me ? <><p className="mt-4 text-[17.5px] leading-relaxed opacity-90">{t("youN", { n: me })} {t(`you${link(me, (shown.f ?? shown.b)!.n)}` as "youSame")}</p></>
              : <><p className="mt-4 text-[17.5px] leading-relaxed opacity-90">{t("youAsk")}</p><Link href={app ? "/hovapp/me" : "/calculator"} className="mt-4 inline-flex min-h-12 items-center gap-2.5 text-[17px] text-gold underline underline-offset-[6px]">{t("youGo")}<Icon name="arrow" className="h-4 w-4" /></Link></>}
          </section>
        </div>

        <section>
          <h2 className={H2}>{t("fix")}</h2>
          <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-90">{t("fixX")}</p>
          <p id={`${id}w`} className="mt-7 text-[16px] opacity-80">{t("fixT")}</p>
          <div role="group" aria-labelledby={`${id}w`} className="mt-3 grid max-w-xl grid-cols-5 gap-2 sm:grid-cols-9">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} type="button" aria-pressed={want === n} onClick={() => setWant(n)} className={cn("h-14 rounded-2xl border font-display text-[1.5rem] tabular-nums transition-colors", want === n ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-current/20 hover:border-current")}>{n}</button>)}</div>
          <p className="mt-6 max-w-2xl font-display text-[1.5rem] leading-snug">{add ? t("fixR", { n: add, a: on.n, z: want }) : t("fixNo")}</p>
          <p className="mt-2 text-[17px] opacity-85">{t(`n.${want}.n` as "n.1.n")}</p>
        </section>

        <div className={cn("flex flex-wrap items-center justify-between gap-x-8 gap-y-5 border-t pt-7", line)}>
          <p className="max-w-2xl text-[15.5px] leading-relaxed opacity-75">{t("note")}</p>
          <ShareButton title={t("title")} text={`${on.n}: ${t(`n.${on.n}.n` as "n.1.n")}`} tone={app ? "dark" : "light"} />
        </div>
      </div>}
    </div>
  );
}

"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { PALETTES } from "@/lib/style";

const EL = ["fire", "earth", "air", "water"] as const;
const MO = ["cardinal", "fixed", "mutable"] as const;
const SIGN_OF: Record<(typeof EL)[number], Record<(typeof MO)[number], Sign>> = {
  fire: { cardinal: "aries", fixed: "leo", mutable: "sagittarius" },
  earth: { cardinal: "capricorn", fixed: "taurus", mutable: "virgo" },
  air: { cardinal: "libra", fixed: "aquarius", mutable: "gemini" },
  water: { cardinal: "cancer", fixed: "scorpio", mutable: "pisces" },
};

/** «Which Venus are you?»: four questions for the element, four for the way you love, one Venus sign to share. */
export function VenusQuiz({ cover, emblems }: { cover?: string; emblems: Record<string, string> }) {
  const t = useTranslations("VenusQuiz");
  const tin = useTranslations("SignsIn");
  const ts = useTranslations("Style");
  const qe = t.raw("element") as { q: string; a: [string, string, string, string] }[];
  const qm = t.raw("modality") as { q: string; a: [string, string, string] }[];
  const all = [...qe.map((q) => ({ ...q, kind: "e" as const })), ...qm.map((q) => ({ ...q, kind: "m" as const }))];
  const [step, setStep] = useState(-1);
  const [e, setE] = useState<number[]>([0, 0, 0, 0]);
  const [m, setM] = useState<number[]>([0, 0, 0]);
  const [picked, setPicked] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const done = step >= all.length;
  const el = EL[e.indexOf(Math.max(...e))]!, mo = MO[m.indexOf(Math.max(...m))]!;
  const sign = SIGN_OF[el][mo];
  const answer = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const q = all[step]!;
    setTimeout(() => {
      if (q.kind === "e") setE((x) => x.map((v, k) => (k === i ? v + 1 : v)));
      else setM((x) => x.map((v, k) => (k === i ? v + 1 : v)));
      setPicked(null);
      setStep((s) => s + 1);
    }, 380);
  };
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    const text = t("shareText", { sign: tin(sign) });
    try {
      if (navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); }
    } catch { /* cancelled */ }
  };
  const emblem = emblems[sign];
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0C0B0D] text-[#EDE6DA] md:min-h-[560px]">
      {cover && <Image src={cover} alt="" fill sizes="100vw" className={cn("object-cover transition-opacity duration-700", step < 0 ? "opacity-50" : "opacity-12")} />}
      <span aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(122,46,82,.45),transparent_65%)]" />
      <div className="relative mx-auto flex max-w-2xl flex-col items-center px-6 py-12 text-center md:py-16">
        {step < 0 && (
          <div className="animate-[hov-fade-in_.5s_both]">
            <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
            <h2 className="mt-3 font-display text-[clamp(2.4rem,6vw,4rem)] leading-[1]">{t("title")}</h2>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#EDE6DA]/75">{t("lead", { n: all.length })}</p>
            <button type="button" onClick={() => setStep(0)} className="mt-8 inline-flex min-h-12 items-center justify-center bg-[#EDE6DA] px-8 text-[11px] tracking-[0.24em] text-[#0C0B0D] uppercase transition-colors hover:bg-[#C9A46A]">{t("start")}</button>
          </div>
        )}
        {step >= 0 && !done && (
          <div key={step} className="w-full animate-[hov-fade-in_.4s_both]">
            <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("step", { n: step + 1, total: all.length })}</p>
            <div className="mx-auto mt-3 h-1 w-40 overflow-hidden rounded-full bg-white/10"><span className="block h-full bg-[#C9A46A] transition-all duration-500" style={{ width: `${(step / all.length) * 100}%` }} /></div>
            <h3 className="mt-6 font-display text-[clamp(1.6rem,4vw,2.4rem)] leading-tight text-balance">{all[step]!.q}</h3>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {all[step]!.a.map((a, i) => (
                <button key={i} type="button" onClick={() => answer(i)} className={cn("min-h-14 rounded-2xl border px-5 py-3 text-left text-sm leading-snug transition-all", picked === i ? "border-[#C9A46A] bg-[#C9A46A]/15" : "border-white/15 hover:border-white/40")}>{a}</button>
              ))}
            </div>
          </div>
        )}
        {done && (
          <div className="w-full animate-[hov-fade-in_.6s_both]">
            <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("result")}</p>
            <div className="relative mx-auto mt-5 h-36 w-36 overflow-hidden rounded-full border border-[#C9A46A]/60">
              {emblem ? <Image src={emblem} alt="" fill sizes="144px" className="object-cover" /> : <span className="flex h-full items-center justify-center"><Icon name={ZODIAC_ICONS[sign]} className="h-14 w-14 text-[#C9A46A]" /></span>}
            </div>
            <h3 className="mt-5 font-display text-[clamp(2.2rem,6vw,3.6rem)] leading-[1]">{t("you", { sign: tin(sign) })}</h3>
            <p className="mt-2 font-display text-xl text-[#E8B7C8] italic">{ts(`${sign}.archetype`)}</p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#EDE6DA]/75">{ts(`${sign}.essence`)}</p>
            <div className="mt-5 flex justify-center gap-2">{PALETTES[sign].map((h) => <span key={h} className="h-9 w-9 rounded-full border border-white/25" style={{ background: h }} />)}</div>
            <p className="mx-auto mt-5 max-w-md text-xs text-[#EDE6DA]/55">{t("note")}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => void share()} className="inline-flex min-h-12 items-center justify-center bg-[#EDE6DA] px-6 text-[11px] tracking-[0.2em] text-[#0C0B0D] uppercase transition-colors hover:bg-[#C9A46A]">{copied ? t("copied") : t("share")}</button>
              <Link href="/calculator" className="inline-flex min-h-12 items-center justify-center border border-white/25 px-6 text-[11px] tracking-[0.2em] uppercase transition hover:border-[#C9A46A]">{t("real")}</Link>
              <Link href={`/venus/${sign}`} className="inline-flex min-h-12 items-center justify-center border border-white/25 px-6 text-[11px] tracking-[0.2em] uppercase transition hover:border-[#C9A46A]">{t("open")}</Link>
              <button type="button" onClick={() => { setE([0, 0, 0, 0]); setM([0, 0, 0]); setStep(0); setCopied(false); }} className="inline-flex min-h-12 items-center justify-center px-4 text-[11px] tracking-[0.2em] text-[#EDE6DA]/70 uppercase">{t("again")}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

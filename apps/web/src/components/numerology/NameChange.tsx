"use client";
// Idea 25 (approved 24/12/2026): the name of the birth certificate and the name used today, on a pair of scales that tips towards the bigger number.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { LETTER, letters, numberBond, reduce, VOWELS } from "@/lib/numerology";
import { DIGIT_TINT, nameDigits, single } from "@/lib/numbers-course";
import { pickLang } from "@/lib/tarot";

const PARTS = [["expression", () => true], ["soul", (c: string) => VOWELS.has(c)], ["persona", (c: string) => !VOWELS.has(c)]] as const;
const value = (name: string, f: (c: string) => boolean) => { const l = [...letters(name)].filter(f); return l.length ? reduce(l.reduce((a, c) => a + (LETTER[c] ?? 0), 0)) : 0; };

function Scales({ a, b, label }: { a: number; b: number; label: string }) {
  const tilt = a && b ? Math.max(-11, Math.min(11, (single(b) - single(a)) * 1.6)) : 0;
  const Pan = ({ x, n }: { x: number; n: number }) => (
    <g style={{ transform: `rotate(${-tilt}deg)`, transformOrigin: `${x}px 62px`, transition: "transform 1.1s cubic-bezier(.3,1.5,.5,1)" }}>
      <path d={`M${x} 62 L${x - 40} 152 M${x} 62 L${x + 40} 152`} stroke="#C9A46A" strokeWidth="1.3" />
      <path d={`M${x - 48} 152 H${x + 48} A48 26 0 0 1 ${x - 48} 152Z`} fill="#7A4B2E" stroke="#E8CB8F" strokeWidth="1.5" />
      {n > 0 && <g key={n} className="animate-[hov-fade-in_.5s_both]"><circle cx={x} cy={126} r={26} fill={DIGIT_TINT[single(n) - 1]} stroke="#F6E3B4" strokeWidth="1.5" /><text x={x} y={135} textAnchor="middle" fontSize="27" fill="#fff" className="font-display">{n}</text></g>}
    </g>
  );
  return (
    <svg viewBox="0 0 360 250" role="img" aria-label={label} className="mx-auto w-full max-w-[440px]" fill="none">
      <path d="M180 40 V222 M132 228 H228 M150 222 H210" stroke="#E8CB8F" strokeWidth="4" strokeLinecap="round" />
      <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: "180px 62px", transition: "transform 1.1s cubic-bezier(.3,1.5,.5,1)" }}><path d="M72 62 Q180 44 288 62" stroke="#E8CB8F" strokeWidth="4" strokeLinecap="round" /><Pan x={72} n={a} /><Pan x={288} n={b} /></g>
      <circle cx="180" cy="38" r="12" stroke="#E8CB8F" strokeWidth="3" /><path d="M180 50 V66 M173 58 H187" stroke="#E8CB8F" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function NameChange() {
  const t = useTranslations("NameChange"), { meaning } = useOracle(), lang = pickLang(useLocale()), { profile } = useAuth();
  const [birth, setBirth] = useState(""), [now, setNow] = useState("");
  useEffect(() => { if (profile?.full_name) setNow((n) => n || profile.full_name!); }, [profile?.full_name]);
  const rows = PARTS.map(([k, f]) => ({ k, a: value(birth, f), b: value(now, f) })), ready = !!letters(birth) && !!letters(now);
  const da = nameDigits(birth), db = nameDigits(now), N = [1, 2, 3, 4, 5, 6, 7, 8, 9], gain = N.filter((n) => !da[n] && db[n]), lose = N.filter((n) => da[n] && !db[n]);
  const field = (label: string, eg: string, v: string, set: (x: string) => void) => <label className="block"><span className="block text-[15px] text-muted">{label}</span><input value={v} maxLength={60} autoComplete="off" onChange={(e) => set(e.target.value)} placeholder={eg} className="h-13 w-full border-b border-ink bg-transparent font-display text-[26px] placeholder:text-muted/50 focus:border-gold focus:outline-none" /></label>;
  return (
    <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-16">
      <div>
        <h2 className="font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.97]">{t("title")}</h2>
        <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">{t("lead")}</p>
        <div className="mt-7 max-w-md space-y-6">{field(t("birth"), t("birthEg"), birth, setBirth)}{field(t("now"), t("nowEg"), now, setNow)}</div>
        {ready && <p className="mt-7 max-w-md text-[16px] leading-relaxed text-muted">{t("root")}</p>}
      </div>
      <div className="overflow-hidden rounded-[26px] bg-[radial-gradient(110%_80%_at_50%_0%,#3a2149,#120b18_70%)] px-5 pt-7 pb-8 text-[#F6EBD2] sm:px-9">
        <Scales a={rows[0]!.a} b={rows[0]!.b} label={`${t("title")}: ${rows[0]!.a || "?"}, ${rows[0]!.b || "?"}`} />
        <div aria-live="polite">
          {!ready ? <p className="mt-3 text-center text-[17px] text-white/75">{t("empty")}</p> : (
            <>
              <p className="mt-2 text-center font-display text-[clamp(1.4rem,4.4vw,1.8rem)] leading-snug">{t(`fit.${numberBond(rows[0]!.a, rows[0]!.b)}`)}</p>
              <dl className="mt-6">{rows.map((r) => <div key={r.k} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-t border-white/14 py-3.5"><dt><span className="block text-[17px]">{t(`rows.${r.k}.0` as "rows.soul.0")}</span><span className="block text-[15px] text-white/65">{t(`rows.${r.k}.1` as "rows.soul.1")}</span></dt><dd className="flex items-center gap-2.5 font-display text-3xl leading-none tabular-nums"><span className="text-white/60"><span className="sr-only">{t("was")} </span>{r.a || "–"}</span><span aria-hidden className="text-xl text-[#E8CB8F]">→</span><span className={cn("min-w-9 text-right", r.a !== r.b && "text-[#FFD98A]")}><span className="sr-only">{t("is")} </span>{r.b || "–"}</span></dd></div>)}</dl>
              <div className="border-t border-white/14 pt-4 text-[17px] leading-relaxed">{rows.every((r) => r.a === r.b) ? <p>{t("same")}</p> : gain.length || lose.length ? <>{gain.length > 0 && <p>{t("gain", { list: gain.join(", ") })}</p>}{lose.length > 0 && <p>{t("lose", { list: lose.join(", ") })}</p>}</> : <p>{t("none")}</p>}</div>
              <p className="mt-5 border-t border-[#E8CB8F]/50 pt-4 text-[17px] leading-relaxed"><span className="text-[#E8CB8F]">{rows[0]!.b}</span> · {meaning(rows[0]!.b).essence[lang]}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

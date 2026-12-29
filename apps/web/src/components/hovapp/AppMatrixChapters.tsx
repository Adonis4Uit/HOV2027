"use client";
import { useSiteUi } from "@/components/ui/SiteUi";
import { LookOf } from "@/components/arcstyle/LookOf";
import { PersonSpeech } from "@/components/arcstyle/PersonSpeech";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { BASIC, MatrixMap } from "@/components/matrix/MatrixFull";
import { WhereFrom } from "@/components/matrix/WhereFrom";
import { matrixPro, type ProKey } from "@/lib/matrix-pro";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { destinyMatrix, yearArcanum, type MatrixPointKey } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { DeepReading } from "./DeepReading";
import { useAppAccount } from "./useAppAccount";
import { useMyChart } from "./useMyChart";
import { SheetBand } from "@/components/sheet/SheetBand";
import type { SheetSlot } from "@/components/matrix/NumerologyExperience";
import { sheetWho } from "@/lib/sheet";
import { SiteLink } from "@/components/hovapp/SiteLink";
import { PointText, SideButtons, sideOf, SideSwitch, useArcName, useSide } from "@/components/matrix/Side";

type Chapter = { key: string; icon: IconName; points: MatrixPointKey[]; free?: boolean; year?: boolean };
/** The Matrix read as a book: who you are first (free), then love, money, the karmic tail, the family lines and the purposes. */
const CHAPTERS: Chapter[] = [
  { key: "self", icon: "account", points: ["personality", "core"], free: true },
  { key: "talents", icon: "star", points: ["talent"], free: true },
  { key: "year", icon: "sun", points: [], free: true, year: true },
  { key: "love", icon: "heart", points: ["love"] },
  { key: "money", icon: "bag", points: ["material", "money"] },
  { key: "karma", icon: "moon", points: ["karmic"] },
  { key: "family", icon: "users", points: ["fatherAncestry", "motherAncestry", "fatherKarma", "motherKarma"] },
  { key: "purpose", icon: "matrix", points: ["sky", "earth", "personal", "male", "female", "social", "spiritual"] },
];
const PURPOSE = new Set<MatrixPointKey>(["sky", "earth", "personal", "male", "female", "social", "spiritual"]);
const DIAGRAM: MatrixPointKey[] = ["core", "personality", "talent", "material", "karmic", "love", "money", "fatherAncestry", "motherAncestry", "fatherKarma", "motherKarma"];

/**
 * HOV app › the Destiny Matrix in chapters. The first three are open to everyone; Premium or credits open the rest
 * (once, for good). The diagram is the map: tap a point and its chapter opens.
 */
export function AppMatrixChapters({ cost, sheet }: { cost: number; sheet?: SheetSlot }) {
  const t = useTranslations("HovApp.matrix");
  const tm = useTranslations("Matrix");
  const tr = useTranslations("Readings");
  const lang = pickLang(useLocale());
  const { arcanum } = useOracle(), name = useArcName(), { side, set, wear } = useSide(), couture = side === "couture", { wear: wearCfg, cfg, ...rest } = sheet ?? ({ other: false } as SheetSlot), cur = couture ? wearCfg : cfg;
  const { user } = useAuth();
  const { birth } = useMyChart();
  const { account, premium, unlock, unlocked } = useAppAccount();
  const [date, setDate] = useState("");
  const [shown, setShown] = useState("");
  const [open, setOpen] = useState<string | null>("self");
  const [all, setAll] = useState(false);
  const open22 = all || (useSiteUi().features as Record<string, boolean>).matrixPoints !== false;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [sel, setSel] = useState<MatrixPointKey>("core");
  const [year, setYear] = useState(2026);
  useEffect(() => setYear(new Date().getFullYear()), []);
  useEffect(() => {
    if (birth.ready && birth.date && !shown) { setDate(birth.date); setShown(birth.date); }
  }, [birth.ready, birth.date, shown]);
  useEffect(() => {
    if (premium) return setAll(true);
    if (account) void unlocked("matrix").then((l) => l.length > 0 && setAll(true));
  }, [account, premium, unlocked]);
  // Coming from Matrix Couture: the same date, already read.
  useEffect(() => { if (!sheet) return; const w = sheetWho(); if (w) { setDate(w.date); setShown(w.date); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const who = useMemo(() => ({ date: shown, name: "" }), [shown]);
  const m = useMemo(() => (shown ? destinyMatrix(shown) : null), [shown]), pro = useMemo(() => (shown ? matrixPro(shown) : null), [shown]), [lit, setLit] = useState<ProKey[]>([]), at = (Object.keys(BASIC) as ProKey[]).find((k) => BASIC[k] === sel);
  const locked = useMemo(() => new Set<MatrixPointKey>(open22 ? [] : CHAPTERS.filter((c) => !c.free).flatMap((c) => c.points)), [open22]);
  const pay = async () => {
    setBusy(true);
    setMsg("");
    const r = await unlock("matrix", "all");
    setBusy(false);
    if (r.ok) setAll(true);
    else setMsg(typeof r.cost === "number" ? t("notEnough", { cost: r.cost, have: r.credits ?? 0 }) : t("error"));
  };
  const jump = (k: MatrixPointKey) => {
    setSel(k);
    const ch = CHAPTERS.find((c) => c.points.includes(k));
    if (!ch) return;
    setOpen(ch.key);
    window.setTimeout(() => document.getElementById(`mx-${ch.key}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  const point = (k: MatrixPointKey) => {
    const a = arcanum(m![k]);
    const title = PURPOSE.has(k) ? tr(`purposes.${k}.title`) : tm(`points.${k}.title`);
    const text = PURPOSE.has(k) ? tr(`purposes.${k}.text`) : tm(couture ? `points.${k}.wear` : `points.${k}.text`);
    return (
      <div key={k} className="grid grid-cols-[5.2rem_1fr] gap-4 border-t border-white/10 pt-5 first:border-0 first:pt-0">
        <ArcanumCard a={a} lang={lang} className="w-[5.2rem]" sizes="90px" />
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.13em] text-[color:var(--app-gold)] uppercase">{title}</p>
          <p className="mt-1 font-display text-2xl leading-none">{a.numeral} · {name(a.n)}</p>
          <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--app-ink)]/70">{text}</p>
        </div>
        <PointText n={a.n} k={k} app className="col-span-2" />
      </div>
    );
  };

  return (
    <div className="space-y-5 text-[color:var(--app-ink)]">
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (/^\d{4}-\d{2}-\d{2}$/.test(date)) { setShown(date); set(sideOf(e)); setOpen("self"); } }}>
        <label className="block">
          <span className="block text-[16px] text-[color:var(--app-ink)]/75">{tm("date")}</span>
          <input type="date" required min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 h-12 w-full rounded-xl border border-white/15 bg-black/25 px-3 text-base outline-none focus:border-[color:var(--app-gold)]" />
        </label>
        <SideButtons about="matrix" app />
      </form>

      {m && (
        <>
          <SideSwitch app className="py-2" />
          <div key={shown} className="animate-[hov-app-in_.6s_backwards] rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,rgb(var(--app-tint)/.35),rgb(var(--app-deep)/.65))] p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("mapKicker")}</p>
              <p className="text-[11px] tracking-[0.13em] text-[color:var(--app-ink)]/55 uppercase">{t("openCount", { n: open22 ? CHAPTERS.length : CHAPTERS.filter((c) => c.free).length, total: CHAPTERS.length })}</p>
            </div>
            <div className="-mx-3 mt-3 text-[color:var(--app-ink)]"><MatrixMap date={shown} m={m} selected={sel} onSelect={jump} locked={new Set(DIAGRAM.filter((k) => locked.has(k)))} lit={lit} />{at && !locked.has(sel) && <div className="px-3"><WhereFrom m={pro!} k={at} date={shown} app onLight={setLit} className="mt-3" /></div>}</div>
            <p className="mt-1 text-center text-[15px] text-[color:var(--app-ink)]/65">{t("mapHint")}</p>
          </div>
          {!locked.has(sel) && <LookOf n={m[sel]} point={sel} app className="pt-8" />}
          <PersonSpeech date={shown} app className="pt-10" />

          <ol className="space-y-3">
            {CHAPTERS.map((c, i) => {
              const isOpen = open === c.key, isLocked = !c.free && !open22;
              const nums = c.year ? [yearArcanum(shown, year), yearArcanum(shown, year + 1)] : c.points.map((k) => m[k]);
              return (
                <li key={c.key} id={`mx-${c.key}`} className={cn("scroll-mt-36 overflow-hidden rounded-3xl border transition-colors duration-300", isOpen ? "border-[color:var(--app-gold)]/50 bg-white/[0.05]" : "border-white/10 bg-white/[0.03]")} style={{ animation: `hov-app-in .6s ${i * 50}ms backwards` }}>
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : c.key)} className="flex w-full items-center gap-4 p-4 text-left">
                    <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border", isLocked ? "border-white/15 text-[color:var(--app-ink)]/50" : "border-[color:var(--app-gold)]/60 bg-[color:var(--app-gold)]/10 text-[color:var(--app-glow)]")}>
                      <Icon name={isLocked ? "lock" : c.icon} className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] tracking-[0.13em] text-[color:var(--app-ink)]/50 uppercase">{t("chapter", { n: i + 1 })}{c.free ? ` · ${t("free")}` : ""}</span>
                      <span className="block font-display text-xl leading-tight">{t(`ch.${c.key}.title`)}</span>
                      <span className="block truncate text-[11px] text-[color:var(--app-ink)]/55">{t(`ch.${c.key}.lead`)}</span>
                    </span>
                    <span className="flex shrink-0 -space-x-1.5">
                      {nums.slice(0, 3).map((n, j) => <span key={j} className={cn("flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[color:var(--app-panel)] font-mono text-[11px]", isLocked && "text-transparent [text-shadow:0_0_7px_rgba(255,255,255,.8)]")}>{n}</span>)}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="animate-[hov-fade-in_.4s_both] space-y-5 px-4 pb-5">
                      {isLocked ? (
                        <div className="rounded-2xl border border-[color:var(--app-gold)]/40 bg-black/30 p-5">
                          <p className="font-display text-2xl leading-tight">{t("lockedTitle")}</p>
                          <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/70">{t("lockedText")}</p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {user ? (
                              <button type="button" disabled={busy} onClick={() => void pay()} className="h-11 rounded-full bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-6 text-[11px] font-medium tracking-[0.16em] text-[#1A0410] uppercase disabled:opacity-50">{busy ? "…" : t("openAll", { cost })}</button>
                            ) : (
                              <Link href={`/hovapp/login?mode=register&next=${encodeURIComponent("/hovapp/oracle")}`} className="inline-flex h-11 items-center rounded-full bg-[color:var(--app-ink)] px-6 text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase">{t("join")}</Link>
                            )}
                            <Link href="/hovapp/me#premium" className="inline-flex h-11 items-center rounded-full border border-white/20 px-6 text-[11px] tracking-[0.16em] uppercase">Premium ✦</Link>
                          </div>
                          {msg && <p className="mt-3 text-sm text-[color:var(--app-glow)]">{msg}</p>}
                          {account && <p className="mt-3 text-[11px] text-[color:var(--app-ink)]/50">{t("balance", { n: account.credits })}</p>}
                        </div>
                      ) : c.year ? (
                        [year, year + 1].map((y) => {
                          const a = arcanum(yearArcanum(shown, y));
                          return (
                            <div key={y} className="grid grid-cols-[5.2rem_1fr] gap-4 border-t border-white/10 pt-5 first:border-0 first:pt-0">
                              <ArcanumCard a={a} lang={lang} className="w-[5.2rem]" sizes="90px" />
                              <div>
                                <p className="text-[11px] tracking-[0.13em] text-[color:var(--app-gold)] uppercase">{y}</p>
                                <p className="mt-1 font-display text-2xl leading-none">{a.numeral} · {name(a.n)}</p>
                              </div>
                              <PointText n={a.n} k="year" app className="col-span-2" />
                            </div>
                          );
                        })
                      ) : (
                        c.points.map(point)
                      )}
                      {!isLocked && c.key === "love" && <Link href="/hovapp/venus#compat" className="inline-flex h-10 items-center rounded-full border border-white/20 px-4 text-[11px] tracking-[0.16em] uppercase">{t("toCompat")} →</Link>}
                      {!isLocked && c.key === "purpose" && <SiteLink href="/readings/matrix" className="inline-flex h-10 items-center rounded-full border border-white/20 px-4 text-[11px] tracking-[0.16em] uppercase">{t("toReading")} →</SiteLink>}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          {cur && <SheetBand key={side} about="matrix" couture={couture} who={who} {...rest} cfg={cur} below={couture ? undefined : rest.below} onFlip={wear && wearCfg ? () => set(couture ? "classic" : "couture") : undefined} fold className="mt-8" />}
          {all && !sheet && (
            <DeepReading
              key={shown}
              kind="matrix"
              subject={shown}
              data={{ birthDate: shown, points: Object.fromEntries(Object.entries(m).map(([k, n]) => [k, { n, arcanum: arcanum(n).title.en }])) }}
            />
          )}
        </>
      )}
    </div>
  );
}

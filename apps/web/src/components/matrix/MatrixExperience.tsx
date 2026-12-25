"use client";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBirth } from "@/components/auth/useBirth";
import { ForWhomBar, useForWhom } from "@/components/auth/ForWhom";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { destinyMatrix, type MatrixPointKey } from "@/lib/numerology";
import { supabaseBrowser } from "@/lib/supabase/client";
import { pickLang } from "@/lib/tarot";
import { useOracle } from "./OracleProvider";
import { ArcanumCard } from "./ArcanumCard";
import { MatrixChapters } from "./MatrixChapters";
import { MatrixMap } from "./MatrixFull";
import type { SheetSlot } from "./NumerologyExperience";
import { SheetBand } from "@/components/sheet/SheetBand";
import { sheetWho } from "@/lib/sheet";
import { PrintButton } from "@/components/ui/PrintButton";
import { useScrollToResult } from "@/lib/useScrollToResult";

const FREE: MatrixPointKey[] = ["core", "personality", "talent"];
const ALL: MatrixPointKey[] = ["core", "personality", "talent", "material", "karmic", "love", "money", "fatherAncestry", "motherAncestry", "fatherKarma", "motherKarma"];

export function MatrixExperience({ unlockAll: all = false, sheet }: { /** HOV app: Premium or credits open every point. */ unlockAll?: boolean; sheet?: SheetSlot } = {}) {
  const unlockAll = all || !!sheet;
  const t = useTranslations("Matrix"), tr = useTranslations("SheetRoom.human");
  const { arcanum } = useOracle();
  const lang = pickLang(useLocale());
  const params = useSearchParams();
  const { user } = useAuth();
  const [date, setDate] = useState(params.get("d") ?? "");
  const birth = useBirth();
  // Guests: the last date typed on the site is ready in the field (signed-in users get their profile below).
  useEffect(() => {
    if (birth.ready && birth.date && !birth.fromProfile) setDate((d) => d || birth.date);
  }, [birth.ready, birth.date, birth.fromProfile]);
  const [shown, setShown] = useState(/^\d{4}-\d{2}-\d{2}$/.test(params.get("d") ?? "") ? params.get("d")! : "");
  const [sel, setSel] = useState<MatrixPointKey>("core");
  // After "Calculate": straight to the matrix, not back to the form.
  const [resultRef, scrollToResult] = useScrollToResult<HTMLDivElement>();
  const fw = useForWhom((p) => {
    setDate(p.date);
    setShown(p.date);
    setSel("core");
  });

  // Coming from Matrix Couture: the same person, already read.
  useEffect(() => { if (!sheet) return; const w = sheetWho(); if (w) { setDate((d) => d || w.date); setShown((s) => s || w.date); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const who = useMemo(() => ({ date: shown, name: "" }), [shown]);
  // Signed-in visitors with a saved profile see their own matrix straight away.
  useEffect(() => {
    if (shown || !user) return;
    supabaseBrowser()
      .from("profiles")
      .select("birth_date")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (data?.birth_date) {
          setDate(data.birth_date);
          setShown(data.birth_date);
        }
      });
  }, [user, shown]);

  const m = useMemo(() => (shown ? destinyMatrix(shown) : null), [shown]);
  const locked = useMemo(() => new Set(unlockAll ? [] : ALL.filter((k) => !FREE.includes(k))), [unlockAll]);
  const card = m ? arcanum(m[sel]) : null;
  const isLocked = locked.has(sel);

  return (
    <div>
      <ForWhomBar fw={fw} className="mx-auto mb-6 max-w-xl" />
      <form
        className="mx-auto flex max-w-xl flex-col gap-4 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            setShown(date);
            void fw.after({ date, time: "", city: null, name: "" }, { dateOnly: true });
            setSel("core");
            scrollToResult();
            // Saving to the profile (fw.after) can re-render the page and bring it back to the top: go to the matrix again.
            window.setTimeout(scrollToResult, 900);
            const u = new URL(window.location.href);
            u.searchParams.set("d", date);
            window.history.replaceState(null, "", u);
          }
        }}
      >
        <label className="block flex-1">
          <span className="block text-[11px] tracking-[0.19em] text-muted uppercase">{t("date")}</span>
          <input type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
        </label>
        <button type="submit" data-magnetic className="inline-flex h-12 items-center justify-center gap-3 bg-ink px-8 text-[11px] tracking-[0.28em] text-bg uppercase hover:bg-plum">
          <Icon name="matrix" className="h-4 w-4" /> {t("calculate")}
        </button>
      </form>

      {m && card && (
        <div ref={resultRef} data-print-area className="mt-16 grid scroll-mt-[var(--hov-header-h)] grid-cols-1 items-start gap-12 lg:grid-cols-[1.1fr_1fr]" key={shown}>
          <div className="flex flex-col items-center">
            <MatrixMap date={shown} m={m} selected={sel} onSelect={setSel} locked={locked} />
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {ALL.map((k) => (
                <button key={k} type="button" onClick={() => setSel(k)} className={`flex items-center gap-2 border px-3 py-1.5 text-[11px] tracking-[0.14em] uppercase transition-colors ${sel === k ? "border-gold bg-gold/10" : "border-hairline text-muted hover:text-ink"}`}>
                  {locked.has(k) && <Icon name="lock" className="h-3 w-3 text-gold" />}
                  {t(`points.${k}.title`)} <span className="font-mono text-ink">{m[k]}</span>
                </button>
              ))}
            </div>
            <PrintButton className="mt-6" />
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-[200px_1fr] lg:sticky lg:top-[calc(var(--hov-header-h)+2rem)]" key={sel}>
            <ArcanumCard a={card} lang={lang} className="hov-rise mx-auto w-[200px] sm:mx-0" sizes="200px" />
            <div className="hov-rise [animation-delay:120ms]">
              <p className="text-[11px] tracking-[0.22em] text-gold uppercase">{t(`points.${sel}.title`)}</p>
              <h2 className="mt-3 font-display text-4xl leading-none">{card.numeral} · {card.title[lang]}</h2>
              {card.title[lang] !== card.name[lang] && <p className="mt-2 font-display text-lg text-muted italic">{card.name[lang]}</p>}
              <p className="mt-5 text-[15px] leading-relaxed text-muted">{t(`points.${sel}.text`)}</p>
              {isLocked ? (
                <div className="mt-8 border border-gold/50 bg-gold/5 p-6">
                  <p className="flex items-center gap-2 text-[11px] tracking-[0.19em] text-gold uppercase"><Icon name="lock" className="h-3.5 w-3.5" /> {t("lockedKicker")}</p>
                  <p className="mt-3 font-display text-xl leading-snug">{t("lockedTitle")}</p>
                  <Link href="/readings?kind=matrix#reading-matrix" className="mt-5 inline-flex h-11 items-center gap-3 bg-ink px-6 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("unlock")} <Icon name="arrow" className="h-4 w-4" /></Link>
                </div>
              ) : (
                <>
                  <p className="mt-6 font-display text-2xl leading-snug">{card.style[lang]}</p>
                  <p className="mt-4 text-sm text-muted"><span className="text-[11px] tracking-[0.19em] uppercase">{t("shadow")}</span> · {card.shadow[lang]}</p>
                  <p className="mt-6 flex flex-wrap gap-2">
                    {card.keywords[lang].map((k) => <span key={k} className="border border-hairline px-3 py-1 text-[11px] tracking-[0.16em] uppercase">{k}</span>)}
                  </p>
                  <p className="mt-6 flex gap-2">
                    {card.palette.map((c) => <span key={c} className="h-8 w-8 rounded-full ring-1 ring-hairline" style={{ background: c }} title={c} />)}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {m && sheet && (
        <>
          <SheetBand about="matrix" who={who} {...sheet} className="-mx-2 mt-20 sm:mx-0" />
          <div className="mt-10 flex flex-col items-start justify-between gap-6 border-y border-hairline py-8 md:flex-row md:items-center">
            <div><p className="font-display text-[1.7rem] leading-tight">{tr("t")}</p><p className="mt-2 text-[16.5px] text-muted">{tr("d")}</p></div>
            <Link href="/readings?kind=matrix#reading-matrix" className="inline-flex min-h-13 shrink-0 items-center gap-3 rounded-full border border-ink px-7 text-[16px] hover:bg-ink hover:text-bg">{tr("b")}<Icon name="arrow" className="h-4 w-4" /></Link>
          </div>
        </>
      )}
      {m && !sheet && <MatrixChapters key={`ch-${shown}`} date={shown} m={m} unlockAll={unlockAll} onSelect={(k) => { setSel(k); document.querySelector("[data-print-area]")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} />}
    </div>
  );
}

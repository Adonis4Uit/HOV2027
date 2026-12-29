"use client";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBirth } from "@/components/auth/useBirth";
import { ForWhomBar, useForWhom } from "@/components/auth/ForWhom";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { destinyMatrix, type MatrixPointKey } from "@/lib/numerology";
import { supabaseBrowser } from "@/lib/supabase/client";
import { MatrixChapters } from "./MatrixChapters";
import { ALL_POINTS as ALL, MatrixPanel } from "./MatrixPanel";
import { SideButtons, sideOf, useSide } from "./Side";
import type { SheetSlot } from "./NumerologyExperience";
import { useSiteUi } from "@/components/ui/SiteUi";
import { SheetBand } from "@/components/sheet/SheetBand";
import { sheetWho } from "@/lib/sheet";
import { useScrollToResult } from "@/lib/useScrollToResult";

const FREE: MatrixPointKey[] = ["core", "personality", "talent"];

export function MatrixExperience({ unlockAll: all = false, sheet }: { /** HOV app: Premium or credits open every point. */ unlockAll?: boolean; sheet?: SheetSlot } = {}) {
  const free = (useSiteUi().features as Record<string, boolean>).matrixPoints !== false, unlockAll = all || !!sheet || free;
  const t = useTranslations("Matrix"), tr = useTranslations("SheetRoom.human");
  const { side, set, wear } = useSide(), couture = side === "couture", { wear: wearCfg, cfg, ...rest } = sheet ?? ({ other: false } as SheetSlot), cur = couture ? wearCfg : cfg, [bandRef, toBand] = useScrollToResult<HTMLDivElement>();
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

  return (
    <div>
      <ForWhomBar fw={fw} className="mx-auto mb-6 max-w-2xl" />
      <form
        className="mx-auto max-w-2xl space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            setShown(date); set(sideOf(e));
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
        <label className="block">
          <span className="block text-[16px] text-muted">{t("date")}</span>
          <input type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
        </label>
        <SideButtons about="matrix" />
      </form>

      {m && (
        <div ref={resultRef} data-print-area className="mt-14 scroll-mt-[var(--hov-header-h)]" key={shown}>
          <MatrixPanel date={shown} m={m} sel={sel} onSel={setSel} locked={locked} />
        </div>
      )}
      {m && sheet && (
        <>
          <div ref={bandRef} className="scroll-mt-[var(--hov-header-h)]">{cur && <SheetBand key={side} about="matrix" couture={couture} who={who} {...rest} cfg={cur} below={couture ? undefined : rest.below} onFlip={wear && wearCfg ? () => { set(couture ? "classic" : "couture"); toBand(); } : undefined} className="-mx-2 mt-20 sm:mx-0" />}</div>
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

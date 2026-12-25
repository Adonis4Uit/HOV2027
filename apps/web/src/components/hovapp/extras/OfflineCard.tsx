"use client";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAppConfig } from "@/components/hovapp/AppConfig";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { nativeShell, nativeVersion } from "@/lib/native";
import { waiting } from "@/lib/offline/net";
import { autoOff, dropPack, lastCheck, packable, packMeta, packState, runPack, setAutoOff, type PackMeta, type PackState } from "@/lib/offline/pack";

type Conn = { type?: string; saveData?: boolean };
const conn = () => (navigator as Navigator & { connection?: Conn }).connection;
const installed = () => !!nativeShell() || ["standalone", "fullscreen", "minimal-ui"].some((m) => window.matchMedia(`(display-mode: ${m})`).matches) || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Keeps the copy of the app up to date by itself, following Admin › HOV APP › «Without internet» and the member's choice. */
export function PackKeeper() {
  const on = useFeature("offline");
  const locale = useLocale();
  const { offline } = useAppConfig();
  useEffect(() => {
    if (!on || !packable() || offline.auto === "never") return;
    const go = async () => {
      if (document.visibilityState !== "visible" || navigator.onLine === false || autoOff()) return;
      const c = conn(), meta = await packMeta();
      if (offline.auto === "installed" && !installed() && !meta) return;
      if (c?.saveData || (offline.wifi && c?.type && !["wifi", "ethernet"].includes(c.type))) return;
      if (meta && meta.locale === locale && Date.now() - lastCheck() < offline.hours * 3_600_000) return;
      await navigator.serviceWorker.ready;
      await runPack(locale);
    };
    // After the first screen has settled, then when the app comes back to the front.
    const first = setTimeout(() => void go(), 12_000);
    const back = () => { if (document.visibilityState === "visible") setTimeout(() => void go(), 4000); };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    return () => { clearTimeout(first); document.removeEventListener("visibilitychange", back); window.removeEventListener("online", back); };
  }, [on, locale, offline]);
  return null;
}

/** «The app without internet»: what is kept on this phone, how big, how old, update, delete, by itself or not. */
export function OfflineCard({ className }: { className?: string }) {
  const t = useTranslations("Extras.app");
  const on = useFeature("offline");
  const locale = useLocale();
  const fmt = useFormatter();
  const { offline } = useAppConfig();
  const [can, setCan] = useState(false);
  const [meta, setMeta] = useState<PackMeta | null>(null);
  const [s, setS] = useState<PackState>({ state: "idle", done: 0, total: 0 });
  const [auto, setAuto] = useState(true);
  const [left, setLeft] = useState(0);
  /** The Android app from 1.0.2 on carries a first copy of its own. */
  const [inside, setInside] = useState(false);
  const read = useCallback(() => void packMeta().then(setMeta), []);
  useEffect(() => {
    setCan(packable());
    const [a, b, c] = nativeVersion().split(".").map(Number);
    setInside(nativeShell() === "android" && ((a ?? 0) * 10000 + (b ?? 0) * 100 + (c ?? 0)) >= 10002);
    setAuto(!autoOff());
    setS(packState());
    setLeft(waiting());
    read();
    const on1 = (e: Event) => { const d = (e as CustomEvent<PackState>).detail; setS(d); if (d.state !== "run") read(); };
    const on2 = () => setLeft(waiting());
    window.addEventListener("hov:pack", on1);
    window.addEventListener("hov:outbox", on2);
    return () => { window.removeEventListener("hov:pack", on1); window.removeEventListener("hov:outbox", on2); };
  }, [read]);
  if (!on) return null;
  const run = s.state === "run", pct = s.total ? Math.min(99, Math.floor((s.done / s.total) * 100)) : 0;
  const ok = meta && meta.locale === locale;
  const btn = "inline-flex min-h-11 items-center justify-center rounded-full border px-5 text-center text-[11px] leading-snug tracking-[0.13em] uppercase transition-colors disabled:opacity-45";
  return (
    <section id="offline" className={cn("scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.03] p-5", className)}>
      <div className="flex items-start justify-between gap-4">
        <p className="font-display text-2xl leading-tight">{t("offlineTitle")}</p>
        <span aria-hidden className={cn("mt-1.5 h-3 w-3 shrink-0 rounded-full", ok ? "bg-[#7FD8A4] shadow-[0_0_14px_#7FD8A4]" : "bg-white/25")} />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/70">{t("offlineText")}</p>
      <p className="mt-4 text-sm" role="status">
        {!can ? t("offlineNo") : run ? t("packRun", { p: pct }) : ok ? t("packOk", { size: Math.max(1, Math.round(meta.bytes / 1e6)), date: fmt.dateTime(new Date(meta.at), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) }) : meta ? t("packLang") : t(inside ? "packInside" : "packNo")}
      </p>
      {run && <span aria-hidden className="mt-3 block h-1.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-[color:var(--app-gold)] transition-[width] duration-300" style={{ width: `${pct}%` }} /></span>}
      {(s.state === "error" || s.state === "full") && <p className="mt-2 text-xs text-[color:var(--app-rose)]">{t(s.state === "full" ? "packFull" : "packErr")}</p>}
      {left > 0 && <p className="mt-2 text-xs text-[color:var(--app-glow)]">{t("packWait", { n: left })}</p>}
      {can && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" disabled={run} onClick={() => void runPack(locale, !!ok)} className={cn(btn, "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]")}>{ok ? t("packUpdate") : t("packGet")}</button>
            {meta && <button type="button" disabled={run} onClick={() => { setAutoOff(true); setAuto(false); void dropPack().then(read); }} className={cn(btn, "border-white/20")}>{t("packDrop")}</button>}
          </div>
          {offline.auto !== "never" && (
            <label className="mt-4 flex items-start gap-3 border-t border-white/10 pt-4 text-sm">
              <input type="checkbox" checked={auto} onChange={(e) => { setAuto(e.target.checked); setAutoOff(!e.target.checked); }} className="mt-0.5 h-5 w-5 shrink-0 accent-[color:var(--app-gold)]" />
              <span className="min-w-0">{t("packAuto")}<span className="mt-0.5 block text-xs text-[color:var(--app-ink)]/55">{t(offline.wifi ? "packAutoWifi" : "packAutoAny")}</span></span>
            </label>
          )}
        </>
      )}
    </section>
  );
}

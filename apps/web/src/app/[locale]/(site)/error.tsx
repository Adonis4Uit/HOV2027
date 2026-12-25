"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const KEY = "hov.err.reload";

/**
 * When a page fails in the browser: a stale file after a new deploy reloads the page once by itself;
 * anything else shows a calm page with "try again" (the error is logged for the team).
 */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("ErrorPage");
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    const msg = `${error?.name ?? ""} ${error?.message ?? ""}`;
    const stale = /ChunkLoadError|UnrecognizedActionError|failed-to-find-server-action|Server Action ".*" was not found|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed|Failed to load chunk|React error #130|Element type is invalid|\(0\s*,\s*[\w$]+\.[\w$]+\) is not a function/i.test(msg); // #130: old page code meeting a new deploy
    try {
      const last = Number(sessionStorage.getItem(KEY) ?? 0);
      if (stale && Date.now() - last > 30_000) {
        sessionStorage.setItem(KEY, String(Date.now()));
        setAuto(true);
        window.location.reload();
        return;
      }
    } catch { /* storage blocked */ }
    fetch("/api/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: location.pathname, message: msg.slice(0, 500), stack: String(error?.stack ?? "").slice(0, 2000), digest: error?.digest ?? null }),
      keepalive: true,
    }).catch(() => {});
  }, [error]);
  return (
    <section className="mx-auto flex min-h-[70svh] max-w-xl flex-col items-center justify-center hov-x py-24 text-center">
      <span aria-hidden className="font-display text-6xl text-gold">♀</span>
      <p className="mt-6 text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h1 className="mt-4 font-display text-[clamp(2.2rem,6vw,3.6rem)] leading-[0.95]">{auto ? t("reloading") : t("title")}</h1>
      {!auto && (
        <>
          <p className="mt-5 text-[15px] leading-relaxed text-muted">{t("lead")}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => reset()} className="inline-flex h-12 items-center bg-ink px-7 text-[11px] tracking-[0.26em] text-bg uppercase hover:bg-plum">{t("retry")}</button>
            <button type="button" onClick={() => window.location.reload()} className="inline-flex h-12 items-center border border-ink px-7 text-[11px] tracking-[0.26em] uppercase hover:bg-ink hover:text-bg">{t("reload")}</button>
          </div>
        </>
      )}
    </section>
  );
}

"use client";
// Gives the texts to every client component. On the server they come from the store of lib/i18n-store.ts, in the browser from
// /i18n/<version>.js, asked for by the page itself (app/[locale]/layout.tsx). If the page is ready first, React waits for the
// file while the page, already drawn by the server, stays in sight.
import { NextIntlClientProvider } from "next-intl";
import { use } from "react";

type Texts = Record<string, unknown>;
type Shelf = Record<string, Texts>;
const waiting = new Map<string, Promise<Texts>>();

function ask(v: string): Promise<Texts> {
  const old = waiting.get(v);
  if (old) return old;
  const p = new Promise<Texts>((ok) => {
    const shelf = () => (window as { __hovI18n?: Shelf }).__hovI18n?.[v];
    let tries = 0;
    const load = () => {
      const s = document.createElement("script");
      s.src = `/i18n/${v}.js${tries ? `?r=${tries}` : ""}`;
      s.async = true;
      s.onerror = () => { s.remove(); if (tries++ < 6) setTimeout(load, 700 * tries); else done({}); };
      document.head.appendChild(s);
    };
    const done = (x: Texts) => { window.removeEventListener("hov:i18n", check); ok(x); };
    const check = () => { const x = shelf(); if (x) done(x); };
    window.addEventListener("hov:i18n", check);
    // Already asked for by the page: only wait. Otherwise (another language, or the first request failed) ask here.
    const own = document.querySelector<HTMLScriptElement>(`script[src="/i18n/${v}.js"]`);
    if (!own) load(); else { own.addEventListener("error", () => { tries++; load(); }); setTimeout(() => { if (!shelf()) load(); }, 6000); }
    check();
  });
  waiting.set(v, p);
  return p;
}

function read(v: string): Texts {
  if (typeof window === "undefined") return (globalThis as unknown as { __hovI18n?: Map<string, { messages: Texts }> }).__hovI18n?.get(v)?.messages ?? {};
  // Whoever has begun to wait goes on asking in the same way (React wants use() again after a wait).
  const ready = waiting.has(v) ? undefined : (window as { __hovI18n?: Shelf }).__hovI18n?.[v];
  return ready ?? use(ask(v));
}

export function I18nProvider({ locale, v, timeZone, children }: { locale: string; v: string; timeZone: string; children: React.ReactNode }) {
  return <NextIntlClientProvider locale={locale} timeZone={timeZone} messages={read(v) as never}>{children}</NextIntlClientProvider>;
}

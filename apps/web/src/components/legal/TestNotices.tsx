"use client";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { usePathname } from "@/i18n/navigation";
import { pickL3, type LegalSettings, type NoticeArea } from "@/lib/legal";

/** Which pages each notice covers. */
const AREAS: [NoticeArea, RegExp][] = [
  ["shop", /^\/(shop|drops|checkout|auctions|sold|gifts|velvet)(\/|$)/],
  ["readings", /^\/(readings|account\/readings)(\/|$)/],
  ["reports", /^\/(reports|account\/reports)(\/|$)/],
  ["app", /^\/hovapp(\/|$)/],
];

/**
 * «This is a test phase» notices for the shop, the readings, the HOV reports and the HOV APP: a clear ribbon at
 * the top of those pages (or a card), switched on and written in Admin › Legal & cookies. Closing hides it for the
 * visit only, so nobody can miss it on a later visit.
 */
export function TestNotices({ cfg, locale, only, closeLabel }: { cfg: LegalSettings; locale: string; only?: NoticeArea; closeLabel: string }) {
  const path = usePathname();
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => {
    try { setHidden(JSON.parse(sessionStorage.getItem("hov.test-notice") ?? "[]")); } catch {}
  }, []);
  const area = only ?? AREAS.find(([, re]) => re.test(path))?.[0];
  if (!area) return null;
  const n = cfg.notices[area];
  if (!n.on || hidden.includes(area)) return null;
  const close = () => {
    const h = [...hidden, area];
    setHidden(h);
    try { sessionStorage.setItem("hov.test-notice", JSON.stringify(h)); } catch {}
  };
  if (n.style === "card")
    return (
      <div className="mx-auto max-w-[1440px] px-6 pt-6" role="status">
        <div className="hov-test-in relative overflow-hidden rounded-3xl border border-gold/60 bg-[#0C0B0D] p-6 pr-14 text-[#EDE6DA] md:p-8 md:pr-16">
          <div aria-hidden className="pointer-events-none absolute -top-20 -left-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,0.35),transparent_65%)]" />
          <p className="relative flex items-center gap-2 text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase"><span className="hov-test-dot" /> Test</p>
          <p className="relative mt-2 font-display text-2xl leading-tight md:text-3xl">{pickL3(n.title, locale)}</p>
          <p className="relative mt-2 max-w-3xl text-sm leading-relaxed text-[#EDE6DA]/75">{pickL3(n.text, locale)}</p>
          <button type="button" onClick={close} aria-label={closeLabel} className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full text-[#EDE6DA]/60 hover:bg-white/10 hover:text-[#EDE6DA]"><Icon name="close" className="h-4 w-4" /></button>
        </div>
      </div>
    );
  return (
    <div className="hov-test-in relative overflow-hidden border-b border-[#C9A46A]/40 bg-[#0C0B0D] text-[#EDE6DA]" role="status">
      <div aria-hidden className="hov-test-sheen pointer-events-none absolute inset-0" />
      <div className="relative mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 md:gap-4 md:px-6">
        <span className="flex shrink-0 items-center gap-2 rounded-full border border-[#C9A46A]/60 px-2.5 py-1 text-[9px] tracking-[0.24em] text-[#C9A46A] uppercase"><span className="hov-test-dot" /> Test</span>
        <p className="min-w-0 flex-1 text-[12.5px] leading-snug md:text-[13px]">
          <strong className="font-medium text-[#F3E3BC]">{pickL3(n.title, locale)}.</strong> <span className="text-[#EDE6DA]/75">{pickL3(n.text, locale)}</span>
        </p>
        <button type="button" onClick={close} aria-label={closeLabel} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#EDE6DA]/60 hover:bg-white/10 hover:text-[#EDE6DA]"><Icon name="close" className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

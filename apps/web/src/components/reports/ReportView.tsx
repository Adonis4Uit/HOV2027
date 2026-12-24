"use client";
/**
 * One report of the member (gen_orders row): follows the writing (the page reads the row again every few seconds),
 * shows the text with its "## " headings, saves it as PDF, copies or shares it, and asks for a review when ready.
 */
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { ReportListen } from "./ReportListen";
import { AskPart, AskScope } from "./AskPart";
import { PrintAsk } from "@/components/lab/HouseAsk";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import type { GenLook, GenOrder } from "@/lib/gen";
import { genExplain, genGet, genStart, printReport } from "@/lib/gen-client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { cleanReport } from "@/lib/gen-text";
import { downloadPdf, downloadText } from "@/lib/pdf/download";
import { jpegBytes, reportPics, reportVisuals, type ReportPic } from "@/lib/report-visuals";
import { svgJpeg } from "@/lib/report-chart";
import { ReportChart, ReportClosing, ReportHero } from "./ReportHero";
import { Curtain } from "./Curtain";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/Logo";

/** Where the middle picture goes: before the title in the middle of the report (or the middle paragraph). */
export function middleIndex(blocks: string[]): number {
  const heads = blocks.map((b, i) => (b.trim().startsWith("## ") ? i : -1)).filter((i) => i > 0);
  if (heads.length >= 2) return heads[Math.floor(heads.length / 2)]!;
  return blocks.length > 4 ? Math.floor(blocks.length / 2) : -1;
}
/** «Love report · Anna Rossi» → the title and the name (shown on their own line, in another face). */
export function splitTitle(title: string, name?: string): { title: string; name: string } {
  const i = title.lastIndexOf(" · ");
  if (i > 0) return { title: title.slice(0, i).trim(), name: title.slice(i + 3).trim() };
  return { title, name: name ?? "" };
}
export const splitBlocks = (text: string) => cleanReport(text).split(/\n{2,}|\n(?=## )/).filter((x) => x.trim());

/** «Explain it simply» under a section: asks the writer (hov-gen op explain) and shows the answer. */
function Explain({ part, ask, labels, app }: { part: string; ask: (p: string) => Promise<{ ok: boolean; text?: string; error?: string }>; labels: { btn: string; busy: string; fail: string; limit: string; close: string }; app?: boolean }) {
  const [st, setSt] = useState<{ busy?: boolean; text?: string; err?: string } | null>(null);
  if (!st) return <button type="button" onClick={async () => { setSt({ busy: true }); const r = await ask(part); setSt(r.ok ? { text: r.text } : { err: r.error === "limit" ? labels.limit : labels.fail }); }} className={cn("mt-1 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] tracking-[0.12em] uppercase transition", app ? "border-[color:var(--app-gold)]/40 text-[color:var(--app-ink)]/75" : "border-hairline text-muted hover:border-gold hover:text-ink")}>✦ {labels.btn}</button>;
  return (
    <div className={cn("mt-2 rounded-xl border p-4 text-[14.5px] leading-relaxed", app ? "border-[color:var(--app-gold)]/40" : "border-gold/40 bg-[#fbf6ee] dark:bg-white/[0.04]")}>
      {st.busy ? <p className="animate-pulse text-sm opacity-70">{labels.busy}</p> : st.err ? <p className="text-sm text-red-700 dark:text-red-300">{st.err}</p> : <p className="whitespace-pre-line">{st.text}</p>}
      {!st.busy && <button type="button" onClick={() => setSt(null)} className="mt-2 text-[11px] underline opacity-60">{labels.close}</button>}
    </div>
  );
}

/** Where the small pictures go: at the start of sections, skipping the first one and the middle picture. */
export function picSlots(blocks: string[], n: number, mid: number): number[] {
  const heads = blocks.map((b, i) => (b.trim().startsWith("## ") ? i : -1)).filter((i) => i > 0 && i !== mid);
  if (!n || !heads.length) return [];
  const step = heads.length / n;
  return Array.from({ length: Math.min(n, heads.length) }, (_, k) => heads[Math.min(heads.length - 1, Math.floor(k * step + step / 2))]!).filter((v, i, a) => a.indexOf(v) === i);
}

export function ReportBody({ text, ask, app = false, middle, explain, explainL, pics = [] }: { text: string; /** Shows «Ask about this part» (inside an AskScope). */ ask?: boolean; app?: boolean; middle?: React.ReactNode; pics?: ReportPic[]; explain?: (part: string) => Promise<{ ok: boolean; text?: string; error?: string }>; explainL?: { btn: string; busy: string; fail: string; limit: string; close: string } }) {
  const blocks = splitBlocks(text);
  const mid = middle ? middleIndex(blocks) : -1;
  const slots = picSlots(blocks, pics.length, mid);
  // The end of each section (the block before the next title, or the last one) gets «Explain it simply».
  const isHead = (b?: string) => !!b && b.trim().startsWith("## ");
  const secText = (end: number) => { const out: string[] = []; for (let j = end; j >= 0 && !isHead(blocks[j]); j--) if (!/^!\[/.test(blocks[j]!.trim())) out.unshift(blocks[j]!.trim()); return out.join("\n\n"); };
  return (
    <div className={cn("space-y-3 text-[15.5px] leading-[1.75]", app ? "text-[color:var(--app-ink)]/85" : "text-ink/85")}>
      {blocks.map((p, i) => {
        const s = p.trim();
        const before = i === mid ? <div key={`m${i}`} className="py-6">{middle}</div> : null;
        let el: React.ReactNode;
        const pic = slots.indexOf(i) >= 0 ? pics[slots.indexOf(i)] : undefined;
        // eslint-disable-next-line @next/next/no-img-element
        const fig = pic ? <figure key={`p${i}`} className={cn("float-right mb-2 ml-4 w-28 sm:w-36", slots.indexOf(i) % 2 === 1 && "sm:float-left sm:mr-4 sm:ml-0")}><img src={pic.url} alt={pic.caption} loading="lazy" className="aspect-square w-full rounded-2xl border border-gold/30 object-cover shadow-[0_14px_30px_-18px_rgba(0,0,0,.5)]" /><figcaption className="mt-1.5 text-center text-[10.5px] leading-snug opacity-60">{pic.caption}</figcaption></figure> : null;
        if (s.startsWith("## ")) el = <h2 key={i} id={`sec-${i}`} className={cn("scroll-mt-32 clear-both pt-5 font-display text-2xl leading-tight", app ? "text-[color:var(--app-ink)]" : "text-ink")}>{s.slice(3)}</h2>;
        else {
          const im = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(s);
          // eslint-disable-next-line @next/next/no-img-element
          el = im ? <figure key={i} className="my-6"><img src={im[2]} alt={im[1]} className="mx-auto max-h-[480px] rounded-xl object-contain" />{im[1] && <figcaption className="mt-2 text-center text-xs opacity-60">{im[1]}</figcaption>}</figure> : <p key={i} className="whitespace-pre-line">{s}</p>;
        }
        const endOfSec = (ask || (explain && explainL)) && !s.startsWith("## ") && (i === blocks.length - 1 || isHead(blocks[i + 1]));
        const part = endOfSec ? secText(i) : "";
        const ex = endOfSec && explain && explainL && part.length >= 60 ? <Explain key={`x${i}`} part={part.slice(0, 5000)} ask={explain!} labels={explainL!} app={app} /> : null;
        const qu = endOfSec && ask && part.length >= 60 ? <AskPart key={`q${i}`} part={part} app={app} /> : null;
        return [before, el, fig, ex, qu].filter(Boolean);
      })}
      <div className="clear-both" />
    </div>
  );
}

/** Long reports: their parts as a list to tap (idea 46, 22/12). Closed at the start; nothing for short ones. */
function ReportToc({ text, app, label }: { text: string; app: boolean; label: string }) {
  const heads = splitBlocks(text).map((b, i) => [b.trim(), i] as const).filter(([b]) => b.startsWith("## "));
  if (heads.length < 4) return null;
  return (
    <details className={cn("group rounded-2xl border", app ? "border-white/15" : "border-hairline")}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-5 text-[15px] [&::-webkit-details-marker]:hidden"><span>{label} <span className="opacity-55">· {heads.length}</span></span><span aria-hidden className="text-[#C6A15B] transition-transform group-open:rotate-180">⌄</span></summary>
      <ol className={cn("border-t px-2 py-2 sm:columns-2", app ? "border-white/10" : "border-hairline")}>
        {heads.map(([h, i], k) => <li key={i} className="break-inside-avoid"><a href={`#sec-${i}`} onClick={(e) => { e.preventDefault(); document.getElementById(`sec-${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-1.5 text-[14px] leading-snug transition-colors hover:bg-[#C6A15B]/12"><span className="w-5 shrink-0 font-mono text-[12px] text-[#C6A15B]">{k + 1}</span>{h.slice(3)}</a></li>)}
      </ol>
    </details>
  );
}

/** The report as PDF: the cover (banner, facts, cards) and the text with its pictures, in the house engine. */
export async function reportPdf(o: GenOrder, kicker: string, locale: string, banner?: string | null, signs?: Record<string, string>, look?: GenLook, pics: ReportPic[] = [], open: boolean | Window | null = false) {
  const v = reportVisuals(o, locale, signs, kicker, look);
  const ch = v.chart;
  const blocks = splitBlocks(o.body ?? "");
  const mi = ch ? middleIndex(blocks) : -1;
  // Small pictures at the start of some sections (before their title), then the big chart in the middle.
  const lay = (o.layout ?? {}) as { inText?: boolean; pdf?: Record<string, number> };
  const slots = look?.inText === false || lay.inText === false ? [] : picSlots(blocks, pics.length, mi);
  [...slots].map((at, k) => [at, k] as const).sort((a, b) => b[0] - a[0]).forEach(([at, k]) => blocks.splice(at, 0, `![${pics[k]!.caption.replace(/[\]\n]/g, "")}](${pics[k]!.url}#small)`));
  const mi2 = ch ? middleIndex(blocks) : -1;
  if (ch && mi2 >= 0) blocks.splice(mi2, 0, `![${ch.caption.replace(/[\]\n]/g, "")}](chart:mid)`);
  const body = blocks.join("\n\n");
  const pics0 = [...body.matchAll(/^!\[[^\]]*\]\(([^)\s]+)\)$/gm)].map((m) => m[1]!);
  const [bn, cards, imgs] = await Promise.all([
    v.banner && banner ? jpegBytes(banner, 1800) : Promise.resolve(null),
    Promise.all(v.cards.map(async (c) => ({ img: await jpegBytes(c.img, 600), label: c.title }))),
    Promise.all([...pics0, ...v.images.map((i) => i.url)].map(async (u) => [u, await jpegBytes(u.replace(/#small$/, ""), u.endsWith("#small") ? 500 : 1400)] as const)),
  ]);
  const images = Object.fromEntries(imgs.filter((x) => x[1]).map(([u, b]) => [u, b!]));
  if (ch && mi2 >= 0) { const cj = await svgJpeg(ch.svg); if (cj) images["chart:mid"] = cj; }
  const extra = v.images.map((i) => `![${i.caption ?? ""}](${i.url})`).join("\n\n");
  const tt = splitTitle(o.title || kicker, String(o.gift?.to || ""));
  await downloadPdf({
    title: tt.title, titleName: tt.name || undefined, kicker: `House of Venus · ${kicker}`, subtitle: new Date(o.ready_at ?? o.created_at).toLocaleDateString(o.lang || locale), lang: o.lang, footer: "House of Venus · houseofvenus.pl", file: `house-of-venus-${o.number}`,
    body: [extra, body].filter(Boolean).join("\n\n"),
    hero: { banner: v.banner ? bn : null, facts: v.facts.map((f) => [f.label, f.value] as [string, string]), cards: cards.filter((c) => c.img).map((c) => ({ img: c.img!, label: c.label })) },
    images,
    layout: { ...(look?.pdf ?? {}), ...(lay.pdf ?? {}) },
    toc: ({ pl: "Spis treści", it: "Indice" } as Record<string, string>)[o.lang || locale] ?? "Contents",
    closing: v.banner ? { banner: bn } : undefined,
    open,
  });
}

export function ReportView({ id, initial, app = false, kicker, aiLabel = true, banner, signs, look, art, arts, pics: picsIn, picSrc, eta, curtain = true, askCost = 1 }: { id: string; /** The velvet curtain that opens on the cover the first time (Admin › Features). */ curtain?: boolean; /** Venus Points for one question about the report. */ askCost?: number; /** Minutes shown while it is written (Admin › reports › Recovery rules). */ eta?: [number, number]; initial: GenOrder | null; app?: boolean; /** HOV APP: the order is read in the browser, so the small pictures are worked out here from these sources. */ picSrc?: { ui: Record<string, string>; emblems: Record<string, string> }; kicker: string; aiLabel?: boolean; banner?: string | null; signs?: Record<string, string>; look?: GenLook; art?: string | null; /** Product → picture (the HOV APP, which loads the order in the browser). */ arts?: Record<string, string>; pics?: ReportPic[] }) {
  const t = useTranslations("Reports");
  const tl = useTranslations("Legal"), listen = useFeature("reportListen"), asks = useFeature("reportAsk"), print = useFeature("reportPrint"), { user } = useAuth();
  const locale = useLocale();
  const [o, setO] = useState<GenOrder | null>(initial);
  // Small pictures in the text: given by the site page (worked out on the server), or worked out here in the app.
  // The header picture (Look › «image»): the product's own picture, on the site and in the HOV APP.
  const pic = look?.header === "image" && o ? (art ?? arts?.[o.product] ?? null) : null;
  const pics = useMemo<ReportPic[]>(() => picsIn ?? (o && picSrc && look?.inText !== false ? reportPics(o, locale, picSrc.ui, picSrc.emblems, look?.inTextMax) : []), [picsIn, o, picSrc, look, locale]);
  const [copied, setCopied] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const started = useRef(false);
  const [missing, setMissing] = useState(false);
  const load = useCallback(async () => {
    let r = await genGet(id).catch(() => null);
    // Just after the app opens the session may still be on its way: one more try before saying it is missing.
    if (!r) r = await new Promise<GenOrder | null>((ok) => window.setTimeout(() => void genGet(id).catch(() => null).then(ok), 1500));
    if (r) setO(r);
    else setMissing(true);
  }, [id]);
  // Opened without the row (HOV APP): read it here, then follow the writing below.
  useEffect(() => {
    if (!initial) void load();
  }, [initial, load]);

  useEffect(() => {
    if (!o) return;
    if (o.status === "paid" && !started.current) {
      started.current = true;
      void genStart(id).then(load);
    }
    // Stopped writers and retries are restarted by the server clock (every minute); the page only follows.
    if (o.status === "paid" || o.status === "generating" || o.status === "retry") {
      const tm = window.setTimeout(() => void load(), o.status === "retry" ? 15000 : 4000);
      return () => window.clearTimeout(tm);
    }
  }, [o, id, load]);

  const ink = app ? "text-[color:var(--app-ink)]" : "text-ink";
  const mute = app ? "text-[color:var(--app-ink)]/60" : "text-muted";
  const btn = app ? "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-[11px] tracking-[0.16em] uppercase" : "inline-flex min-h-11 items-center justify-center gap-2 border border-hairline px-4 text-[11px] tracking-[0.18em] uppercase hover:border-ink";
  if (!o && missing)
    return (
      <div className={cn("rounded-2xl border p-6 text-sm", app ? "border-white/10 text-[color:var(--app-ink)]/80" : "border-hairline text-muted")}>
        <p>{t("notFound")}</p>
        <button type="button" className={cn(btn, "mt-4")} onClick={() => { setMissing(false); void load(); }}><Icon name="arrow" className="h-4 w-4" />{t("retry")}</button>
      </div>
    );
  if (!o)
    return (
      <div className="space-y-4" aria-busy>
        <div className={cn("h-40 animate-pulse rounded-2xl", app ? "bg-white/5" : "bg-ink/5")} />
        <div className={cn("h-4 w-2/3 animate-pulse rounded", app ? "bg-white/5" : "bg-ink/5")} />
        <div className={cn("h-4 w-1/2 animate-pulse rounded", app ? "bg-white/5" : "bg-ink/5")} />
      </div>
    );
  const name = String(o.gift?.to || "");
  // The plate behind the texts: the colour of Admin › Look at its % (the app's own dark colour by default in the app).
  // With the default colour the plate follows the theme (light / dark); a colour chosen in the admin is used as it is.
  const plateCustom = !!look?.plateColor && look.plateColor !== "#FBF6EE";
  const plateBg = `color-mix(in srgb, var(--plate) ${look?.plateAlpha ?? 86}%, transparent)`;
  return (
    <article className="space-y-6">
      <header style={plateCustom ? ({ ["--plate" as string]: look!.plateColor } as React.CSSProperties) : undefined} className={cn("relative isolate overflow-hidden rounded-2xl p-6 sm:p-8", !plateCustom && (app ? "[--plate:#1A1220]" : "[--plate:#FBF6EE] dark:[--plate:#1C1424]"), app ? "border border-[color:var(--app-gold)]/35 bg-[linear-gradient(150deg,rgb(var(--app-tint)/.4),rgb(var(--app-deep)/.8))]" : "border border-hairline bg-[linear-gradient(160deg,#fbf6ee,#f3e8f3)] dark:bg-[linear-gradient(160deg,#1c1424,#120d1a)]")}>
        {/* Admin › Reports › Look › «image» (everything editable there): the report's picture behind the header, fading
            from the top down; the House of Venus logo; the texts on a plate in the colour and % chosen, so they always read. */}
        {pic && (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pic} alt="" className="h-full w-full object-cover" style={{ opacity: (look?.headerPic ?? 35) / 100, ...(look?.headerFade !== false ? { maskImage: "linear-gradient(to bottom, #000 0%, #000 25%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, #000 0%, #000 25%, transparent 100%)" } : {}) }} />
          </div>
        )}
        {pic && look?.headerLogo !== false && (
          <div className={cn("mb-5 flex", look?.logoAlign === "left" ? "justify-start" : look?.logoAlign === "right" ? "justify-end" : "justify-center", !look?.logoColor && (app ? "text-[#E6CB91]" : "text-ink"))} style={look?.logoColor ? { color: look.logoColor } : undefined}>
            <span className="rounded-full px-5 py-2" style={look?.plate !== false ? { background: plateBg } : undefined}><Logo className="h-8 w-auto sm:h-10" /></span>
          </div>
        )}
        <div
          className={cn(pic && look?.plate !== false && "rounded-xl px-5 py-4 shadow-[0_10px_30px_-18px_rgba(0,0,0,.5)] backdrop-blur-[2px]", pic && "w-fit max-w-full", pic && look?.textAlign === "center" && "mx-auto text-center", pic && look?.textAlign === "right" && "ml-auto text-right")}
          style={pic && look?.plate !== false ? { background: plateBg } : undefined}
        >
        <p className="text-[10px] tracking-[0.28em] text-[#C6A15B] uppercase" style={pic && look?.kickerColor ? { color: look.kickerColor } : undefined}>{kicker} · #{o.number}{o.is_test ? ` · ${t("test")}` : ""}</p>
        {(() => { const tt = splitTitle(o.title || kicker); return (
          <h1 className={cn("mt-2", ink)} style={pic && look?.titleColor ? { color: look.titleColor } : undefined}>
            <span className="block font-display text-[clamp(1.8rem,4.5vw,2.8rem)] leading-[1.05]">{tt.title}</span>
            {tt.name && <span className="mt-1.5 block font-display text-[clamp(1.15rem,2.6vw,1.6rem)] leading-tight text-[#8A6A33] italic dark:text-[#e6c98c]">{tt.name}</span>}
          </h1>
        ); })()}
        </div>
        {name && <p className={cn("mt-2 text-sm", mute)}><Icon name="gift" className="mr-1 inline h-4 w-4 text-[#C6A15B]" />{t("forGift", { n: name })}</p>}
        <p className={cn("mt-3 inline-flex rounded-full px-3 py-1 text-[11px] tracking-[0.14em] uppercase", o.status === "ready" ? "bg-[#C6A15B]/20 text-[#8A6A33] dark:text-[#e6c98c]" : "bg-current/10", app && "text-[color:var(--app-ink)]")}>{t(`st.${o.status}` as "st.ready")}</p>
      </header>

      {(o.status === "paid" || o.status === "generating") && (
        <div className="space-y-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-current/10"><div className="h-full w-1/3 animate-[hov-deep_1.6s_ease-in-out_infinite] rounded-full bg-[#C6A15B]" /></div>
          <p className={cn("text-sm leading-relaxed", mute)}>{t("writing", { min: eta?.[0] ?? 3, max: eta?.[1] ?? 10 })}</p>
        </div>
      )}
      {o.status === "retry" && (
        <div className="space-y-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-current/10"><div className="h-full w-1/4 animate-[hov-deep_2.6s_ease-in-out_infinite] rounded-full bg-[#C6A15B]/70" /></div>
          <p className={cn("text-sm leading-relaxed", ink)}>{t("retrying")}</p>
          {o.next_at && new Date(o.next_at).getTime() > Date.now() && <p className={cn("text-xs", mute)}>{t("nextTry", { t: new Date(o.next_at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) })}</p>}
        </div>
      )}
      {o.status === "failed" && (
        <div className="space-y-3">
          <p className={cn("text-sm leading-relaxed", ink)}>{o.refund_due ? t("refundDue") : t("failedFinal")}</p>
        </div>
      )}
      {o.status === "refunded" && (
        <p className={cn("text-sm leading-relaxed", ink)}>{o.method === "credits" ? t("refundedVp", { n: o.credits }) : o.method === "premium" ? t("refundedPremium") : t("refundedMoney")}</p>
      )}
      {o.status === "pending" && <p className={cn("text-sm", mute)}>{t("pay")}</p>}

      {o.status === "ready" && o.body && (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} disabled={pdfBusy} onClick={async () => { setPdfBusy(true); try { await reportPdf(o, kicker, locale, banner, signs, look, look?.inText === false ? [] : pics); } finally { setPdfBusy(false); } }}><Icon name="upload" className="h-4 w-4 rotate-180" />{pdfBusy ? "…" : t("pdf")}</button>
            <button type="button" className={btn} disabled={pdfBusy} onClick={async () => {
              // «Print»: the same pages as the PDF (cover, every fact, the cards, the pictures), opened to print; the plain
              // text print stays as a fallback when the PDF cannot be made.
              setPdfBusy(true);
              const w = window.open("", "_blank");
              if (w) w.document.write(`<p style="font:14px sans-serif;padding:24px">…</p>`);
              try { await reportPdf(o, kicker, locale, banner, signs, look, look?.inText === false ? [] : pics, w ?? true); }
              catch { w?.close(); printReport(o.title || kicker, cleanReport(o.body!), kicker, new Date(o.ready_at ?? o.created_at).toLocaleDateString(locale)); }
              finally { setPdfBusy(false); }
            }}><Icon name="journal" className="h-4 w-4" />{t("print")}</button>
            <button type="button" className={btn} onClick={() => downloadText(`${o.title ?? kicker}\n\n${cleanReport(o.body!)}`, `house-of-venus-${o.number}`)}><Icon name="journal" className="h-4 w-4" />TXT</button>
            <button type="button" className={btn} onClick={async () => { await navigator.clipboard.writeText(`${o.title}\n\n${o.body}`); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }}><Icon name="check" className="h-4 w-4" />{copied ? t("copied") : t("copy")}</button>
            {typeof navigator !== "undefined" && "share" in navigator && <button type="button" className={btn} onClick={() => void navigator.share({ title: o.title ?? "", text: o.body!.slice(0, 600) }).catch(() => {})}><Icon name="social" className="h-4 w-4" />{t("share")}</button>}
          </div>
          {aiLabel && <p className={cn("mb-5 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[12px] leading-snug", app ? "border-[color:var(--app-ink)]/15 text-[color:var(--app-ink)]/70" : "border-hairline text-muted")}><Icon name="star" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" /><span>{tl("aiLong")} <Link href="/ai" className="underline underline-offset-2 hover:text-gold">{tl("aiMore")}</Link></span></p>}
          {(() => { const v = reportVisuals(o, locale, signs, kicker, look); return (
            <>
              <Curtain id={o.id} on={curtain} title={splitTitle(o.title || kicker).title} kicker={kicker} locale={locale} />
              <ReportHero banner={v.banner ? (banner ?? "") : null} kicker={kicker} facts={v.facts} cards={v.cards} app={app} />
              {v.images.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{v.images.map((im) => <figure key={im.url}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={im.url} alt={im.caption ?? ""} className="w-full rounded-xl object-cover" />{im.caption && <figcaption className="mt-1 text-center text-xs opacity-60">{im.caption}</figcaption>}</figure>)}</div>}
            </>
          ); })()}
          {(() => { const v = reportVisuals(o, locale, signs, kicker, look); return (
            <>
              {listen && <ReportListen blocks={splitBlocks(o.body)} lang={o.lang || locale} app={app} />}
              <ReportToc text={o.body} app={app} label={t("toc")} />
              <AskScope order={o.id} cost={askCost} on={asks && !!user && (o as { user_id?: string | null }).user_id === user.id}><ReportBody ask={asks} text={o.body} app={app} pics={look?.inText === false || (o.layout as { inText?: boolean } | null)?.inText === false ? [] : pics} middle={v.chart ? <ReportChart svg={v.chart.svg} caption={v.chart.caption} /> : undefined} explain={look?.explain === false ? undefined : (part) => genExplain(o.id, part)} explainL={{ btn: t("explain"), busy: t("explainBusy"), fail: t("explainFail"), limit: t("explainLimit"), close: t("explainClose") }} /></AskScope>
              {v.banner && <ReportClosing banner={banner ?? null} />}
              {o.method === "free" && !app && (
                <div className="mt-8 rounded-2xl border border-gold/40 p-6 text-center">
                  <p className="text-[10px] tracking-[0.3em] text-gold uppercase">{t("leadKicker")}</p>
                  <p className="mt-2 font-display text-2xl">{t("leadTitle")}</p>
                  <p className="mx-auto mt-2 max-w-md text-sm text-muted">{t("leadText")}</p>
                  <div className="mx-auto mt-4 max-w-md"><NewsletterForm /></div>
                </div>
              )}
            </>
          ); })()}
          {print && !!user && (o as { user_id?: string | null }).user_id === user.id && <PrintAsk order={o.id} number={o.number} title={splitTitle(o.title || kicker).title} />}
          <Review id={o.id} app={app} />
        </>
      )}
    </article>
  );
}

function Review({ id, app }: { id: string; app: boolean }) {
  const t = useTranslations("Reports.review");
  const [stars, setStars] = useState(5);
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [done, setDone] = useState(false);
  const field = app ? "w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2.5 text-sm" : "w-full border border-hairline bg-bg px-3 py-2.5 text-sm";
  if (done) return <p className="rounded-xl border border-[#C6A15B]/40 p-4 text-sm">{t("thanks")}</p>;
  return (
    <section className={cn("mt-10 space-y-3 rounded-2xl p-5", app ? "border border-white/10" : "border border-hairline")}>
      <p className="font-display text-xl">{t("title")}</p>
      <div className="flex gap-1" role="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n}`} onClick={() => setStars(n)} className="flex h-10 w-10 items-center justify-center"><Icon name="star" className={cn("h-6 w-6", n <= stars ? "text-[#C6A15B]" : "opacity-25")} /></button>
        ))}
      </div>
      <textarea rows={3} placeholder={t("body")} value={body} onChange={(e) => setBody(e.target.value.slice(0, 1500))} className={field} />
      <input placeholder={t("name")} value={name} onChange={(e) => setName(e.target.value.slice(0, 60))} className={field} />
      <button type="button" onClick={async () => { const { error } = await supabaseBrowser().rpc("gen_review", { p_order: id, p_stars: stars, p_body: body, p_name: name }); if (!error) setDone(true); }} className={app ? "inline-flex min-h-11 items-center rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-5 text-[11px] tracking-[0.18em] text-[#1A0410] uppercase" : "inline-flex min-h-11 items-center bg-ink px-5 text-[11px] tracking-[0.2em] text-bg uppercase hover:bg-plum"}>{t("send")}</button>
    </section>
  );
}

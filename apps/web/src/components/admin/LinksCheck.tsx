"use client";
// Admin › Today › Links and speed (D54): what the weekly walk through the site found, «Check now», and «Fix it».
import { useFormatter, useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { fixLink } from "@/lib/actions/admin-log";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type Src = { page: string; text: string };
export type LinkFinding = { k: "dead" | "slow" | "heavy" | "out"; url: string; status?: number; ms?: number; kb?: number; from: Src[]; guess?: string };
export type LinkRun = { id: number; started_at: string; done_at: string | null; pages: number; total: number; dead: number; slow: number; results: LinkFinding[] | null };
const T = {
  pl: { good: "Wszystkie linki działają", bad: "Do poprawienia: {n}", never: "Jeszcze żadnego przejścia po stronie. Pierwsze w poniedziałek w nocy albo teraz.", go: "Sprawdź teraz", run: "Sprawdzam: {a} z {b} stron", last: "Ostatnie przejście", pages: "sprawdzone adresy: {n}", wait: "Sprawdzanie już trwa.", missing: "Potrzebna jest najpierw aktualizacja bazy danych.", err: "Nie udało się. Spróbuj ponownie.", off: "Cotygodniowa kontrola jest wyłączona w Opcjach.",
    dead: "Adresy, których nie ma", out: "Zerwane linki do innych stron", slow: "Wolne strony", heavy: "Bardzo duże strony", seen: "Link jest na stronie", more: "i jeszcze {n}", open: "Otwórz", fix: "Napraw", to: "Właściwy adres", count: "Zapisany w treściach: {n}", code: "Tego adresu nie ma w tekstach panelu: jest w kodzie strony. Skopiuj go i wyślij Claude.", put: "Zamień wszędzie", drop: "Usuń link, zostaw słowa", copy: "Kopiuj", copied: "Skopiowano", done: "Poprawione miejsca: {n}. Znajdziesz je w historii zmian.", none: "Nic się nie zmieniło.", badTo: "Adres musi zaczynać się od / albo https://", close: "Zamknij", secs: "s", slowH: "Każda została otwarta dwa razy: liczy się tylko, gdy dwa razy była wolna. Najczęściej pomaga lżejsze zdjęcie (Media › Optymalizacja).", tbl: { articles: "wpisy", site_pages: "strony", site_content: "treści", site_settings: "ustawienia i menu", site_messages: "teksty" } },
  en: { good: "Every link works", bad: "To put right: {n}", never: "No walk through the site yet. The first is on Monday night, or now.", go: "Check now", run: "Checking: {a} of {b} pages", last: "Last walk", pages: "addresses opened: {n}", wait: "A check is already running.", missing: "The database has to be updated first.", err: "It did not work. Try again.", off: "The weekly check is switched off in Options.",
    dead: "Addresses that do not exist", out: "Broken links to other sites", slow: "Slow pages", heavy: "Very large pages", seen: "The link is on", more: "and {n} more", open: "Open", fix: "Fix it", to: "The right address", count: "Written in the contents: {n}", code: "This address is not in the texts of the dashboard: it is in the code of the site. Copy it and send it to Claude.", put: "Replace everywhere", drop: "Take the link away, keep the words", copy: "Copy", copied: "Copied", done: "Places put right: {n}. You find them in the history of the changes.", none: "Nothing changed.", badTo: "The address starts with / or https://", close: "Close", secs: "s", slowH: "Each one was opened twice: it counts only when it was slow both times. A lighter picture helps most of the time (Media › Optimise).", tbl: { articles: "posts", site_pages: "pages", site_content: "contents", site_settings: "settings and menus", site_messages: "texts" } },
  it: { good: "Tutti i link funzionano", bad: "Da sistemare: {n}", never: "Ancora nessun giro del sito. Il primo è lunedì notte, o adesso.", go: "Controlla adesso", run: "Controllo: {a} pagine su {b}", last: "Ultimo giro", pages: "indirizzi aperti: {n}", wait: "Un controllo è già in corso.", missing: "Serve prima l'aggiornamento del database.", err: "Non è riuscito. Riprova.", off: "Il controllo settimanale è spento nelle Opzioni.",
    dead: "Indirizzi che non esistono", out: "Link rotti verso altri siti", slow: "Pagine lente", heavy: "Pagine molto pesanti", seen: "Il link sta in", more: "e altre {n}", open: "Apri", fix: "Sistema", to: "L'indirizzo giusto", count: "Scritto nei contenuti: {n}", code: "Questo indirizzo non è nei testi del pannello: sta nel codice del sito. Copialo e mandalo a Claude.", put: "Sostituisci ovunque", drop: "Togli il link, lascia le parole", copy: "Copia", copied: "Copiato", done: "Punti sistemati: {n}. Li ritrovi nello storico delle modifiche.", none: "Non è cambiato niente.", badTo: "L'indirizzo comincia con / oppure https://", close: "Chiudi", secs: "s", slowH: "Ognuna è stata aperta due volte: conta solo se era lenta tutte e due. Quasi sempre basta una foto più leggera (Media › Ottimizza).", tbl: { articles: "articoli", site_pages: "pagine", site_content: "contenuti", site_settings: "impostazioni e menu", site_messages: "testi" } },
};
const say = (s: string, v: Record<string, number>) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k] ?? ""));

export function LinksCheck({ rows, on, missing }: { rows: LinkRun[]; on: boolean; missing: boolean }) {
  const loc = useLocale() as keyof typeof T, t = T[loc] ?? T.en, f = useFormatter(), toast = useToast(), router = useRouter();
  const [busy, setBusy] = useState(false), [fix, setFix] = useState<{ url: string; to: string; n: number | null; where: Record<string, number> } | null>(null), [gone, setGone] = useState<string[]>([]);
  const running = rows.find((r) => !r.done_at && Date.now() - Date.parse(r.started_at) < 30 * 60_000), last = rows.find((r) => r.done_at) ?? null, list = (last?.results ?? []).filter((x) => !gone.includes(x.url));
  useEffect(() => { if (!running) return; const id = setInterval(() => router.refresh(), 6000); return () => clearInterval(id); }, [running, router]);
  const bad = list.filter((x) => x.k === "dead" || x.k === "out").length, away = (u: string) => (u.startsWith("/") ? (/^\/(pl|en|it)(\/|$)/.test(u) ? u : `/${loc}${u}`) : u);

  const go = async () => {
    setBusy(true);
    try {
      const { data } = await supabaseBrowser().auth.getSession();
      const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-links`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${data.session?.access_token ?? ""}` }, body: JSON.stringify({ op: "start" }) });
      if (!r.ok) toast(r.status === 409 ? t.wait : t.err, "error"); else router.refresh();
    } catch { toast(t.err, "error"); }
    setBusy(false);
  };
  const start = async (x: LinkFinding) => {
    setFix({ url: x.url, to: x.guess ?? "", n: null, where: {} });
    const r = await fixLink(x.url, null);
    if (!r.ok) { setFix(null); toast(r.error === "missing" ? t.missing : t.err, "error"); return; }
    setFix((o) => (o?.url === x.url ? { ...o, n: r.n, where: r.where } : o));
  };
  const put = async (to: string) => {
    if (!fix) return;
    if (to && !/^(\/|https:\/\/)\S*$/.test(to)) return toast(t.badTo, "error");
    setBusy(true); const r = await fixLink(fix.url, to); setBusy(false);
    if (!r.ok) return toast(t.err, "error");
    toast(r.n ? say(t.done, { n: r.n }) : t.none, r.n ? undefined : "error");
    if (r.n) { setGone((g) => [...g, fix.url]); setFix(null); }
  };
  const item = (x: LinkFinding) => {
    const mine = fix?.url === x.url, link = x.k === "dead" || x.k === "out";
    return (
      <li key={x.k + x.url} className="py-4">
        <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-2">
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-[15px] leading-snug font-medium break-all">{x.url}{x.k === "slow" && x.ms ? <span className="font-normal opacity-60"> · {f.number(x.ms / 1000, { maximumFractionDigits: 1 })} {t.secs}</span> : null}{x.k === "heavy" && x.kb ? <span className="font-normal opacity-60"> · {f.number(x.kb / 1024, { maximumFractionDigits: 1 })} MB</span> : null}</p>
            {link && x.from.length > 0 && <p className="mt-1 text-[14px] leading-relaxed break-words text-black/65 dark:text-white/65">{t.seen} {x.from.slice(0, 3).map((s, i) => <span key={s.page}>{i > 0 && ", "}<a href={away(s.page)} target="_blank" rel="noopener" className="underline underline-offset-4">{s.page}</a>{s.text && s.text !== "sitemap" ? ` («${s.text}»)` : ""}</span>)}{x.from.length > 3 ? ` ${say(t.more, { n: x.from.length - 3 })}` : ""}</p>}
          </div>
          <div className="flex shrink-0 gap-2"><a href={away(x.url)} target="_blank" rel="noopener" className={cn(btnGhost, "h-11")}>{t.open}</a>{link && !mine && <button type="button" onClick={() => void start(x)} className={cn(btnPrimary, "h-11")}>{t.fix}</button>}</div>
        </div>
        {mine && (
          <div className="mt-4 rounded-lg bg-black/[0.03] p-4 dark:bg-white/[0.04]">
            {fix.n === null ? <p className="text-[15px]">…</p> : fix.n === 0 ? (
              <><p className="max-w-2xl text-[15px] leading-relaxed">{t.code}</p><div className="mt-3 flex gap-2"><button type="button" onClick={() => { void navigator.clipboard.writeText(`${x.url} ← ${x.from.map((s) => `${s.page} «${s.text}»`).join(", ")}`).then(() => toast(t.copied)); }} className={cn(btnPrimary, "h-11")}>{t.copy}</button><button type="button" onClick={() => setFix(null)} className={cn(btnGhost, "h-11")}>{t.close}</button></div></>
            ) : (
              <>
                <p className="text-[15px]">{say(t.count, { n: fix.n })} ({Object.keys(fix.where).map((k) => t.tbl[k as "articles"] ?? k).join(", ")})</p>
                <label className="mt-3 block text-sm">{t.to}<input value={fix.to} onChange={(e) => setFix({ ...fix, to: e.target.value })} className={cn(inputClass, "mt-1.5 h-12")} /></label>
                <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy || !fix.to.trim() || fix.to.trim() === fix.url} onClick={() => void put(fix.to.trim())} className={cn(btnPrimary, "h-11")}>{t.put}</button><button type="button" disabled={busy} onClick={() => void put("")} className={cn(btnGhost, "h-11")}>{t.drop}</button><button type="button" onClick={() => setFix(null)} className={cn(btnGhost, "h-11")}>{t.close}</button></div>
              </>
            )}
          </div>
        )}
      </li>
    );
  };
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div className="min-w-0 flex-1 basis-56">
            <p role="status" className="flex items-center gap-4 font-display text-2xl leading-tight md:text-3xl"><span aria-hidden className={cn("h-5 w-5 shrink-0 rounded-full", running ? "animate-pulse bg-[#C6A15B]" : !last ? "bg-black/20 dark:bg-white/25" : bad ? "bg-red-500" : "bg-emerald-500")} />{missing ? t.missing : running ? say(t.run, { a: running.pages, b: Math.max(running.pages, running.total) }) : !last ? t.never : bad ? say(t.bad, { n: bad }) : t.good}</p>
            {last && <p className="mt-2 text-sm text-black/60 dark:text-white/60">{t.last}: {f.dateTime(new Date(last.done_at!), { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}, {say(t.pages, { n: last.pages })}</p>}
            {!on && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">{t.off}</p>}
          </div>
          <button type="button" disabled={busy || !!running || missing} onClick={() => void go()} className={cn(btnPrimary, "!h-12")}>{t.go}</button>
        </div>
      </Card>
      {(["dead", "out", "slow", "heavy"] as const).map((k) => { const xs = list.filter((x) => x.k === k); return xs.length ? <Card key={k} title={`${t[k]} · ${xs.length}`}>{k === "slow" && <p className="-mt-1 mb-2 max-w-3xl text-[14px] leading-relaxed text-black/60 dark:text-white/60">{t.slowH}</p>}<ul className="-my-2 divide-y divide-black/[0.06] dark:divide-white/10">{xs.slice(0, 80).map(item)}</ul></Card> : null; })}
    </div>
  );
}

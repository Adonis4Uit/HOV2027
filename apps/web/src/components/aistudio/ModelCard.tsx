"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * Detailed card of one AI model, opened from any ModelChip (button "i") anywhere in the dashboard:
 * who serves it, who made it, how it is paid (free / included in a subscription / paid per token), the live list price,
 * the real cost and the hypothetical cost of our use, tokens in and out, speed, errors. Data: hov-ai op "modelInfo".
 */
import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { aiModelInfo, type ModelInfo } from "@/lib/ai-client";
import { favicon, modelSource } from "@/lib/ai-settings";

export const MODEL_EVENT = "hov:model";
/** Opens the card of a model (any component can call it). */
export function openModelCard(id: string) {
  window.dispatchEvent(new CustomEvent(MODEL_EVENT, { detail: id }));
}

const T = {
  en: {
    title: "Model card", provider: "Served by", maker: "Made by", model: "Model", billing: "How it is paid", free: "Free (no cost)", sub: "Included in your subscription", paid: "Paid per token",
    listPrice: "List price", perM: "per million tokens", input: "input", output: "output", noPrice: "No list price found for this model.", priceSrc: "Price from",
    ctx: "Context", maxOut: "Longest answer", vision: "Sees images", reasoning: "Reasoning", openW: "Open weights", yes: "yes", no: "no", tokens: "tokens",
    usage: "Our use", days: "last {n} days", calls: "calls", answered: "answered", tin: "tokens in", tout: "tokens out", real: "Real cost", est: "Hypothetical cost (at list price)",
    saved: "Saved thanks to free use or subscription", avg: "average time", last: "last use", realModels: "Model that answered", errors: "Last errors", keys: "Keys found", nokey: "no key needed",
    subNote: "Monthly fee counted apart: {plan} · ${usd}/month.", desc: "Description", close: "Close", loading: "Loading…", failed: "Could not load the card", site: "Open the provider site",
    howReal: "Real cost = the charge the provider reported for each call (NanoGPT and OpenRouter send it), otherwise tokens × list price. Free services and models included in a subscription cost 0 per call.",
  },
  it: {
    title: "Scheda del modello", provider: "Servito da", maker: "Creato da", model: "Modello", billing: "Come si paga", free: "Gratuito (nessun costo)", sub: "Incluso nel tuo abbonamento", paid: "A pagamento per token",
    listPrice: "Prezzo di listino", perM: "per milione di token", input: "entrata", output: "uscita", noPrice: "Nessun prezzo di listino trovato per questo modello.", priceSrc: "Prezzo da",
    ctx: "Contesto", maxOut: "Risposta più lunga", vision: "Vede le immagini", reasoning: "Ragionamento", openW: "Pesi aperti", yes: "sì", no: "no", tokens: "token",
    usage: "Il nostro uso", days: "ultimi {n} giorni", calls: "chiamate", answered: "con risposta", tin: "token in entrata", tout: "token in uscita", real: "Costo reale", est: "Costo ipotetico (a prezzo di listino)",
    saved: "Risparmiato grazie a uso gratuito o abbonamento", avg: "tempo medio", last: "ultimo uso", realModels: "Modello che ha risposto", errors: "Ultimi errori", keys: "Chiavi trovate", nokey: "nessuna chiave necessaria",
    subNote: "Canone mensile contato a parte: {plan} · ${usd}/mese.", desc: "Descrizione", close: "Chiudi", loading: "Carico…", failed: "Impossibile caricare la scheda", site: "Apri il sito del servizio",
    howReal: "Costo reale = l'addebito che il servizio ha comunicato per ogni chiamata (NanoGPT e OpenRouter lo inviano), altrimenti token × prezzo di listino. I servizi gratuiti e i modelli inclusi in un abbonamento costano 0 a chiamata.",
  },
  pl: {
    title: "Karta modelu", provider: "Dostawca", maker: "Twórca", model: "Model", billing: "Jak się płaci", free: "Darmowy (bez kosztów)", sub: "W ramach Twojej subskrypcji", paid: "Płatny za tokeny",
    listPrice: "Cena katalogowa", perM: "za milion tokenów", input: "wejście", output: "wyjście", noPrice: "Brak ceny katalogowej dla tego modelu.", priceSrc: "Cena z",
    ctx: "Kontekst", maxOut: "Najdłuższa odpowiedź", vision: "Widzi obrazy", reasoning: "Rozumowanie", openW: "Otwarte wagi", yes: "tak", no: "nie", tokens: "tokenów",
    usage: "Nasze użycie", days: "ostatnie {n} dni", calls: "wywołań", answered: "z odpowiedzią", tin: "tokeny wejściowe", tout: "tokeny wyjściowe", real: "Koszt rzeczywisty", est: "Koszt hipotetyczny (wg cennika)",
    saved: "Zaoszczędzone dzięki darmowym usługom lub subskrypcji", avg: "średni czas", last: "ostatnie użycie", realModels: "Model, który odpowiedział", errors: "Ostatnie błędy", keys: "Znalezione klucze", nokey: "klucz niepotrzebny",
    subNote: "Opłata miesięczna liczona osobno: {plan} · ${usd}/mies.", desc: "Opis", close: "Zamknij", loading: "Ładowanie…", failed: "Nie udało się wczytać karty", site: "Otwórz stronę dostawcy",
    howReal: "Koszt rzeczywisty = opłata zgłoszona przez dostawcę dla każdego wywołania (NanoGPT i OpenRouter ją wysyłają), w innym wypadku tokeny × cena katalogowa. Usługi darmowe i modele w subskrypcji kosztują 0 za wywołanie.",
  },
};

export const usd = (n: number | null | undefined) => (n == null ? "—" : n === 0 ? "$0" : n < 0.01 ? `$${n.toFixed(5)}` : `$${n.toFixed(n < 1 ? 4 : 2)}`);
const num = (n: number) => n.toLocaleString();
export const BILL_CLS: Record<string, string> = {
  free: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  sub: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200",
  paid: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
};

/** Mounted once (in AdminShell and in AI Venus Studio): listens for openModelCard() and shows the card. */
export function ModelCardHost() {
  const locale = useLocale();
  const t = T[(locale as keyof typeof T)] ?? T.en;
  const [id, setId] = useState<string | null>(null);
  const [days, setDays] = useState(30);
  const [info, setInfo] = useState<ModelInfo | { ok: false; error: string } | null>(null);

  useEffect(() => {
    const on = (e: Event) => { setId(String((e as CustomEvent).detail ?? "")); setInfo(null); };
    window.addEventListener(MODEL_EVENT, on);
    return () => window.removeEventListener(MODEL_EVENT, on);
  }, []);
  useEffect(() => {
    if (!id) return;
    setInfo(null);
    void aiModelInfo(id, days).then(setInfo);
  }, [id, days]);
  useEffect(() => {
    if (!id) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setId(null);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [id]);
  if (!id) return null;

  const s = modelSource(id);
  const ok = info && info.ok ? info : null;
  const st = ok?.stats;
  const row = (k: string, v: React.ReactNode) => (
    <div className="flex items-start justify-between gap-3 border-b border-black/[0.05] py-2 last:border-0 dark:border-white/10">
      <dt className="shrink-0 text-xs text-black/55 dark:text-white/55">{k}</dt>
      <dd className="min-w-0 text-right text-sm break-words">{v}</dd>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={() => setId(null)}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl dark:bg-[#17131c] dark:text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] tracking-[0.18em] text-[#B08D57] uppercase">{t.title}</p>
            <h2 className="mt-1 font-mono text-base break-all">{s.model}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
              {s.host && <img src={favicon(s.host)} alt="" className="h-4 w-4 rounded-sm" />}
              <span className="rounded bg-black/[0.06] px-1.5 py-0.5 dark:bg-white/10">{s.provider}</span>
              {s.maker && <span className="text-black/55 dark:text-white/55">{s.maker}</span>}
              {ok && <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${BILL_CLS[ok.billing]}`}>{t[ok.billing]}</span>}
              {s.uncensored && <span className="rounded bg-rose-100 px-1 text-[10px] font-semibold text-rose-800 dark:bg-rose-500/20 dark:text-rose-200">18+</span>}
            </div>
          </div>
          <button type="button" onClick={() => setId(null)} className="h-9 shrink-0 rounded-full border border-black/10 px-3 text-sm dark:border-white/15">{t.close}</button>
        </div>

        {!info && <p className="mt-6 text-sm text-black/55 dark:text-white/55">{t.loading}</p>}
        {info && !info.ok && <p className="mt-6 text-sm text-red-700 dark:text-red-300">{t.failed} ({info.error})</p>}
        {ok && (
          <>
            <dl className="mt-5">
              {row(t.provider, <>{ok.providerName}{ok.site && <> · <a href={ok.site} target="_blank" rel="noreferrer" className="underline">{t.site} ↗</a></>}</>)}
              {row(t.maker, ok.price?.maker || s.maker || "—")}
              {row(t.billing, <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${BILL_CLS[ok.billing]}`}>{t[ok.billing]}</span>)}
              {ok.sub && ok.billing === "sub" && row("", <span className="text-xs text-black/60 dark:text-white/60">{t.subNote.replace("{plan}", ok.sub.plan).replace("{usd}", String(ok.sub.usd))}</span>)}
              {row(t.listPrice, ok.price ? <><b>${ok.price.in.toFixed(3)}</b> {t.input} · <b>${ok.price.out.toFixed(3)}</b> {t.output} <span className="text-xs text-black/50 dark:text-white/50">{t.perM}</span></> : <span className="text-xs text-black/55 dark:text-white/55">{t.noPrice}</span>)}
              {ok.price && row(t.priceSrc, <span className="text-xs">{ok.price.src}</span>)}
              {ok.price?.ctx != null && row(t.ctx, `${num(ok.price.ctx)} ${t.tokens}`)}
              {ok.price?.maxOut != null && row(t.maxOut, `${num(ok.price.maxOut)} ${t.tokens}`)}
              {ok.price && row(t.vision, ok.price.vision ? t.yes : t.no)}
              {ok.price && row(t.reasoning, ok.price.reasoning ? t.yes : t.no)}
              {ok.price?.openWeights != null && row(t.openW, ok.price.openWeights ? t.yes : t.no)}
              {row(t.keys, ok.keys.length ? <span className="font-mono text-xs">{ok.keys.join(", ")}</span> : t.nokey)}
            </dl>

            <div className="mt-5 rounded-xl border border-black/[0.08] p-4 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] tracking-[0.18em] text-black/50 uppercase dark:text-white/50">{t.usage} · {t.days.replace("{n}", String(days))}</p>
                <span className="flex gap-1">{[1, 7, 30, 90].map((d) => <button key={d} type="button" onClick={() => setDays(d)} className={`h-7 rounded-full px-2.5 text-xs ${d === days ? "bg-[#B08D57] text-white" : "border border-black/10 dark:border-white/15"}`}>{d}d</button>)}</span>
              </div>
              {st && (
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  <Stat k={t.calls} v={num(st.calls)} sub={`${st.calls ? Math.round((st.ok / st.calls) * 100) : 0}% ${t.answered}`} />
                  <Stat k={t.tin} v={num(st.tin)} />
                  <Stat k={t.tout} v={num(st.tout)} />
                  <Stat k={t.real} v={usd(st.real)} strong />
                  <Stat k={t.est} v={usd(st.est)} />
                  <Stat k={t.saved} v={usd(Math.max(0, st.est - st.real))} />
                  <Stat k={t.avg} v={st.ms ? `${(st.ms / 1000).toFixed(1)} s` : "—"} />
                  <Stat k={t.last} v={st.last ? new Date(st.last).toLocaleString(locale) : "—"} />
                </div>
              )}
              {st?.realModels.length ? <p className="mt-3 text-xs text-black/60 dark:text-white/60">{t.realModels}: <span className="font-mono break-all">{st.realModels.join(" · ")}</span></p> : null}
              {st?.errors.length ? (
                <div className="mt-3">
                  <p className="text-xs font-medium">{t.errors}</p>
                  <ul className="mt-1 space-y-1 text-xs text-red-700 dark:text-red-300">{st.errors.map((e, i) => <li key={i} className="break-words">{new Date(e.at).toLocaleString(locale)} · {e.error}</li>)}</ul>
                </div>
              ) : null}
            </div>
            {ok.price?.desc && <details className="mt-4 text-sm"><summary className="cursor-pointer text-black/60 dark:text-white/60">{t.desc}</summary><p className="mt-2 leading-relaxed text-black/70 dark:text-white/70">{ok.price.desc}</p></details>}
            <p className="mt-4 text-[11px] leading-relaxed text-black/50 dark:text-white/50">{t.howReal}</p>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ k, v, sub, strong }: { k: string; v: string; sub?: string; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] leading-tight text-black/50 dark:text-white/50">{k}</p>
      <p className={`mt-0.5 break-words ${strong ? "font-semibold" : ""}`}>{v}</p>
      {sub && <p className="text-[11px] text-black/45 dark:text-white/45">{sub}</p>}
    </div>
  );
}

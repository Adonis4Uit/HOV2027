"use client";
// Market mode (idea 49 of N48, switch «marketMode»): read the QR on the label, write the price agreed, done: the piece is gone from the site at once.
import { useFormatter, useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { marketSale, setOrderStatus } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { lightImg } from "@/lib/light-img";
import { useToast } from "./Toaster";
import { btnGhost } from "./ui";

export type MarketPiece = { id: string; slug: string; title: string; words: string; image: string | null; size: string; price: number; priceEur: number; was: number | null; status: string };
export type MarketSale = { id: string; number: number; title: string; total: number; currency: "PLN" | "EUR"; method: string; at: string; undone: boolean };
const METHODS = ["cash", "card", "blik", "transfer", "other"] as const;
type Method = (typeof METHODS)[number];
const T = {
  it: { scan: "Inquadra l'etichetta", stop: "Chiudi la fotocamera", aim: "Tieni il QR dentro il quadrato", find: "Oppure cerca per nome o taglia", none: "Nessun capo con questo nome.", price: "Prezzo concordato", listed: "In negozio", how: "Come ha pagato", m: { cash: "Contanti", card: "Carta", blik: "BLIK", transfer: "Bonifico", other: "Altro" }, mail: "Email della cliente (facoltativa)", note: "Nota (facoltativa)", sell: "Segna come venduto", back: "Scegli un altro capo", done: "Venduto. Sul sito non c'è più.", next: "Prossimo capo", today: "Vendute oggi", nothing: "Ancora nessuna vendita oggi.", undo: "Annulla", sure: "Sicura? Il capo torna in vendita", undone: "Annullata: il capo è di nuovo in vendita", gone: "Annullata", receipt: "Lo scontrino si fa a parte, come sempre.", noCam: "La fotocamera non si apre. Controlla il permesso nelle impostazioni del browser, oppure cerca il capo per nome.", other: "Questo QR non è di un nostro capo.", offline: "Non c'è rete: la vendita non è stata segnata. Riprova appena torna il segnale.", err: { already_sold: "Questo capo risulta già venduto.", reserved: "Una cliente lo ha prenotato sul sito in questo momento: non venderlo.", bad_price: "Scrivi il prezzo.", bad_email: "L'email non è scritta bene.", not_found: "Questo capo non c'è più.", forbidden: "Il tuo ruolo non può vendere.", x: "Non è riuscito. Riprova." } },
  en: { scan: "Point at the label", stop: "Close the camera", aim: "Keep the QR inside the square", find: "Or search by name or size", none: "No piece with this name.", price: "Price agreed", listed: "In the shop", how: "How she paid", m: { cash: "Cash", card: "Card", blik: "BLIK", transfer: "Transfer", other: "Other" }, mail: "Client's e-mail (optional)", note: "Note (optional)", sell: "Mark as sold", back: "Choose another piece", done: "Sold. It is no longer on the site.", next: "Next piece", today: "Sold today", nothing: "No sales yet today.", undo: "Undo", sure: "Sure? The piece goes back on sale", undone: "Undone: the piece is on sale again", gone: "Undone", receipt: "The receipt is made apart, as always.", noCam: "The camera does not open. Check the permission in the settings of the browser, or search the piece by name.", other: "This QR is not of one of our pieces.", offline: "No network: the sale has not been recorded. Try again as soon as the signal is back.", err: { already_sold: "This piece is already sold.", reserved: "A client has reserved it on the site right now: do not sell it.", bad_price: "Write the price.", bad_email: "The e-mail is not written correctly.", not_found: "This piece is not there any more.", forbidden: "Your role cannot sell.", x: "It did not work. Try again." } },
  pl: { scan: "Zeskanuj metkę", stop: "Zamknij aparat", aim: "Trzymaj kod QR w kwadracie", find: "Albo szukaj po nazwie lub rozmiarze", none: "Nie ma rzeczy o tej nazwie.", price: "Uzgodniona cena", listed: "W sklepie", how: "Jak zapłaciła", m: { cash: "Gotówka", card: "Karta", blik: "BLIK", transfer: "Przelew", other: "Inaczej" }, mail: "E-mail klientki (opcjonalnie)", note: "Notatka (opcjonalnie)", sell: "Oznacz jako sprzedane", back: "Wybierz inną rzecz", done: "Sprzedane. Na stronie już jej nie ma.", next: "Następna rzecz", today: "Sprzedane dziś", nothing: "Dziś jeszcze nic nie sprzedano.", undo: "Cofnij", sure: "Na pewno? Rzecz wróci do sprzedaży", undone: "Cofnięto: rzecz znów jest w sprzedaży", gone: "Cofnięte", receipt: "Paragon wystawiasz osobno, jak zawsze.", noCam: "Aparat się nie otwiera. Sprawdź uprawnienia w ustawieniach przeglądarki albo wyszukaj rzecz po nazwie.", other: "To nie jest kod QR naszej rzeczy.", offline: "Brak sieci: sprzedaż nie została zapisana. Spróbuj, gdy wróci zasięg.", err: { already_sold: "Ta rzecz jest już sprzedana.", reserved: "Klientka właśnie zarezerwowała ją na stronie: nie sprzedawaj.", bad_price: "Wpisz cenę.", bad_email: "E-mail jest niepoprawny.", not_found: "Tej rzeczy już nie ma.", forbidden: "Twoja rola nie może sprzedawać.", x: "Nie udało się. Spróbuj ponownie." } },
};
type Reader = (v: HTMLVideoElement) => Promise<string | null>;
/** The browser's own reader where there is one (Android), otherwise a small one of ours (iPhone, computers). */
async function reader(): Promise<Reader> {
  const BD = (window as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> }; getSupportedFormats?: () => Promise<string[]> } }).BarcodeDetector;
  const kinds: string[] = (await BD?.getSupportedFormats?.().catch(() => [])) ?? [];
  if (BD && kinds.includes("qr_code")) { const d = new BD({ formats: ["qr_code"] }); return async (v) => (await d.detect(v).catch(() => []))[0]?.rawValue ?? null; }
  const { default: jsQR } = await import("jsqr"), c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true })!;
  return async (v) => { const s = Math.min(v.videoWidth, v.videoHeight); if (!s) return null; const n = Math.min(480, s); c.width = n; c.height = n; x.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, n, n); return jsQR(x.getImageData(0, 0, n, n).data, n, n, { inversionAttempts: "dontInvert" })?.data ?? null; };
}

function Camera({ onCode, labels }: { onCode: (s: string) => void; labels: { aim: string; noCam: string } }) {
  const ref = useRef<HTMLVideoElement>(null), [bad, setBad] = useState(false), cb = useRef(onCode);
  useEffect(() => { cb.current = onCode; });
  useEffect(() => {
    let live = true, st: MediaStream | null = null, timer = 0;
    (async () => {
      try {
        st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
        const v = ref.current; if (!live || !v) return st.getTracks().forEach((x) => x.stop());
        v.srcObject = st; await v.play().catch(() => {});
        const read = await reader(); let last = "";
        const loop = async () => { if (!live) return; const s = v.readyState >= 2 ? await read(v) : null; if (live && s && s !== last) { last = s; cb.current(s); } if (live) timer = window.setTimeout(() => void loop(), 160); };
        void loop();
      } catch { if (live) setBad(true); }
    })();
    return () => { live = false; clearTimeout(timer); st?.getTracks().forEach((x) => x.stop()); };
  }, []);
  if (bad) return <p className="rounded-2xl bg-amber-500/12 p-5 text-[16px] leading-relaxed">{labels.noCam}</p>;
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-[24px] bg-black sm:aspect-[4/3]">
      <video ref={ref} muted playsInline className="absolute inset-0 h-full w-full object-cover" />
      <span aria-hidden className="absolute top-1/2 left-1/2 aspect-square h-[62%] -translate-1/2 rounded-[22px] border-[3px] border-[#C6A15B] shadow-[0_0_0_999px_rgba(0,0,0,.42)]" />
      <p className="absolute inset-x-0 bottom-4 text-center text-[15px] text-white">{labels.aim}</p>
    </div>
  );
}

const Pic = ({ src, w, className }: { src: string | null; w: number; className?: string }) => (
  <span className={cn("relative block shrink-0 overflow-hidden rounded-xl bg-black/8 dark:bg-white/10", className)}>{src && /* eslint-disable-next-line @next/next/no-img-element */ <img {...lightImg(src, w)} alt="" className="absolute inset-0 h-full w-full object-cover" />}</span>
);

export function MarketMode({ pieces, sales }: { pieces: MarketPiece[]; sales: MarketSale[] }) {
  const loc = useLocale() as keyof typeof T, t = T[loc] ?? T.en, fmt = useFormatter(), toast = useToast(), router = useRouter(), [pending, start] = useTransition();
  const [cam, setCam] = useState(false), [q, setQ] = useState(""), [pick, setPick] = useState<MarketPiece | null>(null), [price, setPrice] = useState(""), [cur, setCur] = useState<"PLN" | "EUR">("PLN"), [how, setHow] = useState<Method>("cash"), [mail, setMail] = useState(""), [note, setNote] = useState("");
  const [msg, setMsg] = useState(""), [done, setDone] = useState<{ title: string } | null>(null), [sure, setSure] = useState(""), top = useRef<HTMLDivElement>(null);
  const money = (n: number, c: "PLN" | "EUR") => fmt.number(n, { style: "currency", currency: c, currencyDisplay: "narrowSymbol", maximumFractionDigits: n % 1 ? 2 : 0 });
  const choose = useCallback((p: MarketPiece) => { setPick(p); setDone(null); setCam(false); setMsg(""); setCur((c) => { setPrice(String(c === "EUR" ? p.priceEur : p.price)); return c; }); setMail(""); setNote(""); top.current?.scrollIntoView({ block: "start" }); }, []);
  const found = (code: string) => {
    let slug = ""; try { slug = decodeURIComponent(new URL(code).pathname.match(/\/shop\/([a-z0-9-]+)\/?$/)?.[1] ?? ""); } catch { /* not an address */ }
    const p = pieces.find((x) => x.slug === slug);
    if (!p) return setMsg(t.other);
    navigator.vibrate?.(60); choose(p);
  };
  const ok = useMemo(() => finder(q), [q]), list = useMemo(() => (ok ? pieces.filter((p) => ok(`${p.title} ${p.words} ${p.size}`)).slice(0, 12) : []), [ok, pieces]);
  const say = (e: string) => t.err[(Object.keys(t.err) as (keyof typeof t.err)[]).find((k) => e.includes(k)) ?? "x"];
  const sell = () => start(async () => {
    if (!pick) return; setMsg("");
    const n = Number(price.replace(",", ".").replace(/\s/g, "")); if (!Number.isFinite(n) || n <= 0) return setMsg(t.err.bad_price);
    if (navigator.onLine === false) return setMsg(t.offline);
    try {
      const r = await marketSale({ product: pick.id, price: n, currency: cur, method: how, email: mail, note });
      if (!r.ok) return setMsg(say(r.error));
      navigator.vibrate?.([40, 60, 40]); setDone({ title: pick.title }); setPick(null); setQ(""); router.refresh();
    } catch { setMsg(t.offline); }
  });
  const undo = (s: MarketSale) => { if (sure !== s.id) return setSure(s.id); start(async () => { try { const r = await setOrderStatus(s.id, "cancelled"); toast(r.ok ? t.undone : say(r.error), r.ok ? "ok" : "error"); } catch { toast(t.offline, "error"); } setSure(""); router.refresh(); }); };
  const kept = sales.filter((s) => !s.undone), sums = (["PLN", "EUR"] as const).map((c) => [c, kept.filter((s) => s.currency === c).reduce((a, s) => a + s.total, 0)] as const).filter(([, n]) => n > 0);
  const field = "h-14 w-full rounded-xl border border-black/15 bg-white px-4 text-[17px] outline-none focus:border-[#B08D57] focus:ring-2 focus:ring-[#B08D57]/25 dark:border-white/18 dark:bg-white/5";
  const gold = "inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-[#6E2340] px-6 text-[18px] font-medium text-white disabled:opacity-50 dark:bg-[#C6A15B] dark:text-[#17110B]";
  const tab = (on: boolean) => cn("min-h-12 rounded-xl border px-3 text-[16px]", on ? "border-[#C6A15B] bg-[#C6A15B]/22 font-medium" : "border-black/15 dark:border-white/18");
  return (
    <div ref={top} className="grid scroll-mt-24 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="min-w-0">
        {done && <div role="status" className="mb-6 rounded-[22px] bg-emerald-600/14 p-6"><p className="font-display text-3xl leading-tight">{done.title}</p><p className="mt-2 text-[17px]">{t.done}</p><p className="mt-1 text-[15px] text-black/60 dark:text-white/60">{t.receipt}</p></div>}
        {!pick && <>
          {cam ? <><Camera onCode={found} labels={t} /><button type="button" onClick={() => { setCam(false); setMsg(""); }} className={cn(btnGhost, "mt-3 h-12 w-full text-[16px]")}>{t.stop}</button></> : <button type="button" onClick={() => { setCam(true); setDone(null); setMsg(""); }} className={gold}><svg viewBox="0 0 24 24" aria-hidden className="mr-3 h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8h3v3H8zM13 13h3v3h-3zM13 8h3M8 16h3" /></svg>{done ? t.next : t.scan}</button>}
          {msg && <p role="alert" className="mt-4 text-[16px] leading-relaxed text-red-700 dark:text-red-300">{msg}</p>}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.find} aria-label={t.find} className={cn(field, "mt-5")} />
          {ok && !list.length && <p className="mt-4 text-[16px] opacity-70">{t.none}</p>}
          <ul className="mt-3 divide-y divide-black/8 dark:divide-white/10">{list.map((p) => <li key={p.id}><button type="button" onClick={() => choose(p)} className="flex w-full items-center gap-4 py-3 text-left"><Pic src={p.image} w={56} className="h-[74px] w-14" /><span className="min-w-0 flex-1"><span className="block text-[17px] leading-snug">{p.title}</span><span className="block text-[15px] opacity-65">{p.size}{p.size ? ", " : ""}{money(p.price, "PLN")}</span></span></button></li>)}</ul>
        </>}
        {pick && (
          <div>
            <div className="flex gap-5"><Pic src={pick.image} w={150} className="h-[190px] w-[142px] rounded-[18px]" /><div className="min-w-0 pt-1"><h2 className="font-display text-[clamp(1.9rem,6vw,2.6rem)] leading-[1.02] text-balance">{pick.title}</h2><p className="mt-2 text-[16px] opacity-70">{pick.size}</p><p className="mt-1 text-[16px]">{t.listed}: {money(cur === "EUR" ? pick.priceEur : pick.price, cur)}</p></div></div>
            {pick.status !== "available" ? <p role="alert" className="mt-6 rounded-2xl bg-red-600/12 p-5 text-[17px] leading-relaxed">{pick.status === "sold" ? t.err.already_sold : t.err.reserved}</p> : <>
              <label className="mt-7 block"><span className="mb-2 block text-[16px]">{t.price}</span><span className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2"><input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className={cn(field, "font-display text-[26px]")} />{(["PLN", "EUR"] as const).map((c) => <button key={c} type="button" aria-pressed={cur === c} onClick={() => { if (c !== cur) { if (Number(price) === (cur === "EUR" ? pick.priceEur : pick.price)) setPrice(String(c === "EUR" ? pick.priceEur : pick.price)); setCur(c); } }} className={cn(tab(cur === c), "min-w-14")}>{c === "PLN" ? "zł" : "€"}</button>)}</span></label>
              <fieldset className="mt-6"><legend className="mb-2 text-[16px]">{t.how}</legend><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{METHODS.map((m) => <button key={m} type="button" aria-pressed={how === m} onClick={() => setHow(m)} className={tab(how === m)}>{t.m[m]}</button>)}</div></fieldset>
              <div className="mt-6 grid gap-3 sm:grid-cols-2"><input type="email" inputMode="email" autoComplete="off" value={mail} maxLength={120} onChange={(e) => setMail(e.target.value)} placeholder={t.mail} aria-label={t.mail} className={field} /><input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder={t.note} aria-label={t.note} className={field} /></div>
              {msg && <p role="alert" className="mt-4 text-[16px] leading-relaxed text-red-700 dark:text-red-300">{msg}</p>}
              <button type="button" disabled={pending} onClick={sell} className={cn(gold, "mt-6")}>{t.sell}</button>
            </>}
            <button type="button" onClick={() => { setPick(null); setMsg(""); }} className={cn(btnGhost, "mt-3 h-12 w-full text-[16px]")}>{t.back}</button>
          </div>
        )}
      </div>
      <section className="min-w-0">
        <h2 className="font-display text-3xl">{t.today}</h2>
        {sums.length > 0 && <p className="mt-2 font-display text-[clamp(2.4rem,8vw,3.4rem)] leading-none">{sums.map(([c, n]) => money(n, c)).join(" + ")}</p>}
        {!sales.length ? <p className="mt-3 text-[16px] opacity-70">{t.nothing}</p> : <ul className="mt-5 divide-y divide-black/8 border-y border-black/8 dark:divide-white/10 dark:border-white/10">{sales.map((s) => <li key={s.id} className={cn("flex items-center gap-4 py-3", s.undone && "opacity-45")}><span className="min-w-0 flex-1"><span className="block text-[16px] leading-snug">{s.title}</span><span className="block text-[14px] opacity-65">{fmt.dateTime(new Date(s.at), { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw" })}, {t.m[(METHODS.find((m) => s.method.startsWith(m)) ?? "other") as Method].toLowerCase()}{sure === s.id && <span className="block text-red-700 dark:text-red-300">{t.sure}</span>}</span></span><span className="shrink-0 text-[17px]">{money(s.total, s.currency)}</span>{s.undone ? <span className="shrink-0 text-[14px]">{t.gone}</span> : <button type="button" disabled={pending} onClick={() => undo(s)} className={cn(btnGhost, "h-11 shrink-0")}>{t.undo}{sure === s.id ? "?" : ""}</button>}</li>)}</ul>}
      </section>
    </div>
  );
}

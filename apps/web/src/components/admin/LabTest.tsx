"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Curtain } from "@/components/reports/Curtain";
import { SimCheckout } from "@/components/sim/SimCheckout";
import { Tilt } from "@/components/ui/Tilt";
import { TiltCard } from "@/components/ui/TiltCard";
import { cn } from "@/lib/cn";
import { KINDS, type Kind } from "@/lib/emails/house-emails";
import { supabaseBrowser } from "@/lib/supabase/client";
import { MyTestMoney } from "./MyTestMoney";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type Loc = "pl" | "en" | "it";
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const T = {
  money: l("Moje pieniądze i punkty testowe", "My test money and points", "I miei soldi e punti di prova"),
  mail: l("E-maile", "E-mails", "Email"),
  mailLead: l("Wysyła prawdziwy e-mail z przykładowymi danymi na Twój adres. Nic nie zamawiasz.", "Sends a real e-mail with sample data to your own address. Nothing is ordered.", "Manda un'email vera con dati d'esempio al tuo indirizzo. Non ordini nulla."),
  sendMe: l("Wyślij do mnie", "Send it to me", "Mandala a me"),
  sendAll: l("Wyślij wszystkie", "Send them all", "Mandale tutte"),
  sendAllSure: l("Wysłać wszystkie {n}? Dotknij jeszcze raz", "Send all {n}? Tap again", "Mandarle tutte e {n}? Tocca di nuovo"),
  sent: l("Wysłano na", "Sent to", "Inviata a"),
  notif: l("Powiadomienia", "Notifications", "Notifiche"),
  notifLead: l("Powiadomienie na stronie przychodzi tylko do Ciebie: zobacz dzwonek na górze strony.", "The site notification reaches only you: look at the bell at the top of the site.", "La notifica del sito arriva solo a te: guarda la campanella in alto sul sito."),
  nSite: l("Powiadomienie na stronie", "Site notification", "Notifica sul sito"),
  nReport: l("«Raport gotowy» (mój ostatni raport)", "«Report ready» (my last report)", "«Report pronto» (il mio ultimo report)"),
  noReport: l("Nie masz jeszcze gotowego raportu: zamów jeden (dla administratora za darmo).", "You have no ready report yet: order one (free for administrators).", "Non hai ancora un report pronto: ordinane uno (per gli admin è gratis)."),
  nOk: l("Komunikat: zapisano", "Pop-up: saved", "Avviso: salvato"),
  nErr: l("Komunikat: błąd", "Pop-up: error", "Avviso: errore"),
  nDone: l("Wysłano: zajrzyj do dzwonka na stronie", "Sent: look at the bell on the site", "Inviata: guarda la campanella sul sito"),
  fx: l("Efekty 3D", "3D effects", "Effetti 3D"),
  curtain: l("Pokaż kurtynę raportu", "Show the report curtain", "Mostra il sipario del report"),
  curtainAgain: l("Pokaż ją znowu na wszystkich raportach", "Show it again on every report", "Falla rivedere su tutti i report"),
  curtainReset: l("Gotowe: kurtyna otworzy się znowu przy następnym otwarciu każdego raportu", "Done: the curtain opens again the next time you open each report", "Fatto: il sipario si riapre la prossima volta che apri ogni report"),
  curtainOff: l("Włącz lub wyłącz kurtynę", "Switch the curtain on or off", "Accendi o spegni il sipario"),
  demoTitle: l("Twoja Wenus w Bliźniętach", "Your Venus in Gemini", "La tua Venere in Gemelli"),
  report: l("Raport House of Venus", "House of Venus report", "Report di House of Venus"),
  tilt: l("Okładka 3D: przechyl telefon", "3D cover: tilt the phone", "Copertina 3D: inclina il telefono"),
  tiltLead: l("Trzymaj telefon i przechylaj go powoli w lewo, w prawo, do przodu i do tyłu (na komputerze rusz myszą). Tak samo ruszają się okładki stron Journal, Wenus, Tarot, Matryca…", "Hold the phone and tilt it slowly left, right, forward and back (on a computer move the mouse). The covers of Journal, Venus, Tarot, Matrix… move the same way.", "Tieni il telefono e inclinalo piano a sinistra, a destra, avanti e indietro (al computer muovi il mouse). Si muovono così le copertine di Journal, Venere, Tarocchi, Matrice…"),
  gyroOn: l("Żyroskop działa", "The gyroscope works", "Il giroscopio funziona"),
  gyroWait: l("Czekam na żyroskop: rusz telefonem", "Waiting for the gyroscope: move the phone", "Aspetto il giroscopio: muovi il telefono"),
  gyroNo: l("Ta przeglądarka nie podaje żyroskopu (w Chrome: Ustawienia witryn › Czujniki ruchu)", "This browser does not give the gyroscope (in Chrome: Site settings › Motion sensors)", "Questo browser non dà il giroscopio (in Chrome: Impostazioni sito › Sensori di movimento)"),
  calm: l("Telefon ma włączone «ogranicz ruch / usuń animacje»: efekty 3D i kurtyna się nie pokażą.", "This phone has «reduce motion / remove animations» on: 3D effects and the curtain will not show.", "Il telefono ha «riduci movimento / rimuovi animazioni» acceso: effetti 3D e sipario non si vedono."),
  card: l("Kartka 3D", "3D postcard", "Cartolina 3D"),
  gift: l("Prezenty i kartki", "Gifts and postcards", "Regali e cartoline"),
  giftLead: l("Nie musisz nic kupować: karta podarunkowa to przykład, a kartkę z paszportu tworzysz na swoim koncie.", "No need to buy anything: the gift card is a sample, and the passport postcard is made in your account.", "Non devi comprare nulla: la carta regalo è un esempio, la cartolina del passaporto la crei nel tuo account."),
  gCard: l("Przykładowa karta podarunkowa", "Sample gift card", "Carta regalo d'esempio"),
  gPass: l("Kartka z paszportu Wenus", "Venus Passport postcard", "Cartolina del Passaporto di Venere"),
  gPassHow: l("Konto › Paszporty › przy osobie dotknij «Podaruj»: kartka się pochyla.", "Account › Passports › on a person tap «Gift»: the postcard leans.", "Account › Passaporti › su una persona tocca «Regala»: la cartolina si inclina."),
  gBirth: l("Strona urodzinowa", "Birthday page", "Pagina del compleanno"),
  pay: l("Płatność na niby", "Simulated payment", "Pagamento simulato"),
  payLead: l("Te same kroki co prawdziwa płatność (karta, BLIK, Przelewy24), bez zamówienia. Nic nie zostaje zapisane.", "The same steps as a real payment (card, BLIK, Przelewy24), without an order. Nothing is saved.", "Gli stessi passi di un pagamento vero (carta, BLIK, Przelewy24), senza ordine. Non resta salvato nulla."),
  payGo: l("Otwórz płatność", "Open the payment", "Apri il pagamento"),
  payUsers: l("Klienci testowi", "Test customers", "Clienti di prova"),
  payOrder: l("Test całego zamówienia (sklep)", "Test a whole order (shop)", "Prova un ordine intero (negozio)"),
  tools: l("Narzędzia klienta", "Client tools", "Strumenti dei clienti"),
  toolsLead: l("Otwierają się w nowej karcie. Raporty i odczyty są dla administratora za darmo.", "They open in a new tab. Reports and readings are free for administrators.", "Si aprono in una nuova scheda. Report e letture sono gratis per gli admin."),
  first: l("Zobacz stronę jak pierwszy raz", "See the site as the first time", "Rivedi il sito come la prima volta"),
  firstLead: l("Kasuje na tym urządzeniu pamięć o tym, co już widziałaś lub widziałeś. Konto i dane zostają.", "Forgets on this device what was already seen. Account and data stay.", "Cancella su questo dispositivo il ricordo di ciò che è già stato visto. Account e dati restano."),
  fOpen: l("Ekran otwarcia", "Opening screen", "Schermata d'apertura"),
  fCookie: l("Baner cookies", "Cookie banner", "Banner dei cookie"),
  fNotice: l("Komunikaty o testach", "Test notices", "Avvisi di prova"),
  fInstall: l("Propozycja instalacji", "Install offer", "Invito a installare l'app"),
  done: l("Gotowe: otwórz stronę", "Done: open the site", "Fatto: apri il sito"),
  health: l("Czy wszystko działa?", "Is everything working?", "Funziona tutto?"),
  healthLead: l("Otwiera po kolei główne strony i usługi i mierzy czas.", "Opens the main pages and services one by one and times them.", "Apre una per una le pagine e i servizi principali e misura il tempo."),
  run: l("Sprawdź teraz", "Check now", "Controlla ora"),
  ok: l("działa", "works", "funziona"),
  bad: l("problem", "problem", "problema"),
  res: l("{a} z {b} działa", "{a} of {b} work", "{a} su {b} funzionano"),
  open: l("Otwórz", "Open", "Apri"),
  err: l("Nie wyszło", "It failed", "Non riuscito"),
} satisfies Record<string, Record<Loc, string>>;

const PAGES = ["/", "/today", "/venus", "/venus/libra", "/astrology", "/astrology/planets/venus", "/horoscope", "/matrix", "/tarot", "/numerology", "/readings", "/reports", "/shop", "/shop/colours", "/journal", "/zine", "/help", "/birthday", "/gift/demo", "/hovapp", "/account"];
const TOOLS: [string, Record<Loc, string>, IconName][] = [
  ["/reports", l("Raporty HOV", "HOV reports", "Report di HOV"), "journal"], ["/readings", l("Odczyty", "Readings", "Letture"), "reading"], ["/tarot", l("Tarot (3 talie)", "Tarot (3 decks)", "Tarocchi (3 mazzi)"), "tarot"],
  ["/shop/colours", l("Kolory ze zdjęcia", "Colours from a photo", "Colori dalla foto"), "eye"], ["/astrology/planets/saturn", l("Planety 3D", "3D planets", "Pianeti 3D"), "star"], ["/account/profile", l("Niebo urodzenia 3D", "3D birth sky", "Cielo di nascita 3D"), "moon"],
  ["/hovapp", l("Aplikacja HOV", "HOV APP", "HOV APP"), "venus"], ["/scanner", l("Skaner", "Scanner", "Scanner"), "eye"],
];

/** A cover like the ones of the site, with what the gyroscope says (Tilt writes --tx / --ty on the box). */
function TiltDemo({ image, L }: { image: string; L: Loc }) {
  const box = useRef<HTMLDivElement>(null);
  const [g, setG] = useState<"wait" | "on" | "no">("wait");
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    setCalm(matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!matchMedia("(pointer: coarse)").matches) return setG("on");
    const on = (e: DeviceOrientationEvent) => { if (e.gamma != null) { setG("on"); removeEventListener("deviceorientation", on); } };
    addEventListener("deviceorientation", on);
    const id = window.setTimeout(() => setG((x) => (x === "wait" ? "no" : x)), 5000);
    return () => { removeEventListener("deviceorientation", on); window.clearTimeout(id); };
  }, []);
  return (
    <div>
      <div ref={box} className="relative isolate h-56 overflow-hidden rounded-xl bg-[#0C0B0D] text-[#EDE6DA]">
        <Tilt />
        <div aria-hidden className="hov-px absolute inset-0 -z-10"><Image src={image} alt="" fill sizes="600px" className="object-cover opacity-80" /></div>
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 to-transparent" />
        <p className="hov-px-near absolute bottom-5 left-5 font-display text-4xl">House of Venus</p>
      </div>
      <p className={cn("mt-2 flex items-start gap-2 text-xs", g === "no" && "text-red-700 dark:text-red-300")}><span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", g === "on" ? "bg-emerald-600" : g === "wait" ? "animate-pulse bg-amber-500" : "bg-red-600")} />{T[g === "on" ? "gyroOn" : g === "wait" ? "gyroWait" : "gyroNo"][L]}</p>
      {calm && <p className="mt-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">{T.calm[L]}</p>}
    </div>
  );
}

/** Admin › Lab Test: every test of the house at hand, without buying or ordering anything. */
export function LabTest({ lang, cover, emblem, card }: { lang: string; cover: string; emblem: string; card: string }) {
  const L = (["pl", "en", "it"].includes(lang) ? lang : "en") as Loc;
  const toast = useToast();
  const { user } = useAuth();
  const [kind, setKind] = useState<Kind>("order_reserved");
  const [mailLang, setMailLang] = useState<Loc>(L);
  const [busy, setBusy] = useState("");
  const [sure, setSure] = useState(false);
  const [cur, setCur] = useState(0);
  const [pay, setPay] = useState(false);
  const [rows, setRows] = useState<{ p: string; ok: boolean; ms: number; info: string }[]>([]);

  const mail = async (k: Kind) => {
    const { data, error } = await supabaseBrowser().functions.invoke("hov-mail", { body: { test: true, kind: k, locale: mailLang, gender: "x" } });
    if (error || !data?.ok) { toast(`${T.err[L]}: ${k} · ${error?.message ?? JSON.stringify(data?.error ?? "")}`, "error"); return false; }
    return data.to as string;
  };
  const one = async () => { setBusy("mail"); const to = await mail(kind); setBusy(""); if (to) toast(`${T.sent[L]} ${to}`); };
  const all = async () => {
    if (!sure) { setSure(true); window.setTimeout(() => setSure(false), 4000); return; }
    setSure(false);
    let n = 0, to = "";
    for (const k of KINDS) { setBusy(`${n + 1}/${KINDS.length}`); const r = await mail(k); if (r) { n++; to = r; } await new Promise((x) => setTimeout(x, 700)); }
    setBusy(""); toast(`${n}/${KINDS.length} · ${T.sent[L]} ${to}`);
  };
  const note = async (title: Record<Loc, string>, href: string, icon: string) => {
    if (!user?.email) return;
    const { error } = await supabaseBrowser().rpc("admin_broadcast", { p_audience: { emails: [user.email] }, p_title: title, p_body: l("To tylko test z Lab Test.", "Only a test from Lab Test.", "È solo una prova dal Lab Test."), p_href: href, p_icon: icon });
    toast(error ? `${T.err[L]}: ${error.message}` : T.nDone[L], error ? "error" : "ok");
  };
  const reportNote = async () => {
    const { data } = await supabaseBrowser().from("gen_orders").select("id").eq("user_id", user?.id ?? "").eq("status", "ready").order("created_at", { ascending: false }).limit(1);
    const id = data?.[0]?.id as string | undefined;
    if (!id) return toast(T.noReport[L], "error");
    try { localStorage.removeItem(`hov_curtain_${id}`); } catch { /* storage blocked */ }
    await note(l("Twój raport jest gotowy", "Your report is ready", "Il tuo report è pronto"), `/account/reports/${id}`, "reading");
  };
  const forget = (test: (k: string) => boolean, cookie?: string) => {
    for (const s of [localStorage, sessionStorage]) try { for (const k of Object.keys(s)) if (test(k)) s.removeItem(k); } catch { /* storage blocked */ }
    if (cookie) document.cookie = `${cookie}=; path=/; max-age=0`;
  };
  const check = async () => {
    setRows([]); setBusy("check");
    const add = (r: { p: string; ok: boolean; ms: number; info: string }) => setRows((x) => [...x, r]);
    for (const p of PAGES) {
      const t0 = performance.now();
      try { const r = await fetch(`/${L}${p === "/" ? "" : p}`, { cache: "no-store" }); await r.text(); add({ p, ok: r.ok, ms: Math.round(performance.now() - t0), info: String(r.status) }); }
      catch { add({ p, ok: false, ms: Math.round(performance.now() - t0), info: "—" }); }
    }
    const sb = supabaseBrowser();
    const svc: [string, () => PromiseLike<{ error: { message: string } | null }>][] = [
      ["Supabase · database", () => sb.from("products").select("id").limit(1)],
      ["Supabase · orders", () => sb.from("orders").select("id").limit(1)],
      ["Reports", () => sb.from("gen_orders").select("id").limit(1)],
      ["E-mails", () => sb.rpc("admin_mail_status")],
    ];
    for (const [p, f] of svc) { const t0 = performance.now(); const { error } = await f(); add({ p, ok: !error, ms: Math.round(performance.now() - t0), info: error?.message ?? "ok" }); }
    setBusy("");
  };
  const link = (href: string, text: string, icon: IconName = "external") => <a key={href} href={`/${L}${href}`} target={href.startsWith("/admin") ? undefined : "_blank"} rel="noreferrer" className={cn(btnGhost, "h-auto min-h-10 py-2 text-left")}><Icon name={icon} className="h-4 w-4 shrink-0" /> {text}</a>;
  const lead = "mb-4 text-sm leading-relaxed text-black/60 dark:text-white/60";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div id="money" className="scroll-mt-20 lg:col-span-2"><Card title={T.money[L]}><MyTestMoney lang={L} /></Card></div>

      <Card title={T.mail[L]}>
        <p className={lead}>{T.mailLead[L]}</p>
        <div className="flex flex-wrap gap-2">
          <select className={cn(inputClass, "min-w-0 flex-1 basis-48")} value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{KINDS.map((k) => <option key={k} value={k}>{k.replace(/_/g, " ")}</option>)}</select>
          <select className={cn(inputClass, "w-auto")} value={mailLang} onChange={(e) => setMailLang(e.target.value as Loc)}>{(["pl", "en", "it"] as const).map((x) => <option key={x} value={x}>{x.toUpperCase()}</option>)}</select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} disabled={!!busy} onClick={() => void one()}><Icon name="mail" className="h-4 w-4" /> {busy === "mail" ? "…" : T.sendMe[L]}</button>
          <button type="button" className={btnGhost} disabled={!!busy} onClick={() => void all()}>{/\//.test(busy) ? busy : sure ? T.sendAllSure[L].replace("{n}", String(KINDS.length)) : T.sendAll[L]}</button>
          {link("/admin/emails", T.open[L], "settings")}
        </div>
      </Card>

      <Card title={T.notif[L]}>
        <p className={lead}>{T.notifLead[L]}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => void note(l("Powiadomienie testowe", "Test notification", "Notifica di prova"), "/today", "star")}>{T.nSite[L]}</button>
          <button type="button" className={btnGhost} onClick={() => void reportNote()}>{T.nReport[L]}</button>
          <button type="button" className={btnGhost} onClick={() => toast(T.nOk[L])}>{T.nOk[L]}</button>
          <button type="button" className={btnGhost} onClick={() => toast(T.nErr[L], "error")}>{T.nErr[L]}</button>
        </div>
      </Card>

      <div className="lg:col-span-2"><Card title={T.fx[L]}>
        <div className="mb-6 flex flex-wrap gap-2">
          <button type="button" className={btnPrimary} onClick={() => setCur(Date.now())}>{T.curtain[L]}</button>
          <button type="button" className={btnGhost} onClick={() => { forget((k) => k.startsWith("hov_curtain_")); toast(T.curtainReset[L]); }}>{T.curtainAgain[L]}</button>
          {link("/admin/extras?tab=switches#f-reportCurtain", T.curtainOff[L], "settings")}
        </div>
        {cur > 0 && <Curtain key={cur} id="lab" force title={T.demoTitle[L]} kicker={T.report[L]} locale={L} onEnd={() => setCur(0)} />}
        <div className="grid gap-6 md:grid-cols-[1fr_200px]">
          <div><p className="mb-1 text-sm font-medium">{T.tilt[L]}</p><p className="mb-3 text-xs leading-relaxed text-black/55 dark:text-white/55">{T.tiltLead[L]}</p><TiltDemo image={cover} L={L} /></div>
          <div><p className="mb-3 text-sm font-medium">{T.card[L]}</p><TiltCard className="mx-auto aspect-[2/3] w-40 md:w-full"><Image src={card} alt="" fill sizes="200px" className="rounded-xl object-cover" /></TiltCard></div>
        </div>
      </Card></div>

      <Card title={T.gift[L]}>
        <p className={lead}>{T.giftLead[L]}</p>
        <div className="flex flex-wrap gap-2">{link("/gift/demo", T.gCard[L], "gift")}{link("/account/passports", T.gPass[L], "gift")}{link("/birthday", T.gBirth[L], "star")}</div>
        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-black/55 dark:text-white/55"><Image src={emblem} alt="" width={28} height={28} className="h-7 w-7 object-contain" />{T.gPassHow[L]}</p>
      </Card>

      <Card title={T.pay[L]}>
        <p className={lead}>{T.payLead[L]}</p>
        <div className="flex flex-wrap gap-2"><button type="button" className={btnPrimary} onClick={() => setPay(true)}>{T.payGo[L]}</button>{link("/shop", T.payOrder[L], "shop")}{link("/admin/settings", T.payUsers[L], "users")}</div>
        {pay && <SimCheckout tone="site" title="House of Venus · test" amount={665} currency="PLN" balance={{ pln: 1000, eur: 1000 }} onPay={async (_m, o) => ({ ok: o === "success", outcome: o, balance: o === "success" ? 335 : 1000, currency: "PLN" })} onClose={() => setPay(false)} />}
      </Card>

      <Card title={T.tools[L]}><p className={lead}>{T.toolsLead[L]}</p><div className="flex flex-wrap gap-2">{TOOLS.map(([h, n, i]) => link(h, n[L], i))}</div></Card>

      <Card title={T.first[L]}>
        <p className={lead}>{T.firstLead[L]}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btnGhost} onClick={() => { forget((k) => /open/i.test(k) && /^hov/.test(k)); toast(T.done[L]); }}>{T.fOpen[L]}</button>
          <button type="button" className={btnGhost} onClick={() => { forget(() => false, "hov_consent"); toast(T.done[L]); }}>{T.fCookie[L]}</button>
          <button type="button" className={btnGhost} onClick={() => { forget((k) => k === "hov.test-notice"); toast(T.done[L]); }}>{T.fNotice[L]}</button>
          <button type="button" className={btnGhost} onClick={() => { forget((k) => /install/i.test(k)); toast(T.done[L]); }}>{T.fInstall[L]}</button>
          {link("/", T.open[L])}
        </div>
      </Card>

      <div className="lg:col-span-2"><Card title={T.health[L]} action={<button type="button" className={btnPrimary} disabled={!!busy} onClick={() => void check()}>{busy === "check" ? `${rows.length}/${PAGES.length + 4}` : T.run[L]}</button>}>
        <p className={lead}>{T.healthLead[L]}</p>
        {rows.length > 0 && busy !== "check" && <p className="mb-3 text-sm font-medium">{T.res[L].replace("{a}", String(rows.filter((r) => r.ok).length)).replace("{b}", String(rows.length))}</p>}
        <ul className="grid gap-x-8 sm:grid-cols-2">{rows.map((r) => <li key={r.p} className="flex items-center gap-3 border-b border-black/5 py-2 text-sm dark:border-white/10"><span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", r.ok ? "bg-emerald-600" : "bg-red-600")} /><span className="min-w-0 flex-1 truncate font-mono text-xs">{r.p}</span><span className={cn("text-xs", !r.ok && "text-red-700 dark:text-red-300")}>{r.ok ? T.ok[L] : `${T.bad[L]} · ${r.info}`}</span><span className="font-mono text-xs opacity-50">{r.ms} ms</span></li>)}</ul>
      </Card></div>
    </div>
  );
}

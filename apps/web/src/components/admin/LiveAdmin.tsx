"use client";
/** Admin › Astro › The live table (N93): the background and who may change it, the planned time, the days and hours that can be asked for. */
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { SceneTile } from "@/components/live/LiveParts";
import { Scene } from "@/components/live/Scene";
import { NumInput } from "@/components/ui/NumInput";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { LIVE_DEFAULT, type LiveCfg, normalizeLive, SCENES, type SceneId } from "@/lib/live-cfg";
import { setSetting } from "@/lib/save-setting";
import { LiveOrders } from "./LiveOrders";
import { L3Field } from "./L3Field";
import { l, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const NAME: Record<SceneId, ReturnType<typeof l>> = { velvet: l("Aksamit", "Velvet", "Velluto"), candles: l("Świece", "Candles", "Candele"), incense: l("Kadzidło", "Incense", "Incenso"), moon: l("Księżyc", "Moon", "Luna"), stars: l("Gwiezdny pył", "Star dust", "Polvere di stelle"), mist: l("Mgła", "Mist", "Nebbia"), glow: l("Blask księżyca", "Moonlight", "Luce di luna") };
const T = {
  price: l("Cena stołu", "Price of the table", "Prezzo del tavolo"), priceT: l("Płaci się, zanim otworzą się karty. Zespół nigdy nie płaci. Gdy stół zamknie się przed pierwszą kartą, wszystko wraca.", "It is paid before the cards open. The team never pays. If the table closes before the first card, everything goes back.", "Si paga prima di aprire le carte. Il team non paga mai. Se il tavolo si chiude prima della prima carta, torna tutto indietro."), paid: l("Stół jest płatny", "The table is paid", "Il tavolo è a pagamento"), pln: l("Cena w złotych", "Price in złoty", "Prezzo in złoty"), eur: l("Cena w euro (puste = kurs dnia)", "Price in euro (empty = rate of the day)", "Prezzo in euro (vuoto = cambio del giorno)"), pairPln: l("Cena dla dwojga w złotych (puste = ta sama)", "Price for two in złoty (empty = the same)", "Prezzo per due in złoty (vuoto = uguale)"), points: l("Punkty Wenus: przyjmować czy nie", "Venus Points: accept them or not", "Punti Venus: accettarli o no"),
  bg: l("Tło stołu", "Background of the table", "Sfondo del tavolo"), bgT: l("Dotknij, żeby zobaczyć na podglądzie i ustawić jako domyślne. Tło jest zawsze ciemne w środku, gdzie leżą karty.", "Touch one to see it in the preview and make it the default. The background is always dark in the middle, where the cards lie.", "Toccane uno per vederlo nell'anteprima e renderlo predefinito. Al centro, dove stanno le carte, lo sfondo è sempre scuro."), def: l("Domyślne", "Default", "Predefinito"), can: l("Do wyboru przy stole", "Can be chosen at the table", "Si può scegliere al tavolo"), one: l("Z jednym tłem do wyboru przycisk nastroju znika.", "With only one to choose, the atmosphere button disappears.", "Con un solo sfondo a scelta il pulsante dell'atmosfera sparisce."),
  level: l("Ile tła widać", "How much of it is seen", "Quanto si vede"), move: l("Ruchome tło", "Moving background", "Sfondo animato"), moveT: l("Kto na urządzeniu ogranicza animacje albo oszczędza dane, zawsze widzi nieruchomy obraz.", "Whoever limits animations or saves data on her device always sees a still picture.", "Chi sul dispositivo riduce le animazioni o risparmia dati vede sempre l'immagine ferma."),
  time: l("Czas i terminy", "Time and appointments", "Tempo e appuntamenti"), mins: l("Planowany czas czytania w minutach (0 = bez planu)", "Planned length in minutes (0 = no plan)", "Durata prevista in minuti (0 = libera)"), minsT: l("Licznik widzi tylko osoba, która czyta; przy stole może go zmienić.", "Only the reader sees the counter, and can change it at the table.", "Il contatore lo vede solo chi legge, che al tavolo può cambiarlo."),
  askT: l("Klientki mogą prosić o dzień i godzinę w tych ramach. Każdą prośbę potwierdza osoba w Panelu Astrologii.", "Clients can ask for a day and an hour within these limits. Each request is confirmed by somebody in the Astrology panel.", "Le clienti possono chiedere un giorno e un'ora entro questi limiti. Ogni richiesta la conferma chi sta nel Pannello Astrologia."), from: l("Od (czas warszawski)", "From (Warsaw time)", "Dalle (ora di Varsavia)"), to: l("Do", "To", "Alle"), step: l("Co ile", "Every", "Ogni"), days: l("Na ile dni naprzód", "How many days ahead", "Quanti giorni in anticipo"), closed: l("Dni bez stołu", "Days without a table", "Giorni senza tavolo"), h: l("godzina", "an hour", "ora"), half: l("pół godziny", "half an hour", "mezz'ora"),
  note: l("Zdanie pod zaproszeniem", "A line under the invitation", "Una frase sotto l'invito"), noteT: l("Na przykład: „Przy stole najczęściej we wtorki i czwartki wieczorem”. Puste = nic nie widać.", "For example: «At the table mostly on Tuesday and Thursday evenings». Empty = nothing is shown.", "Per esempio: «Al tavolo soprattutto il martedì e il giovedì sera». Vuoto = non si vede niente."),
  help: l("Podczas czytania", "During the reading", "Durante la lettura"), helpT: l("Pierwsze dwie rzeczy widzi osoba, która czyta; dwie następne klientka.", "The first two are for whoever reads, the other two for the client.", "Le prime due sono per chi legge, le altre due per la cliente."),
  sheet: l("Przycisk przy każdej karcie: znaczenie i gotowe teksty do tego czytania", "A button on every card: its meaning and texts ready for this reading", "Un pulsante su ogni carta: significato e testi pronti per questa lettura"), wide: l("Pisanie na pełnym ekranie, z podglądem tego, co widzi klientka", "Writing at full screen, with a preview of what the client sees", "Scrivere a schermo intero, con l'anteprima di quello che vede la cliente"), who: l("Klientka może otworzyć kartę osoby, która czyta", "The client can open the card of whoever reads", "La cliente può aprire la scheda di chi legge"), sparks: l("Iskry światła, gdy karta jest objaśniana", "Small lights when a card is explained", "Piccole luci quando si spiega una carta"),
  save: l("Zapisz", "Save", "Salva"), saved: l("Zapisano", "Saved", "Salvato"), back: l("Przywróć domyślne", "Back to default", "Torna al predefinito"), prev: l("Podgląd", "Preview", "Anteprima"),
};
const DAY = (loc: string, i: number) => new Date(Date.UTC(2026, 10, 1 + i)).toLocaleDateString(loc, { weekday: "short", timeZone: "UTC" });

export function LiveAdmin({ cfg, after }: { cfg: LiveCfg; after: { days: number; hours: number } }) {
  const L = useL(), loc = useLocale(), toast = useToast(), router = useRouter(), [busy, start] = useTransition(), [v, setV] = useState(cfg), put = (x: Partial<LiveCfg>) => setV({ ...v, ...x }), ask = (x: Partial<LiveCfg["ask"]>) => setV({ ...v, ask: { ...v.ask, ...x } });
  const save = (x: LiveCfg) => start(async () => { const n = normalizeLive(x), r = await setSetting("live", n); if (r.ok) { setV(n); toast(T.saved[L]); router.refresh(); } else toast(r.error, "error"); });
  const lab = "block text-[14.5px] text-black/65 dark:text-white/65", inp = cn(inputClass, "mt-1.5 block w-full"), tick = "h-5 w-5 shrink-0 accent-[#1C1B1A] dark:accent-[#C9A46A]";
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="font-display text-2xl">{T.price[L]}</h2><p className={cn("mt-2 max-w-3xl", soft)}>{T.priceT[L]}</p>
        <label className="mt-4 flex min-h-12 cursor-pointer items-center gap-3 text-[16px] leading-snug"><input type="checkbox" checked={v.price.on} onChange={(e) => put({ price: { ...v.price, on: e.target.checked } })} className={tick} />{T.paid[L]}</label>
        {v.price.on && <div className="mt-3 grid gap-4 sm:grid-cols-3">{(["pln", "eur", "pairPln"] as const).map((k) => <label key={k} className={lab}>{T[k][L]}<input type="number" inputMode="decimal" min={0} value={v.price[k] || ""} onChange={(e) => put({ price: { ...v.price, [k]: Math.max(0, Number(e.target.value) || 0) } })} className={inp} /></label>)}</div>}
        <Link href="/admin/settings#pay" className="mt-4 inline-flex min-h-11 items-center text-[15.5px] underline underline-offset-4">{T.points[L]}</Link>
      </Card>
      <LiveOrders />
      <Card>
        <h2 className="font-display text-2xl">{T.bg[L]}</h2><p className={cn("mt-2 max-w-3xl", soft)}>{T.bgT[L]}</p>
        <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="relative aspect-[4/3] self-start overflow-hidden rounded-[20px] text-[#F3E9DD] sm:aspect-video" aria-label={T.prev[L]} role="img"><Scene id={v.scene} level={v.level} move={v.move} />
            <div aria-hidden className="absolute inset-0 flex items-center justify-center gap-[3%]">{[0, 1, 2].map((i) => <span key={i} className="aspect-[5/8.6] w-[15%] rounded-[8px] border border-[#C9A46A]/70 bg-[#2a1423] bg-[repeating-linear-gradient(45deg,rgba(201,164,106,.28)_0_1px,transparent_1px_9px)] shadow-[0_18px_40px_rgba(0,0,0,.5)]" />)}</div>
            <p className="absolute bottom-4 left-5 font-display text-[1.4rem]">{NAME[v.scene][L]}</p></div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{SCENES.map((id) => <li key={id}><button type="button" aria-pressed={v.scene === id} onClick={() => put({ scene: id, offer: v.offer.includes(id) ? v.offer : SCENES.filter((x) => x === id || v.offer.includes(x)) })} className="block w-full text-left"><SceneTile id={id} className={cn("h-24 rounded-[14px] ring-2 transition-shadow", v.scene === id ? "ring-[#B8863B]" : "ring-black/10 hover:ring-black/30 dark:ring-white/15")} /><span className="mt-2 block text-[15px] leading-tight font-medium">{NAME[id][L]}{v.scene === id && <span className="font-normal text-black/60 dark:text-white/60"> · {T.def[L]}</span>}</span></button><label className="mt-1 flex min-h-10 cursor-pointer items-center gap-2.5 text-[14.5px] leading-tight"><input type="checkbox" checked={v.offer.includes(id)} disabled={v.scene === id} onChange={(e) => put({ offer: SCENES.filter((x) => (x === id ? e.target.checked : v.offer.includes(x))) })} className={tick} />{T.can[L]}</label></li>)}</ul>
        </div>
        <p className={cn("mt-4", soft)}>{T.one[L]}</p>
        <div className="mt-5 grid gap-6 sm:grid-cols-2"><label className={lab}>{T.level[L]}: {v.level}%<input type="range" min={20} max={100} step={5} value={v.level} onChange={(e) => put({ level: Number(e.target.value) })} className="mt-3 block w-full accent-[#B8863B]" /></label><div><label className="flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={v.move} onChange={(e) => put({ move: e.target.checked })} className={tick} />{T.move[L]}</label><p className={soft}>{T.moveT[L]}</p></div></div>
      </Card>
      <Card>
        <h2 className="font-display text-2xl">{T.time[L]}</h2>
        <label className={cn(lab, "mt-4 max-w-md")}>{T.mins[L]}<NumInput type="number" min={0} max={240} value={v.mins} onChange={(e) => put({ mins: Number(e.target.value) || 0 })} className={cn(inp, "max-w-32")} /></label><p className={cn("mt-2", soft)}>{T.minsT[L]}</p>
        <p className="mt-7 max-w-3xl text-[16px] leading-relaxed">{T.askT[L]}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><label className={lab}>{T.from[L]}<input type="time" value={v.ask.from} onChange={(e) => ask({ from: e.target.value })} className={inp} /></label><label className={lab}>{T.to[L]}<input type="time" value={v.ask.to} onChange={(e) => ask({ to: e.target.value })} className={inp} /></label><label className={lab}>{T.step[L]}<select value={v.ask.step} onChange={(e) => ask({ step: Number(e.target.value) as 30 | 60 })} className={inp}><option value={30}>{T.half[L]}</option><option value={60}>{T.h[L]}</option></select></label><label className={lab}>{T.days[L]}<NumInput type="number" min={1} max={90} value={v.ask.days} onChange={(e) => ask({ days: Number(e.target.value) || 1 })} className={inp} /></label></div>
        <fieldset className="mt-5"><legend className={lab}>{T.closed[L]}</legend><div className="mt-2 flex flex-wrap gap-2">{[1, 2, 3, 4, 5, 6, 0].map((d) => { const off = v.ask.closed.includes(d); return <button key={d} type="button" aria-pressed={off} onClick={() => ask({ closed: off ? v.ask.closed.filter((x) => x !== d) : [...v.ask.closed, d] })} className={cn("min-h-11 rounded-full border px-4 text-[15px]", off ? "border-[#1C1B1A] bg-[#1C1B1A] text-white dark:border-white dark:bg-white dark:text-black" : "border-black/15 dark:border-white/20")}>{DAY(loc, d)}</button>; })}</div></fieldset>
        <div className="mt-6"><L3Field label={T.note[L]} value={v.note} onChange={(x) => put({ note: { pl: x.pl ?? "", en: x.en ?? "", it: x.it ?? "" } })} about="a line on the page of the live tarot table, for example when somebody usually sits at it" rows={2} max={400} /><p className={cn("mt-2", soft)}>{T.noteT[L]}</p></div>
      </Card>
      <Card>
        <h2 className="font-display text-2xl">{T.help[L]}</h2><p className={cn("mt-2", soft)}>{T.helpT[L]}</p>
        <div className="mt-4 grid gap-x-8 lg:grid-cols-2">{(["sheet", "wide", "who", "sparks"] as const).map((k) => <label key={k} className="flex min-h-12 cursor-pointer items-center gap-3 text-[16px] leading-snug"><input type="checkbox" checked={v.help[k]} onChange={(e) => put({ help: { ...v.help, [k]: e.target.checked } })} className={tick} />{T[k][L]}</label>)}</div>
      </Card>
      <AfterCard first={after} />
      <div className="sticky bottom-4 flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} onClick={() => save(LIVE_DEFAULT)} className={cn(btnGhost, "bg-white dark:bg-[#17151A]")}>{T.back[L]}</button><button type="button" disabled={busy} onClick={() => save(v)} className={cn(btnPrimary, "shadow-lg")}>{T.save[L]}</button></div>
    </div>
  );
}

const A = { t: l("Po czytaniu", "After the reading", "Dopo la lettura"), x: l("Jeszcze jedno pytanie i „jak było”. Oba włączasz i wyłączasz w przełącznikach.", "One more question, and «how did it go?». Both are switched on and off among the options.", "Una domanda in più e «com'è andata». Entrambe si accendono e si spengono nelle opzioni."), hours: l("Przez ile godzin można jeszcze zapytać", "For how many hours one more question can be asked", "Per quante ore si può fare ancora una domanda"), days: l("Po ilu dniach pytamy, jak było", "After how many days we ask how it went", "Dopo quanti giorni chiediamo com'è andata"), go: l("Przełączniki", "The switches", "Gli interruttori") };
/** Setting «after»: how long, how soon. */
function AfterCard({ first }: { first: { days: number; hours: number } }) {
  const L = useL(), toast = useToast(), [v, setV] = useState(first), [busy, start] = useTransition(), inp = cn(inputClass, "mt-1.5 block w-full max-w-32");
  return <Card><h2 className="font-display text-2xl">{A.t[L]}</h2><p className={cn("mt-2 max-w-3xl", soft)}>{A.x[L]}</p><div className="mt-4 flex flex-wrap gap-x-10 gap-y-4"><label className="block text-[15px]">{A.hours[L]}<NumInput type="number" min={1} max={720} value={v.hours} onChange={(e) => setV({ ...v, hours: Number(e.target.value) || 24 })} className={inp} /></label><label className="block text-[15px]">{A.days[L]}<NumInput type="number" min={1} max={60} value={v.days} onChange={(e) => setV({ ...v, days: Number(e.target.value) || 2 })} className={inp} /></label></div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><Link href="/admin/options" className="inline-flex min-h-11 items-center text-[15.5px] underline underline-offset-4">{A.go[L]}</Link><button type="button" disabled={busy} onClick={() => start(async () => { const r = await setSetting("after", v); toast(r.ok ? T.saved[L] : r.error, r.ok ? undefined : "error"); })} className={btnPrimary}>{T.save[L]}</button></div></Card>;
}

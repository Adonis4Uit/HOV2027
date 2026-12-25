"use client";
/** Admin › Venus Lab › Look, bag and club (ideas 34, 35, 36): the numbers; each one also has its switch (Options › Shop / Account). */
import { eclipticLongitude } from "@hov/astro";
import { SIGNS } from "@hov/astro/zodiac";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { NumInput } from "@/components/ui/NumInput";
import { Link } from "@/i18n/navigation";
import { BAG_MAIL, type BagMail, CLUB_GIFTS, type ClubGiftsCfg, LOOK_PRICE, type LookPrice, feastCode, normalizePointGifts, POINT_GIFTS, type PointGiftsCfg, SIGN_FEAST, type SignFeastCfg } from "@/lib/perks";
import { saveSignFeast } from "@/lib/actions/admin";
import { setSetting } from "@/lib/save-setting";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

const L = {
  it: { title: "Look, borsa e club", lead: "Tre cose del negozio con i loro numeri. Si accendono e si spengono in Opzioni.", sw: "Apri gli interruttori", look: "Prezzo del look completo", lookNote: "Più capi di tipi diversi nella stessa borsa = sconto. Non si somma alla capsula del segno: vale lo sconto più alto.", percent: "Sconto %", pieces: "Capi di tipi diversi", bag: "Promemoria della borsa", bagNote: "Solo a chi ha messo la spunta nella sua borsa. Una sola email, mai più di una a settimana.", hours: "Ore prima dell'email (1–72)", club: "Regali del club", clubNote: "Quando una cliente raggiunge un cerchio riceve un codice solo suo, valido una volta, e i Venus Point. 0 = niente. I regali già dati non cambiano.", circle: ["1 capo", "3 capi", "6 capi", "10 capi"], points: "Venus Point", days: "Giorni di validità del codice", save: "Salva", saved: "Salvato", reset: "Torna al predefinito" },
  en: { title: "Look, bag and club", lead: "Three things of the shop with their numbers. They are switched on and off in Options.", sw: "Open the switches", look: "Price of a whole look", lookNote: "Several pieces of different kinds in the same bag = a discount. It does not add to the sign capsule: the higher one counts.", percent: "Discount %", pieces: "Pieces of different kinds", bag: "Bag reminder", bagNote: "Only for those who ticked it in their bag. One e-mail, never more than one a week.", hours: "Hours before the e-mail (1–72)", club: "Presents of the club", clubNote: "When a customer reaches a circle she gets a code of her own, good once, and Venus Points. 0 = none. Presents already given do not change.", circle: ["1 piece", "3 pieces", "6 pieces", "10 pieces"], points: "Venus Points", days: "Days the code is good for", save: "Save", saved: "Saved", reset: "Back to default" },
  pl: { title: "Look, torba i klub", lead: "Trzy rzeczy w sklepie i ich liczby. Włącza się je i wyłącza w Opcjach.", sw: "Otwórz przełączniki", look: "Cena całego looku", lookNote: "Kilka rzeczy różnych rodzajów w jednej torbie = rabat. Nie łączy się z kapsułą znaku: liczy się wyższy rabat.", percent: "Rabat %", pieces: "Rzeczy różnych rodzajów", bag: "Przypomnienie o torbie", bagNote: "Tylko dla osób, które zaznaczyły to w swojej torbie. Jeden e-mail, nie częściej niż raz w tygodniu.", hours: "Godziny do e-maila (1–72)", club: "Prezenty klubu", clubNote: "Gdy klientka dojdzie do kręgu, dostaje własny kod, ważny jeden raz, i Venus Points. 0 = nic. Prezenty już dane się nie zmieniają.", circle: ["1 rzecz", "3 rzeczy", "6 rzeczy", "10 rzeczy"], points: "Venus Points", days: "Ile dni ważny jest kod", save: "Zapisz", saved: "Zapisano", reset: "Wróć do domyślnych" },
};

const G = {
  it: { h: "Regalare Venus Points", n: "Una cliente può dare i suoi punti a un'amica con un link privato. I punti di benvenuto non si regalano mai; un regalo non aperto torna indietro da solo.", min: "Minimo per regalo", max: "Massimo per regalo", month: "Massimo in 30 giorni", days: "Giorni per aprirlo" },
  en: { h: "Giving Venus Points", n: "A client can give her points to a friend with a private link. Welcome points can never be given; a present nobody opens comes back by itself.", min: "Smallest present", max: "Largest present", month: "Most in 30 days", days: "Days to open it" },
  pl: { h: "Podarowanie Venus Points", n: "Klientka może dać swoje punkty przyjaciółce prywatnym linkiem. Punktów powitalnych nigdy nie da się podarować; nieotwarty prezent wraca sam.", min: "Najmniejszy prezent", max: "Największy prezent", month: "Najwięcej w 30 dni", days: "Dni na otwarcie" },
};

const F = {
  it: { h: "Sconto del segno del momento", n: "Nella pagina «{segno}, tocca a te» compare un codice che vale solo finché il Sole è in quel segno, una volta a persona. Il cambio di segno avviene da solo. I dodici codici si vedono in Codici sconto.", on: "Sconto acceso", pc: "Sconto %", now: "Codice di oggi", until: "Codici pronti fino al", again: "Dopo quella data premi di nuovo Salva.", page: "Apri la pagina", exists: "Esiste già un tuo codice con questo nome. Cambia la percentuale:" },
  en: { h: "Discount of the sign of the moment", n: "The page “{sign}, it's your turn” shows a code that is good only while the Sun is in that sign, once per person. The sign changes by itself. The twelve codes are listed in Discount codes.", on: "Discount on", pc: "Discount %", now: "Today's code", until: "Codes ready until", again: "After that date press Save again.", page: "Open the page", exists: "You already have a code with this name. Change the percentage:" },
  pl: { h: "Rabat znaku miesiąca", n: "Na stronie „{znak}, Twoja kolej” pojawia się kod ważny tylko wtedy, gdy Słońce jest w tym znaku, raz na osobę. Znak zmienia się sam. Dwanaście kodów widać w Kodach rabatowych.", on: "Rabat włączony", pc: "Rabat %", now: "Dzisiejszy kod", until: "Kody gotowe do", again: "Po tej dacie zapisz jeszcze raz.", page: "Otwórz stronę", exists: "Masz już kod o tej nazwie. Zmień procent:" },
};
const signToday = (d = new Date()) => SIGNS[Math.floor(eclipticLongitude("Sun", d) / 30) % 12]!;

export function ShopPerks({ look, bag, club, gifts, feast }: { look: LookPrice; bag: BagMail; club: ClubGiftsCfg; gifts: PointGiftsCfg; feast: SignFeastCfg }) {
  const loc = useLocale(), t = L[(loc in L ? loc : "en") as keyof typeof L], toast = useToast(), [pending, start] = useTransition();
  const [l, setL] = useState(look), [b, setB] = useState(bag), [c, setC] = useState(club), [g, setG] = useState(gifts), [fe, setFe] = useState(feast), tf = F[(loc in F ? loc : "en") as keyof typeof F], tg = G[(loc in G ? loc : "en") as keyof typeof G];
  const save = (key: string, v: unknown) => start(async () => { const r = await setSetting(key, v); r.ok ? toast(t.saved) : toast(r.error, "error"); });
  const saveFeast = (v: SignFeastCfg) => start(async () => { const r = await saveSignFeast(v.on, v.percent); if (r.ok) { setFe({ ...v, until: r.until ?? "" }); toast(t.saved); } else toast(r.error.startsWith("exists") ? `${tf.exists} ${r.error.slice(8)}` : r.error, "error"); });
  const buttons = (key: string, v: unknown, reset: () => void) => (
    <div className="flex flex-wrap items-end gap-2">
      <button type="button" disabled={pending} className={btnPrimary} onClick={() => save(key, v)}>{t.save}</button>
      <button type="button" disabled={pending} className={btnGhost} onClick={reset}>{t.reset}</button>
    </div>
  );
  const note = "mt-1 max-w-3xl text-[14px] leading-relaxed text-black/60 dark:text-white/60", head = "text-[16px] font-medium";
  const num = (value: number, min: number, max: number, set: (n: number) => void) => <NumInput type="number" min={min} max={max} value={value} onChange={(e) => set(Math.min(max, Math.max(0, Math.round(Number(e.target.value) || 0))))} className={inputClass} />;
  return (
    <Card title={t.title} className="mb-8">
      <p className={note}>{t.lead} <Link href="/admin/options#t-shop" className="border-b border-current">{t.sw}</Link></p>
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <section><h3 className={head}>{t.look}</h3><p className={note}>{t.lookNote}</p>
          <div className="mt-4 grid grid-cols-2 gap-4"><Field label={t.percent}>{num(l.percent, 1, 50, (percent) => setL({ ...l, percent }))}</Field><Field label={t.pieces}>{num(l.pieces, 2, 6, (pieces) => setL({ ...l, pieces }))}</Field></div>
          <div className="mt-4">{buttons("look_price", { percent: Math.max(1, l.percent), pieces: Math.max(2, l.pieces) }, () => { setL(LOOK_PRICE); save("look_price", LOOK_PRICE); })}</div>
        </section>
        <section><h3 className={head}>{t.bag}</h3><p className={note}>{t.bagNote}</p>
          <div className="mt-4 grid grid-cols-2 gap-4"><Field label={t.hours}>{num(b.hours, 1, 72, (hours) => setB({ hours }))}</Field></div>
          <div className="mt-4">{buttons("bag_mail", { hours: Math.max(1, b.hours) }, () => { setB(BAG_MAIL); save("bag_mail", BAG_MAIL); })}</div>
        </section>
        <section className="border-t border-black/[0.06] pt-8 lg:col-span-2 dark:border-white/10"><h3 className={head}>{t.club}</h3><p className={note}>{t.clubNote}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {t.circle.map((name, i) => (
              <div key={name} className="rounded-xl border border-black/[0.08] p-4 dark:border-white/10"><p className="mb-3 text-[15px] font-medium">{name}</p>
                <div className="grid grid-cols-2 gap-3"><Field label={t.percent}>{num(c.percent[i]!, 0, 50, (x) => setC({ ...c, percent: c.percent.map((y, j) => (j === i ? x : y)) }))}</Field><Field label={t.points}>{num(c.points[i]!, 0, 2000, (x) => setC({ ...c, points: c.points.map((y, j) => (j === i ? x : y)) }))}</Field></div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid max-w-xs"><Field label={t.days}>{num(c.days, 7, 730, (days) => setC({ ...c, days }))}</Field></div>
          <div className="mt-4">{buttons("club_gifts", { ...c, days: Math.max(7, c.days) }, () => { setC(CLUB_GIFTS); save("club_gifts", CLUB_GIFTS); })}</div>
        </section>
        <section id="gift" className="scroll-mt-28 border-t border-black/[0.06] pt-8 lg:col-span-2 dark:border-white/10"><h3 className={head}>{tg.h}</h3><p className={note}>{tg.n}</p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">{([["min", 1, 1000], ["max", 1, 5000], ["month", 1, 20000], ["days", 1, 180]] as const).map(([k, lo, hi]) => <Field key={k} label={tg[k]}>{num(g[k], lo, hi, (x) => setG({ ...g, [k]: x }))}</Field>)}</div>
          <div className="mt-4">{buttons("point_gifts", normalizePointGifts(g), () => { setG(POINT_GIFTS); save("point_gifts", POINT_GIFTS); })}</div>
        </section>
        <section id="feast" className="scroll-mt-28 border-t border-black/[0.06] pt-8 lg:col-span-2 dark:border-white/10"><h3 className={head}>{tf.h}</h3><p className={note}>{tf.n}</p>
          <label className="mt-4 flex min-h-11 w-fit cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" checked={fe.on} onChange={(e) => setFe({ ...fe, on: e.target.checked })} className="h-5 w-5 accent-[#C9A46A]" />{tf.on}</label>
          <div className="mt-3 grid max-w-xs"><Field label={tf.pc}>{num(fe.percent, 1, 50, (percent) => setFe({ ...fe, percent }))}</Field></div>
          {fe.on && fe.until && <p className={note}>{tf.now}: <strong>{feastCode(signToday(), fe.percent)}</strong>. {tf.until} {new Date(fe.until).toLocaleDateString(loc)}. {tf.again}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2"><button type="button" disabled={pending} className={btnPrimary} onClick={() => saveFeast({ ...fe, percent: Math.max(1, fe.percent) })}>{t.save}</button><button type="button" disabled={pending} className={btnGhost} onClick={() => { setFe(SIGN_FEAST); saveFeast(SIGN_FEAST); }}>{t.reset}</button><Link href="/venus/feast" className="inline-flex min-h-11 items-center px-2 text-[15px] underline underline-offset-4">{tf.page}</Link></div>
        </section>
      </div>
    </Card>
  );
}

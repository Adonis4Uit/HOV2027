"use client";
// Admin › Social: the sentence of the day (C16) for the next two weeks. The house writes it from the sky; the owner can write hers, and take the picture for the Stories.
import { useLocale } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { savePicture, serifOf } from "@/components/cycles/save";
import { storyPicture } from "@/components/cycles/story";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import type { SkyOwn } from "@/lib/sky-sentence";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

const LANGS = ["pl", "en", "it"] as const;
type L = (typeof LANGS)[number];
type L3 = Record<L, string>;
/** One day: its date, the house's sentence and the reason, in the three languages. */
export type SkyDay = { iso: string; angle: number; date: L3; text: L3; why: L3 };
const T = {
  it: { title: "Il cielo in una riga", lead: "Una frase al giorno, la stessa sul sito, nella HOV APP e nelle Storie. House of Venus la scrive dal cielo vero; qui puoi scrivere la tua per un giorno preciso, oppure lasciare quella in grigio.", now: "Oggi", own: "Tua", house: "Di House of Venus", save: "Salva la frase", back: "Torna a quella di House of Venus", saved: "Frase salvata", see: "Apri la pagina", pic: "Immagine per le Storie", all3: "Scrivila in tutte e tre le lingue: dove manca resta quella di House of Venus." },
  en: { title: "The sky in one line", lead: "One sentence a day, the same on the site, in the HOV APP and in the Stories. House of Venus writes it from the real sky; here you can write your own for a certain day, or leave the grey one.", now: "Today", own: "Yours", house: "Of House of Venus", save: "Save the sentence", back: "Back to the one of House of Venus", saved: "Sentence saved", see: "Open the page", pic: "Picture for the Stories", all3: "Write it in all three languages: where it is missing, the one of House of Venus stays." },
  pl: { title: "Niebo w jednym zdaniu", lead: "Jedno zdanie dziennie, takie samo na stronie, w HOV APP i w relacjach. Dom pisze je z prawdziwego nieba; tu możesz wpisać własne na wybrany dzień albo zostawić szare.", now: "Dzisiaj", own: "Twoje", house: "House of Venus", save: "Zapisz zdanie", back: "Wróć do zdania House of Venus", saved: "Zdanie zapisane", see: "Otwórz stronę", pic: "Obrazek do relacji", all3: "Wpisz je w trzech językach: gdzie go brakuje, zostaje zdanie House of Venus." },
};

export function SkyLinesCard({ own: saved, days }: { own: SkyOwn; days: SkyDay[] }) {
  const loc = useLocale() as L, t = T[loc] ?? T.en, toast = useToast(), [pending, start] = useTransition(), serif = useRef<HTMLSpanElement>(null);
  const [own, setOwn] = useState(saved), [iso, setIso] = useState(days[0]!.iso), [v, setV] = useState<Partial<L3>>(saved[days[0]!.iso] ?? {}), day = days.find((d) => d.iso === iso)!;
  const store = (next: SkyOwn) => start(async () => { const r = await setSetting("sky_lines", { own: next }); if (r.ok) { setOwn(next); toast(t.saved); } else toast(r.error, "error"); });
  const without = () => Object.fromEntries(Object.entries(own).filter(([k]) => k !== iso));
  const save = () => { const c = Object.fromEntries(LANGS.map((l) => [l, (v[l] ?? "").trim()]).filter(([, x]) => x)) as Partial<L3>; store(Object.keys(c).length ? { ...without(), [iso]: c } : without()); };
  const picture = async (l: L) => savePicture(await storyPicture({ serif: serifOf(serif.current), kicker: day.date[l], rows: [{ text: v[l]?.trim() || day.text[l] }], foot: day.why[l], moon: day.angle }), `hov-${iso}-${l}`, "jpg");
  const some = LANGS.some((l) => v[l]?.trim()), full = LANGS.every((l) => v[l]?.trim());
  return (
    <Card title={t.title} className="mb-6">
      <span ref={serif} aria-hidden className="font-display" />
      <p className="max-w-3xl text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <ul className="max-h-[430px] space-y-1.5 overflow-y-auto pr-1">
          {days.map((d, i) => { const mine = own[d.iso]; return <li key={d.iso}><button type="button" aria-pressed={d.iso === iso} onClick={() => { setIso(d.iso); setV(own[d.iso] ?? {}); }} className={cn("block w-full rounded-xl border p-3.5 text-left transition-colors", d.iso === iso ? "border-[#C6A15B] bg-[#C6A15B]/10" : "border-black/10 hover:border-black/30 dark:border-white/12 dark:hover:border-white/35")}><span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-black/55 dark:text-white/55"><span>{i === 0 ? `${t.now}, ` : ""}{d.date[loc] ?? d.date.en}</span><span className={cn(mine && "font-medium text-[#8a6d2f] dark:text-[#E7CB93]")}>{mine ? t.own : t.house}</span></span><span className="mt-1 block text-[15px] leading-snug">{mine?.[loc] ?? d.text[loc] ?? d.text.en}</span></button></li>; })}
        </ul>
        <div>
          <p className="mb-4 text-sm"><span className="font-medium">{day.date[loc] ?? day.date.en}</span>, {day.why[loc] ?? day.why.en}</p>
          <div className="space-y-4">{LANGS.map((l) => <Field key={l} label={l.toUpperCase()}><input value={v[l] ?? ""} maxLength={160} placeholder={day.text[l]} onChange={(e) => setV({ ...v, [l]: e.target.value })} className={inputClass} /></Field>)}</div>
          {some && !full && <p className="mt-3 text-xs text-black/60 dark:text-white/60">{t.all3}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" disabled={pending} onClick={save} className={btnPrimary}>{t.save}</button>
            {own[iso] && <button type="button" disabled={pending} onClick={() => { setV({}); store(without()); }} className={btnGhost}>{t.back}</button>}
            <Link href="/astrology/one-line" className={btnGhost}>{t.see}</Link>
          </div>
          <p className="mt-7 text-sm font-medium">{t.pic}</p>
          <div className="mt-2 flex flex-wrap gap-2">{LANGS.map((l) => <button key={l} type="button" onClick={() => void picture(l)} className={btnGhost}>{l.toUpperCase()}</button>)}</div>
        </div>
      </div>
    </Card>
  );
}

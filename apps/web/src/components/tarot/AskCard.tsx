"use client";
// «Ask the card» (idea 28): one arcanum, as many questions as you like. The answers are the card's own texts (Admin › Oracle and
// the 22 energies), chosen by the subject of the question. Everything happens in the browser: questions are not sent anywhere.
import { DeckBack } from "@/components/matrix/CardBack";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { DelicateNote, useDelicate } from "@/components/ui/Delicate";
import { DeckFace } from "@/components/matrix/DeckBits";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { pickLang } from "@/lib/tarot";

export type CardTalk = Record<number, { plus: string; minus: string; love: string; money: string; aff: string }>;
const TOPICS = ["day", "love", "work", "style", "avoid", "phrase"] as const;
type Topic = (typeof TOPICS)[number];
const WORDS: [Topic, RegExp][] = [
  ["style", /(?:^|[\s,.;:?!'’])(met+(o|ere|ermi|iamo)|indoss|vest(o|ire|irmi|ito|iti)|abit|colore|colori|look|scarp|stile|outfit|wear|dress|clothes|shoes|colou?r|style|założ|zaloz|ubra|ubrać|ubrac|sukien|kolor|buty|stylizac|strój|stroj)/i],
  ["love", /(?:^|[\s,.;:?!'’])(amor|amare|lui|lei|ragazz|marito|moglie|relazion|coppia|cuore|appuntament|sposa|love|him|her|boyfriend|girlfriend|husband|wife|heart|relationship|marry|miłoś|milos|kocha|chłopak|chlopak|mąż|maz|żona|zona|związ|zwiaz|serc|randk)/i],
  ["work", /(?:^|[\s,.;:?!'’])(lavor|soldi|denaro|capo|carrier|colloqu|progett|affar|guadagn|work|job|money|boss|career|project|business|interview|prac|pieni|szef|karier|projekt|firm|zarob)/i],
  ["avoid", /(?:^|[\s,.;:?!'’])(evit|attent|rischi|paura|sbagli|errore|avoid|careful|risk|afraid|mistake|unika|uważ|uwaz|ryzyk|boję|boje|błąd|blad)/i],
  ["phrase", /(?:^|[\s,.;:?!'’])(frase|afferma|mantra|coraggio|sentence|affirm|zdani|afirmac)/i],
];

export function AskCard({ talk }: { talk: CardTalk }) {
  const t = useTranslations("AskCard"), { arcanum } = useOracle(), lang = pickLang(useLocale());
  const [n, setN] = useState(0), [q, setQ] = useState(""), [log, setLog] = useState<{ q: string; k: Topic; id: number }[]>([]), dl = useDelicate(q);
  const a = n ? arcanum(n) : null, e = n ? talk[n] : undefined;
  const draw = () => { let x = n; while (x === n) x = 1 + Math.floor(Math.random() * 22); setN(x); setLog([]); };
  const ask = (text: string, k: Topic) => setLog((l) => [...l, { q: text, k, id: Date.now() + l.length }].slice(-8));
  const say = (k: Topic) => (!a || !e ? "" : { day: e.plus, love: e.love, work: e.money, style: a.style[lang], avoid: `${e.minus} ${a.shadow[lang]}`, phrase: `«${e.aff}»` }[k]);
  const send = () => { const s = q.trim(); if (!s || dl.kind) return; ask(s, WORDS.find(([, r]) => r.test(s))?.[0] ?? "day"); setQ(""); };
  return (
    <div className="overflow-hidden rounded-[26px] bg-[radial-gradient(90%_80%_at_20%_20%,#3b1630,#120810)] text-[#F3E9DD]">
      <div className="grid gap-8 p-6 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:gap-12 md:p-12">
        <div className="mx-auto w-full max-w-[230px] md:max-w-none">
          <button type="button" onClick={draw} aria-label={n ? t("again") : t("draw")} className="group block w-full [perspective:1100px]">
            <span key={n} className={cn("relative block aspect-[2/3] overflow-hidden rounded-2xl border border-[#C9A46A]/50 shadow-[0_30px_60px_-20px_rgba(0,0,0,.8)] transition-transform duration-500 group-hover:-translate-y-1", n > 0 && "hov-askcard")}>
              {a ? <DeckFace n={n} sizes="300px" className="absolute inset-0" /> : <DeckBack className="rounded-none" />}
            </span>
          </button>
          <button type="button" onClick={draw} className="mt-5 min-h-12 w-full rounded-full bg-[#C9A46A] px-6 text-[15px] text-[#1A0A14] hover:bg-[#d8b67e]">{n ? t("again") : t("draw")}</button>
        </div>
        <div className={cn("flex min-w-0 flex-col", !a && "md:justify-center md:pb-16")}>
          <h2 className="font-display text-[clamp(2.2rem,5vw,3.8rem)] leading-[0.98]">{a ? a.name[lang] : t("title")}</h2>
          {!a && <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-white/80">{t("lead")}</p>}
          {a && <>
            <div aria-live="polite" className="mt-5 space-y-5">{log.map((x) => <div key={x.id} className="hov-two-in"><p className="text-[15px] text-[#E3C287]">{x.q}</p><p className="mt-1.5 max-w-xl text-[17px] leading-relaxed"><span className="text-white/65">{t(`openers.${x.k}`)}</span> {say(x.k)}</p></div>)}</div>
            <div className="mt-6 flex flex-wrap gap-2">{TOPICS.filter((k) => !log.some((x) => x.k === k)).map((k) => <button key={k} type="button" onClick={() => ask(t(`q.${k}`), k)} className="min-h-11 rounded-full border border-white/25 px-4 text-left text-[15px] transition-colors hover:border-[#C9A46A]">{t(`q.${k}`)}</button>)}</div>
            <form onSubmit={(ev) => { ev.preventDefault(); send(); }} className="mt-5 flex max-w-xl gap-2"><input value={q} onChange={(ev) => setQ(ev.target.value.slice(0, 160))} placeholder={t("ph")} aria-label={t("ph")} className="h-12 min-w-0 flex-1 rounded-full border border-white/25 bg-white/10 px-5 text-[16px] outline-none placeholder:text-white/50 focus:border-[#C9A46A]" /><button type="submit" className="h-12 shrink-0 rounded-full border border-[#C9A46A] px-5 text-[15px] text-[#F3E3BC]">{t("ask")}</button></form>
            {dl.kind && <DelicateNote kind={dl.kind} dark other className="mt-4 max-w-xl" />}
            <p className="mt-4 text-[13px] text-white/60">{t("more")}</p>
          </>}
        </div>
      </div>
    </div>
  );
}

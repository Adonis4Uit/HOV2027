"use client";
// G18 (switch «readWell»): «Does it read well?» under the editor of an article or a page, for the three languages at once. A touch on a remark shows the passage in the text. The title is really laid out at the width of a phone and of a computer, to see where it breaks.
import { useLocale } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { readWell, type RwIssue, type RwLang } from "@/lib/read-well";
import { btnGhost, Card } from "./ui";

const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  title: l("Czy dobrze się czyta?", "Does it read well?", "Si legge bene?"), go: l("Sprawdź", "Check", "Controlla"), again: l("Sprawdź ponownie", "Check again", "Ricontrolla"), lead: l("Długie zdania, powtórzone słowa, tytuły, które źle się łamią. We wszystkich trzech językach.", "Long sentences, repeated words, titles that break badly. In all three languages.", "Frasi lunghe, parole ripetute, titoli che vanno a capo male. In tutte e tre le lingue."), good: l("Czyta się dobrze.", "It reads well.", "Si legge bene."), empty: l("Brak tekstu w tym języku.", "No text in this language.", "Manca il testo in questa lingua."),
  words: l("słów", "words", "parole"), avg: l("słów w zdaniu", "words in a sentence", "parole per frase"), see: l("Pokaż w tekście", "Show it in the text", "Mostra nel testo"),
  long: l("Zdanie ma {n} słów. Podziel je na dwa.", "This sentence has {n} words. Split it in two.", "Questa frase ha {n} parole. Dividila in due."), repeat: l("«{w}» wraca trzy razy na krótkim odcinku.", "«{w}» comes back three times in a few lines.", "«{w}» torna tre volte in poche righe."), twice: l("«{w}» napisane dwa razy z rzędu.", "«{w}» is written twice in a row.", "«{w}» è scritto due volte di fila."), wall: l("Akapit ma {n} słów. Na telefonie to ściana.", "This paragraph has {n} words. On a phone it is a wall.", "Questo paragrafo ha {n} parole. Sul telefono è un muro."), start: l("Trzy zdania z rzędu zaczynają się od «{w}».", "Three sentences in a row begin with «{w}».", "Tre frasi di fila cominciano con «{w}»."), space: l("Odstęp przy znaku interpunkcyjnym albo podwójna spacja.", "A space beside a punctuation mark, or a double space.", "Uno spazio vicino alla punteggiatura, o uno spazio doppio."), mark: l("Znak {w} nie ma pary.", "The mark {w} is not closed.", "Il segno {w} non è chiuso."), caps: l("Wiele słów wielkimi literami.", "Many words in capital letters.", "Molte parole in maiuscolo."), brand: l("«{w}»: marka to «House of Venus».", "«{w}»: the brand is «House of Venus».", "«{w}»: il marchio è «House of Venus»."), link: l("Link «{w}» donikąd nie prowadzi.", "The link «{w}» leads nowhere.", "Il collegamento «{w}» non porta da nessuna parte."),
  tEnd: l("{d}: ostatni wiersz tytułu to samo «{w}».", "{d}: the last line of the title is only «{w}».", "{d}: l'ultima riga del titolo è solo «{w}»."), tMany: l("{d}: tytuł zajmuje {n} wierszy.", "{d}: the title takes {n} lines.", "{d}: il titolo occupa {n} righe."), tHang: l("{d}: wiersz tytułu kończy się na «{w}».", "{d}: a line of the title ends with «{w}».", "{d}: una riga del titolo finisce con «{w}»."), phone: l("Telefon", "Phone", "Telefono"), desk: l("Komputer", "Computer", "Computer"),
};
const NAMES = { pl: "Polski", en: "English", it: "Italiano" } as const;
type TitleNote = { k: "tEnd" | "tMany" | "tHang"; d: "phone" | "desk"; w?: string; n?: number };

/** The title set as on the page of the article; the lines are read from the browser. */
function Ruler({ title, onNotes }: { title: string; onNotes: (n: TitleNote[]) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const e = box.current; if (!e) return; const out: TitleNote[] = [];
    for (const [d, el] of [["phone", e.children[0]], ["desk", e.children[1]]] as const) {
      const lines: string[][] = []; let y = NaN; for (const s of Array.from(el!.children) as HTMLElement[]) { const top = s.offsetTop; if (Number.isNaN(y) || Math.abs(top - y) > 6) { lines.push([]); y = top; } lines.at(-1)!.push(s.textContent!.trim()); }
      const last = lines.at(-1); if (lines.length > 1 && last?.length === 1 && last[0]!.length < 9) out.push({ k: "tEnd", d, w: last[0] }); if (lines.length > (d === "phone" ? 5 : 3)) out.push({ k: "tMany", d, n: lines.length });
      const hang = lines.slice(0, -1).find((x) => x.length > 1 && x.at(-1)!.replace(/[^\p{L}]/gu, "").length === 1); if (hang) out.push({ k: "tHang", d, w: hang.at(-1) });
    }
    onNotes(out);
  }, [title, onNotes]);
  const w = title.split(/\s+/).filter(Boolean).map((x, i) => <span key={i}>{x} </span>);
  return <div ref={box} aria-hidden="true" className="pointer-events-none invisible absolute top-0 left-0 h-0 overflow-hidden"><p className="relative w-[342px] font-display text-[40px] leading-none text-balance">{w}</p><p className="relative w-[960px] font-display text-[76px] leading-none text-balance">{w}</p></div>;
}

function One({ lang, title, text, onShow }: { lang: RwLang; title: string; text: string; onShow: (at: string) => void }) {
  const L = adminLang(useLocale()), t = (k: keyof typeof X, v?: { n?: number; w?: string; d?: string }) => X[k][L].replace("{n}", String(v?.n ?? "")).replace("{w}", v?.w ?? "").replace("{d}", v?.d ?? ""), r = useMemo(() => readWell(text, lang), [text, lang]), [tn, setTn] = useState<TitleNote[]>([]);
  if (!text.trim() && !title.trim()) return <section><h3 className="font-display text-2xl leading-tight">{NAMES[lang]}</h3><p className="mt-1 text-[15px] opacity-65">{t("empty")}</p></section>;
  const row = (x: RwIssue, i: number) => <li key={i} className="border-t border-black/10 py-3 dark:border-white/10"><p className="text-[16px] leading-snug">{t(x.k, x)}</p><p lang={lang} className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-black/60 dark:text-white/60">{x.at}</p><button type="button" onClick={() => onShow(x.at)} className="mt-1 min-h-9 text-[15px] underline underline-offset-4">{t("see")}</button></li>;
  return (
    <section className="relative"><h3 className="font-display text-2xl leading-tight">{NAMES[lang]}</h3><p className="mt-1 text-[15px] text-black/60 dark:text-white/60">{r.words} {t("words")}{r.avg > 0 && `, ${r.avg.toLocaleString(L)} ${t("avg")}`}</p><Ruler title={title} onNotes={setTn} />
      {!r.issues.length && !tn.length ? <p className="mt-3 text-[16px]">{t("good")}</p> : <ul className="mt-3">{tn.map((x, i) => <li key={`t${i}`} className="border-t border-black/10 py-3 text-[16px] leading-snug dark:border-white/10">{t(x.k, { ...x, d: X[x.d][L] })}</li>)}{r.issues.slice(0, 14).map(row)}</ul>}
    </section>
  );
}

export function ReadWell({ title, body, onLang }: { title: Partial<Record<RwLang, string>>; body: Partial<Record<RwLang, string>>; /** Opens the language in the editor. */ onLang: (l: RwLang) => void }) {
  const on = useFeature("readWell"), L = adminLang(useLocale()), [snap, setSnap] = useState<{ title: typeof title; body: typeof body } | null>(null);
  if (!on) return null;
  const show = (lang: RwLang, at: string) => { onLang(lang); setTimeout(() => { const probe = at.replace(/[*_]/g, "").split(/\s+/); for (const a of Array.from(document.querySelectorAll("textarea"))) { for (let n = Math.min(probe.length, 9); n >= 2; n--) { const i = a.value.indexOf(probe.slice(0, n).join(" ")); if (i < 0) continue; const end = Math.min(a.value.length, i + at.length); a.focus(); a.setSelectionRange(i, end); a.scrollTop = Math.max(0, (i / Math.max(1, a.value.length)) * a.scrollHeight - a.clientHeight / 2); a.scrollIntoView({ block: "center", behavior: "smooth" }); return; } } }, 120); };
  return (
    <Card title={X.title[L]}><p className="text-[15px] text-black/65 dark:text-white/65">{X.lead[L]}</p><button type="button" onClick={() => setSnap({ title: { ...title }, body: { ...body } })} className={cn(btnGhost, "mt-3")}>{X[snap ? "again" : "go"][L]}</button>
      {snap && <div className="mt-6 grid gap-8 lg:grid-cols-3">{(["pl", "en", "it"] as const).map((k) => <One key={k} lang={k} title={snap.title[k] ?? ""} text={snap.body[k] ?? ""} onShow={(at) => show(k, at)} />)}</div>}</Card>
  );
}

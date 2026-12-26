"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { SHEET_DEFAULT, type SheetAbout, type SheetCfg, type SheetRooms } from "@/lib/sheet";
import type { Lang } from "@/lib/tarot";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

/** Admin › Numerology and Matrix, Astrology › Rooms (N67, N71): what each reading shows. */
type L3 = Record<Lang, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const X = {
  lead: l("Czytania z mózgu House of Venus, każde klasyczne i Couture. Bezpłatne i bez AI; płatne poziomy, jeśli są, stoją pod spodem.", "Readings from the brain of House of Venus, each classic and Couture. Free and without AI; the paid levels, where there are any, stand below.", "Letture dal cervello di House of Venus, ognuna classica e Couture. Gratuite e senza AI; i livelli a pagamento, dove ci sono, stanno sotto."),
  prices: l("Ceny w Venus Point: HOV APP › Dostęp › Głębokie odczyty", "Prices in Venus Point: HOV APP › Access › Deep readings", "Prezzi in Venus Point: HOV APP › Accesso › Letture profonde"),
  pages: l("Strony Couture włącza się w zakładce Włącz / wyłącz.", "The Couture pages are switched in the On / off tab.", "Le pagine Couture si accendono nella scheda Acceso / spento."),
  save: l("Zapisz", "Save", "Salva"), undo: l("Cofnij zmiany", "Undo the changes", "Annulla le modifiche"), reset: l("Domyślne opcje", "Default options", "Opzioni predefinite"), saved: l("Pokoje zapisane", "Rooms saved", "Sale salvate"), changed: l("Zmiany niezapisane", "Changes not saved", "Modifiche non salvate"),
};
const ROOMS: { a: SheetAbout; r: "classic" | "couture"; n: L3 }[] = [
  { a: "number", r: "classic", n: l("Numerologia", "Numerology", "Numerologia") }, { a: "number", r: "couture", n: l("Numerologia Couture", "Numerology Couture", "Numerologia Couture") },
  { a: "matrix", r: "classic", n: l("Matryca", "Matrix", "Matrice") }, { a: "matrix", r: "couture", n: l("Matryca Couture", "Matrix Couture", "Matrice Couture") },
  { a: "sky", r: "classic", n: l("Karta urodzenia", "Birth chart", "Carta natale") }, { a: "sky", r: "couture", n: l("Karta Couture", "Chart Couture", "Carta Couture") },
];
const same = (a: L3, b: L3): Record<SheetAbout, L3> => ({ number: a, matrix: b, sky: a });
/** The birth chart uses the same options for other chapters, and has no paid levels. */
const SKY: Partial<Record<keyof SheetCfg, L3 | null>> = { points: null, pairs: l("Aspekty między planetami", "Aspects between the planets", "Aspetti tra i pianeti"), name: l("Równowaga żywiołów", "Balance of the elements", "Equilibrio degli elementi"), line: l("Gwiazdy stałe", "Fixed stars", "Stelle fisse"), months: l("Pokolenie (Uran, Neptun, Pluton)", "The generation (Uranus, Neptune, Pluto)", "La generazione (Urano, Nettuno, Plutone)"), deep: null, deeper: null, talk: null };
const OPT: [keyof SheetCfg, Record<SheetAbout, L3>, ("classic" | "couture")?][] = [
  ["on", same(l("Czytanie włączone", "Reading on", "Lettura accesa"), l("Czytanie włączone", "Reading on", "Lettura accesa"))],
  ["points", same(l("Przycisk «Oblicz numerologię dla mody»", "Button «Work out the numerology for fashion»", "Pulsante «Calcola la numerologia per la moda»"), l("Przycisk «Oblicz Matrycę dla mody» i znaczenia o modzie pod liczbami", "Button «Work out the Matrix for fashion» and the fashion meanings under the numbers", "Pulsante «Calcola la Matrice per la moda» e significati per la moda sotto i numeri")), "couture"],
  ["pairs", same(l("Liczby między sobą", "The numbers among themselves", "I numeri tra loro"), l("Arkana między sobą", "The arcana among themselves", "Gli arcani tra loro")), "classic"],
  ["name", same(l("Co mówią litery imienia", "What the letters of the name say", "Che cosa dicono le lettere del nome"), l("Cztery linie rodu", "The four lines of the family", "Le quattro linee della famiglia")), "classic"],
  ["line", same(l("Cztery okresy życia", "The four periods of life", "I quattro periodi della vita"), l("Dekady życia", "The decades of life", "I decenni della vita"))],
  ["months", same(l("Dwanaście miesięcy", "The twelve months", "I dodici mesi"), l("Dwanaście miesięcy", "The twelve months", "I dodici mesi"))],
  ["steps", same(l("Małe kroki na koniec", "Small steps at the end", "Piccoli passi alla fine"), l("Małe kroki na koniec", "Small steps at the end", "Piccoli passi alla fine"))],
  ["bridge", same(l("Przejście do drugiego czytania", "Bridge to the other reading", "Ponte verso l'altra lettura"), l("Przejście do drugiego czytania", "Bridge to the other reading", "Ponte verso l'altra lettura"))],
  ["deep", same(l("Czytanie pogłębione (płatne)", "Deeper reading (paid)", "Lettura approfondita (a pagamento)"), l("Czytanie pogłębione (płatne)", "Deeper reading (paid)", "Lettura approfondita (a pagamento)"))],
  ["deeper", same(l("Czytanie najgłębsze (płatne)", "Deepest reading (paid)", "Lettura ancora più profonda (a pagamento)"), l("Czytanie najgłębsze (płatne)", "Deepest reading (paid)", "Lettura ancora più profonda (a pagamento)"))],
  ["talk", same(l("Rozmowa z liczbami (płatna za pytanie)", "Talk with the numbers (paid per question)", "Parla con i numeri (a pagamento per domanda)"), l("Rozmowa z Matrycą (płatna za pytanie)", "Talk with the Matrix (paid per question)", "Parla con la Matrice (a pagamento per domanda)"))],
];

export function SheetRoomsEditor({ initial, about = ["number", "matrix"] }: { initial: SheetRooms; /** Only the rooms of this area. */ about?: readonly SheetAbout[] }) {
  const L = useLocale() as Lang, t = (k: keyof typeof X) => X[k][L] ?? X[k].en, toast = useToast(), router = useRouter(), [pending, start] = useTransition(), [v, setV] = useState(initial), [was, setWas] = useState(() => JSON.stringify(initial)), dirty = JSON.stringify(v) !== was;
  const save = () => start(async () => { const r = await setSetting("reading_rooms", v); toast(r.ok ? t("saved") : `✗ ${r.error}`, r.ok ? "ok" : "error"); if (r.ok) { setWas(JSON.stringify(v)); router.refresh(); } });
  return (
    <div className="space-y-5 pb-24">
      <p className="max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t("lead")} {t("pages")}</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {ROOMS.filter((x) => about.includes(x.a)).map(({ a, r, n }) => (
          <Card key={a + r} title={n[L]}>
            {OPT.filter(([k, , only]) => (!only || r === only || (a === "sky" && k === "pairs")) && !(a === "sky" && (SKY[k] === null || (r === "couture" && ["line", "months"].includes(k))))).map(([k, name]) => { const on = v[a][r][k]; return (
              <button key={k} type="button" role="switch" aria-checked={on} disabled={k !== "on" && k !== "points" && !v[a][r].on} onClick={() => setV((x) => ({ ...x, [a]: { ...x[a], [r]: { ...x[a][r], [k]: !on } } }))} className="flex min-h-12 w-full items-center justify-between gap-4 border-b border-black/5 py-2.5 text-left text-[15px] last:border-0 disabled:opacity-45 dark:border-white/10">
                {((a === "sky" && SKY[k]) || name[a])[L]}<span aria-hidden className={cn("relative block h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} /></span>
              </button>
            ); })}
          </Card>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><button type="button" disabled={about.every((a) => JSON.stringify(v[a]) === JSON.stringify(SHEET_DEFAULT[a]))} onClick={() => setV((x) => ({ ...x, ...Object.fromEntries(about.map((a) => [a, SHEET_DEFAULT[a]])) }) as SheetRooms)} className={btnGhost}>↺ {t("reset")}</button>{!about.includes("sky") && <Link href="/admin/hovapp?tab=access" className="text-[14px] underline underline-offset-4">{t("prices")}</Link>}</div>
      {dirty && <div className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-xl dark:border-white/15 dark:bg-[#1C1A20]"><span className="px-2 text-[14px]">{t("changed")}</span><span className="flex gap-2"><button type="button" onClick={() => setV(JSON.parse(was) as SheetRooms)} className={btnGhost}>{t("undo")}</button><button type="button" disabled={pending} onClick={save} className={btnPrimary}>{t("save")}</button></span></div>}
    </div>
  );
}

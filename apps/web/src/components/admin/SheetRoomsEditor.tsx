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

/** Admin › Numerology and Matrix › Rooms (N67): what each of the four readings shows. */
type L3 = Record<Lang, string>;
const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const X = {
  lead: l("Cztery czytania z mózgu domu: numerologia i Matryca, każda klasyczna i Couture. Bezpłatne, bez AI; pod spodem płatne poziomy.", "Four readings from the brain of the house: numerology and Matrix, each classic and Couture. Free, no AI; the paid levels stand below.", "Quattro letture dal cervello della casa: numerologia e Matrice, ognuna classica e Couture. Gratuite, senza AI; sotto ci sono i livelli a pagamento."),
  prices: l("Ceny w Venus Point: HOV APP › Dostęp › Głębokie odczyty", "Prices in Venus Point: HOV APP › Access › Deep readings", "Prezzi in Venus Point: HOV APP › Accesso › Letture profonde"),
  pages: l("Strony Couture włącza się w zakładce Włącz / wyłącz.", "The Couture pages are switched in the On / off tab.", "Le pagine Couture si accendono nella scheda Acceso / spento."),
  save: l("Zapisz", "Save", "Salva"), undo: l("Cofnij zmiany", "Undo the changes", "Annulla le modifiche"), reset: l("Domyślne opcje", "Default options", "Opzioni predefinite"), saved: l("Pokoje zapisane", "Rooms saved", "Sale salvate"), changed: l("Zmiany niezapisane", "Changes not saved", "Modifiche non salvate"),
};
const ROOMS: { a: SheetAbout; r: "classic" | "couture"; n: L3 }[] = [
  { a: "number", r: "classic", n: l("Numerologia", "Numerology", "Numerologia") }, { a: "number", r: "couture", n: l("Numerologia Couture", "Numerology Couture", "Numerologia Couture") },
  { a: "matrix", r: "classic", n: l("Matryca", "Matrix", "Matrice") }, { a: "matrix", r: "couture", n: l("Matryca Couture", "Matrix Couture", "Matrice Couture") },
];
const same = (a: L3, b: L3): Record<SheetAbout, L3> => ({ number: a, matrix: b });
const OPT: [keyof SheetCfg, Record<SheetAbout, L3>, boolean?][] = [
  ["on", same(l("Czytanie włączone", "Reading on", "Lettura accesa"), l("Czytanie włączone", "Reading on", "Lettura accesa"))],
  ["pairs", same(l("Liczby między sobą", "The numbers among themselves", "I numeri tra loro"), l("Arkana między sobą", "The arcana among themselves", "Gli arcani tra loro")), true],
  ["name", same(l("Co mówią litery imienia", "What the letters of the name say", "Che cosa dicono le lettere del nome"), l("Cztery linie rodu", "The four lines of the family", "Le quattro linee della famiglia")), true],
  ["line", same(l("Cztery okresy życia", "The four periods of life", "I quattro periodi della vita"), l("Dekady życia", "The decades of life", "I decenni della vita"))],
  ["months", same(l("Dwanaście miesięcy", "The twelve months", "I dodici mesi"), l("Dwanaście miesięcy", "The twelve months", "I dodici mesi"))],
  ["steps", same(l("Małe kroki na koniec", "Small steps at the end", "Piccoli passi alla fine"), l("Małe kroki na koniec", "Small steps at the end", "Piccoli passi alla fine"))],
  ["bridge", same(l("Przejście do drugiego czytania", "Bridge to the other reading", "Ponte verso l'altra lettura"), l("Przejście do drugiego czytania", "Bridge to the other reading", "Ponte verso l'altra lettura"))],
  ["deep", same(l("Czytanie pogłębione (płatne)", "Deeper reading (paid)", "Lettura approfondita (a pagamento)"), l("Czytanie pogłębione (płatne)", "Deeper reading (paid)", "Lettura approfondita (a pagamento)"))],
  ["deeper", same(l("Czytanie najgłębsze (płatne)", "Deepest reading (paid)", "Lettura ancora più profonda (a pagamento)"), l("Czytanie najgłębsze (płatne)", "Deepest reading (paid)", "Lettura ancora più profonda (a pagamento)"))],
  ["talk", same(l("Rozmowa z liczbami (płatna za pytanie)", "Talk with the numbers (paid per question)", "Parla con i numeri (a pagamento per domanda)"), l("Rozmowa z Matrycą (płatna za pytanie)", "Talk with the Matrix (paid per question)", "Parla con la Matrice (a pagamento per domanda)"))],
];

export function SheetRoomsEditor({ initial }: { initial: SheetRooms }) {
  const L = useLocale() as Lang, t = (k: keyof typeof X) => X[k][L] ?? X[k].en, toast = useToast(), router = useRouter(), [pending, start] = useTransition(), [v, setV] = useState(initial), [was, setWas] = useState(() => JSON.stringify(initial)), dirty = JSON.stringify(v) !== was;
  const save = () => start(async () => { const r = await setSetting("reading_rooms", v); toast(r.ok ? t("saved") : `✗ ${r.error}`, r.ok ? "ok" : "error"); if (r.ok) { setWas(JSON.stringify(v)); router.refresh(); } });
  return (
    <div className="space-y-5 pb-24">
      <p className="max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t("lead")} {t("pages")}</p>
      <div className="grid gap-5 lg:grid-cols-2">
        {ROOMS.map(({ a, r, n }) => (
          <Card key={a + r} title={n[L]}>
            {OPT.filter(([, , classic]) => !classic || r === "classic").map(([k, name]) => { const on = v[a][r][k]; return (
              <button key={k} type="button" role="switch" aria-checked={on} disabled={k !== "on" && !v[a][r].on} onClick={() => setV((x) => ({ ...x, [a]: { ...x[a], [r]: { ...x[a][r], [k]: !on } } }))} className="flex min-h-12 w-full items-center justify-between gap-4 border-b border-black/5 py-2.5 text-left text-[15px] last:border-0 disabled:opacity-45 dark:border-white/10">
                {name[a][L]}<span aria-hidden className={cn("relative block h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} /></span>
              </button>
            ); })}
          </Card>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><button type="button" disabled={JSON.stringify(v) === JSON.stringify(SHEET_DEFAULT)} onClick={() => setV(SHEET_DEFAULT)} className={btnGhost}>↺ {t("reset")}</button><Link href="/admin/hovapp?tab=access" className="text-[14px] underline underline-offset-4">{t("prices")}</Link></div>
      {dirty && <div className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-xl dark:border-white/15 dark:bg-[#1C1A20]"><span className="px-2 text-[14px]">{t("changed")}</span><span className="flex gap-2"><button type="button" onClick={() => setV(JSON.parse(was) as SheetRooms)} className={btnGhost}>{t("undo")}</button><button type="button" disabled={pending} onClick={save} className={btnPrimary}>{t("save")}</button></span></div>}
    </div>
  );
}

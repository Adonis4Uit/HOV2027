"use client";
/** F6 (N90): the readings to write, by deadline. In the astrologer's panel and at the top of Admin, Readings. */
import { useLocale } from "next-intl";
import { useState } from "react";
import { useToast } from "@/components/admin/Toaster";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { PassReading } from "./PassReading";
import { Chip, dBtn, dField, dGhost, dRows, l, Nothing } from "../kit";

export type QueueRow = { id: string; n: number; kind: string; who: string; ask: string; at: string; due: string; own: boolean; started: string | null; by: string | null; byName: string; test: boolean };
const T = {
  late: l("Po terminie", "Past its day", "Oltre la scadenza"), today: l("Na dziś", "Due today", "Per oggi"), left: l("zostało dni: {n}", "days left: {n}", "giorni rimasti: {n}"), over: l("spóźnienie w dniach: {n}", "days late: {n}", "giorni di ritardo: {n}"),
  write: l("Napisz", "Write", "Scrivi"), go: l("Pisz dalej", "Go on writing", "Continua a scrivere"), take: l("Biorę to", "I take it", "La prendo io"), leave: l("Oddaj", "Give it back", "Lasciala"), mine: l("Twoje", "Yours", "Tua"), day: l("Termin", "Deadline", "Scadenza"), ordered: l("Zamówione", "Ordered", "Ordinata"),
  begun: l("Zaczęte", "Begun", "Iniziata"), other: l("Pisze ktoś z zespołu", "Somebody of the team is writing it", "La sta scrivendo un'altra persona"), test: l("Próba", "Trial", "Prova"), none: l("Wszystko napisane", "Everything is written", "Tutto scritto"), noneT: l("Gdy ktoś zamówi i opłaci odczyt, pojawi się tutaj z terminem.", "When somebody orders and pays for a reading it appears here with its deadline.", "Quando qualcuno ordina e paga una lettura, compare qui con la sua scadenza."),
  all: l("Wszystkie", "All", "Tutte"), my: l("Moje", "Mine", "Le mie"), free: l("Wolne", "Free", "Libere"), bad: l("Nie udało się zapisać", "It could not be saved", "Non è stato possibile salvare"), dayT: l("Bez zmiany: siedem dni od zamówienia.", "Unless changed: seven days from the order.", "Se non la cambi: sette giorni dall'ordine."), q: l("Pytanie", "Question", "Domanda"),
};
const DAY = 86_400_000;

export function ReadingQueue({ rows: first, uid, today }: { rows: QueueRow[]; uid: string; today: string }) {
  const L = (useLocale() as "pl"), t = (k: keyof typeof T, n?: number) => (T[k][L] ?? T[k].en).replace("{n}", String(n ?? "")), toast = useToast(), router = useRouter(), [rows, setRows] = useState(first), [f, setF] = useState<"all" | "my" | "free">("all");
  const put = async (r: QueueRow, db: object, own: Partial<QueueRow>) => { const old = rows; setRows(rows.map((x) => (x.id === r.id ? { ...x, ...own } : x))); const { error } = await supabaseBrowser().from("readings").update(db as never).eq("id", r.id); if (error) { setRows(old); toast(t("bad"), "error"); } else router.refresh(); };
  const shown = rows.filter((r) => f === "all" || (f === "my" ? r.by === uid : !r.by)).sort((a, b) => a.due.localeCompare(b.due)), date = (x: string) => new Date(`${x.slice(0, 10)}T12:00:00`).toLocaleDateString(L, { day: "numeric", month: "long" });
  if (!rows.length) return <Nothing title={t("none")} text={t("noneT")} />;
  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">{(["all", "my", "free"] as const).map((k) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={cn("min-h-11 rounded-full border px-5 text-[16px]", f === k ? "border-transparent bg-[var(--desk,#17151A)] text-white dark:bg-[#E8C27A] dark:text-[#1A0A14]" : "border-black/15 dark:border-white/20")}>{t(k)} {k === "all" ? rows.length : rows.filter((r) => (k === "my" ? r.by === uid : !r.by)).length}</button>)}</div>
      <ul className={dRows}>
        {shown.map((r) => { const left = Math.round((+new Date(r.due) - +new Date(today)) / DAY), mine = r.by === uid; return (
          <li key={r.id} className="grid gap-x-8 gap-y-4 py-6 md:grid-cols-[minmax(0,1fr)_15rem_auto] md:items-center">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2.5"><Chip tone={left < 0 ? "hot" : left < 2 ? "soon" : undefined}>{left < 0 ? t("over", -left) : left === 0 ? t("today") : t("left", left)}</Chip>{r.test && <Chip>{t("test")}</Chip>}{mine && <Chip tone="ok">{t("mine")}</Chip>}</p>
              <p className="mt-3 font-display text-[1.55rem] leading-tight">{r.who || `#${r.n}`}</p>
              <p className="mt-1 text-[16px] opacity-75">{r.kind} · #{r.n} · {t("ordered")} {date(r.at)}</p>
              {r.ask && <p className="mt-2 max-w-2xl text-[16px] leading-relaxed"><span className="opacity-70">{t("q")}:</span> {r.ask}</p>}
              {r.by && !mine && <p className="mt-2 text-[15px] opacity-75">{r.byName || t("other")}{r.started ? ` · ${t("begun")} ${date(r.started)}` : ""}</p>}
            </div>
            <label className="block text-[15px]"><span className="opacity-75">{t("day")}</span><input type="date" value={r.due} min={r.at.slice(0, 10)} onChange={(e) => { const v = e.target.value; if (v) void put(r, { due_on: v }, { due: v, own: true }); }} className={cn(dField, "mt-1.5")} />{!r.own && <span className="mt-1.5 block text-[14px] leading-snug opacity-70">{t("dayT")}</span>}</label>
            <div className="flex flex-wrap gap-2.5 md:flex-col">
              <Link href={`/admin/readings?write=${r.n}#r-${r.n}`} className={dBtn}>{t(r.started && mine ? "go" : "write")}</Link>
              {(!r.by || mine) && <button type="button" onClick={() => void put(r, mine ? { taken_by: null, started_at: null } : { taken_by: uid }, mine ? { by: null, started: null } : { by: uid })} className={dGhost}>{t(mine ? "leave" : "take")}</button>}
              <PassReading id={r.id} uid={uid} />
            </div>
          </li>
        ); })}
      </ul>
    </div>
  );
}

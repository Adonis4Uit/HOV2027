"use client";
// G13 (switch «pieceSteps»): the five steps of a garment that comes in. A strip in the card of the piece and a board with all the drafts: where each one is waiting and for how many days.
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { hereAdmin } from "@/lib/desks";
import { hintOf, nextStep, PIECE_STEPS, type PieceStep, STEP_TEXT, type StepPiece, type StepsRow } from "@/lib/piece-steps";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  title: l("Droga do sklepu", "The way to the shop", "La strada verso il negozio"), done: l("Gotowe", "Done", "Fatto"), all: l("Wszystkie", "All", "Tutti"), next: l("Następny krok", "Next step", "Prossimo passo"), publish: l("Otwórz i opublikuj", "Open and publish", "Apri e pubblica"), note: l("Notatka dla zespołu", "Note for the team", "Nota per il team"), ready: l("Karta rzeczy już to ma", "The card already has it", "La scheda ce l'ha già"),
  none: l("Żaden szkic nie czeka. Nowa rzecz pojawi się tutaj, gdy dodasz ją jako szkic.", "No draft is waiting. A new piece appears here when you add it as a draft.", "Nessuna bozza in attesa. Un capo nuovo compare qui quando lo aggiungi come bozza."), noneHere: l("Na tym etapie nic nie czeka.", "Nothing is waiting at this step.", "In questo passaggio non aspetta niente."), open: l("Otwórz", "Open", "Apri"), since: l("czeka", "waiting", "in attesa da"),
};
const days = (n: number, L: "pl" | "en" | "it") => (L === "it" ? (n === 1 ? "1 giorno" : `${n} giorni`) : L === "en" ? (n === 1 ? "1 day" : `${n} days`) : n === 1 ? "1 dzień" : `${n} dni`);
const table = () => supabaseBrowser().from("piece_steps" as never);

function useSteps() {
  const { profile } = useAuth(), toast = useToast();
  return async (row: StepsRow) => { const { error } = await table().upsert({ product_id: row.product_id, steps: row.steps, note: row.note || null, updated_at: new Date().toISOString() } as never); if (error) toast(error.message, "error"); return error ? null : (profile?.full_name ?? ""); };
}
const flip = (r: StepsRow, k: PieceStep, by?: string): StepsRow => { const s = { ...r.steps }; if (s[k]) delete s[k]; else s[k] = { at: new Date().toISOString(), ...(by && { by: by.slice(0, 60) }) }; return { ...r, steps: s }; };

/** In the card of the piece. */
export function PieceStepsStrip({ piece }: { piece: StepPiece }) {
  const L = adminLang(useLocale()), save = useSteps(), { profile } = useAuth(), [r, setR] = useState<StepsRow | null>(null);
  useEffect(() => { let on = true; void table().select("product_id, steps, note, updated_at").eq("product_id", piece.id).maybeSingle().then(({ data }) => { if (on) setR((data as unknown as StepsRow | null) ?? { product_id: piece.id, steps: {} }); }); return () => { on = false; }; }, [piece.id]);
  if (!r) return null;
  const put = async (n: StepsRow) => { const was = r; setR(n); if ((await save(n)) === null) setR(was); }, now = nextStep(piece, r.steps);
  return (
    <Card title={X.title[L]}>
      <ol className="grid gap-2 sm:grid-cols-5">{[...PIECE_STEPS, "published" as const].map((k, i) => { const on = k === "published" ? piece.status !== "draft" : !!r.steps[k], mark = k === "published" ? null : r.steps[k], body = <><span className={cn("grid h-9 w-9 place-items-center rounded-full text-[16px]", on ? "bg-[#B08D57] text-black" : now === k ? "border-2 border-[#B08D57]" : "border border-black/20 dark:border-white/25")}>{on ? <Icon name="check" className="h-4 w-4" /> : i + 1}</span><span className="mt-2 block text-[16px] font-medium">{STEP_TEXT[k].n[L]}</span><span className="mt-0.5 block text-[14.5px] leading-snug text-black/60 dark:text-white/60">{mark ? `${new Date(mark.at).toLocaleDateString(L, { day: "numeric", month: "short" })}${mark.by ? ` · ${mark.by}` : ""}` : k !== "published" && hintOf(piece, k) ? X.ready[L] : STEP_TEXT[k].d[L]}</span></>;
        return <li key={k}>{k === "published" ? <div className="p-3">{body}</div> : <button type="button" aria-pressed={on} onClick={() => void put(flip(r, k, profile?.full_name ?? undefined))} className="h-full w-full rounded-xl p-3 text-left transition hover:bg-black/[0.04] dark:hover:bg-white/5">{body}</button>}</li>; })}</ol>
      <label className="mt-4 block text-[15px]">{X.note[L]}<input value={r.note ?? ""} maxLength={1000} onChange={(e) => setR({ ...r, note: e.target.value })} onBlur={() => void save(r)} className={cn(inputClass, "mt-1.5")} /></label>
    </Card>
  );
}

/** The board: every draft under the step it is waiting for. */
export function PieceStepsBoard({ pieces, rows }: { pieces: StepPiece[]; rows: StepsRow[] }) {
  const L = adminLang(useLocale()), save = useSteps(), { profile } = useAuth(), [map, setMap] = useState(() => new Map(rows.map((r) => [r.product_id, r]))), [at, setAt] = useState<PieceStep | "published" | "">(""), [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), []);
  const list = pieces.map((p) => { const r = map.get(p.id) ?? { product_id: p.id, steps: {} }, last = Object.values(r.steps).map((x) => x?.at ?? "").sort().at(-1) || p.created_at; return { p, r, k: nextStep(p, r.steps), d: now ? Math.max(0, Math.floor((now - Date.parse(last)) / 864e5)) : 0 }; }).filter((x) => x.k).sort((a, b) => b.d - a.d), shown = at ? list.filter((x) => x.k === at) : list;
  const put = async (n: StepsRow) => { const was = map; setMap(new Map(map).set(n.product_id, n)); if ((await save(n)) === null) setMap(was); };
  if (!list.length) return <Card><p className="text-[16px]">{X.none[L]}</p></Card>;
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">{(["", ...PIECE_STEPS, "published"] as const).map((k) => { const n = k ? list.filter((x) => x.k === k).length : list.length; return <button key={k || "all"} type="button" aria-pressed={at === k} onClick={() => setAt(k)} className={cn("min-h-20 rounded-2xl border p-4 text-left transition", at === k ? "border-[#B08D57] bg-[#B08D57]/12" : "border-black/10 hover:border-black/30 dark:border-white/15 dark:hover:border-white/40")}><span className="block font-display text-3xl leading-none">{n}</span><span className="mt-1.5 block text-[15px]">{k ? STEP_TEXT[k].n[L] : X.all[L]}</span></button>; })}</div>
      {!shown.length ? <p className="mt-6 text-[16px]">{X.noneHere[L]}</p> : <ul className="mt-6 grid gap-4 lg:grid-cols-2">{shown.map(({ p, r, k, d }) => (
        <li key={p.id}><Card><div className="flex gap-4"><div className="h-28 w-21 shrink-0 overflow-hidden rounded-xl bg-black/5 dark:bg-white/10">{p.image && <img src={p.image} alt="" loading="lazy" className="h-full w-full object-cover" />}</div><div className="min-w-0 flex-1"><Link href={hereAdmin(`/admin/products/${p.id}`)} className="font-display text-xl leading-tight underline-offset-4 hover:underline">{p.title}</Link><p className="mt-1 text-[15px] text-black/60 dark:text-white/60">{X.next[L]}: <b className="font-medium text-black dark:text-white">{STEP_TEXT[k!].n[L]}</b>{d > 0 && ` · ${X.since[L]} ${days(d, L)}`}</p>{r.note && <p className="mt-1.5 text-[15px] leading-relaxed">{r.note}</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">{PIECE_STEPS.map((s) => <button key={s} type="button" aria-pressed={!!r.steps[s]} onClick={() => void put(flip(r, s, profile?.full_name ?? undefined))} className={cn("inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[15px] transition", r.steps[s] ? "border-transparent bg-[#B08D57] text-black" : "border-black/15 hover:border-black/40 dark:border-white/20 dark:hover:border-white/50")}>{r.steps[s] && <Icon name="check" className="h-3.5 w-3.5" />}{STEP_TEXT[s].n[L]}</button>)}</div>
          <Link href={hereAdmin(`/admin/products/${p.id}`)} className={cn(k === "published" ? btnPrimary : btnGhost, "mt-3 inline-flex items-center")}>{X[k === "published" ? "publish" : "open"][L]}</Link></div></div></Card></li>))}</ul>}
    </div>
  );
}

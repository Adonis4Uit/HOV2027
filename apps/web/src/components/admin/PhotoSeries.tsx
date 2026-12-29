"use client";
// Admin › Pieces › Photos in series (H56): twenty photos together, already divided by garment. Every group becomes a draft or joins a piece that exists.
import { useCallback, useEffect, useRef, useState } from "react";
import { ChoosePhoto, TakePhoto } from "@/components/ui/PhotoButtons";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { addPhotos, saveProduct } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { uploadImage } from "@/lib/files/upload";
import { divide, readShots, type Shot } from "@/lib/photo-series";
import type { PickPiece } from "@/lib/plan";
import { PiecePick } from "./PiecePick";
import { l, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, inputClass } from "./ui";

type Group = { id: string; shots: Shot[]; title: string; to: string; done?: string };
const T = {
  lead: l("Wybierz albo zrób zdjęcia kilku rzeczy po kolei. Panel dzieli je według pory i kolorów; Ty tylko sprawdzasz.", "Choose or take photos of several pieces one after another. The panel divides them by time and colour; you only check.", "Scegli o scatta le foto di più capi, uno dopo l'altro. Il pannello le divide per ora e colore; tu controlli soltanto."), read: l("Oglądam zdjęcie {n} z {m}…", "Looking at photo {n} of {m}…", "Guardo la foto {n} di {m}…"),
  how: [l("Mniej grup", "Fewer groups", "Meno gruppi"), l("Tak jak teraz", "As it is", "Così"), l("Więcej grup", "More groups", "Più gruppi")], piece: l("Rzecz {n}", "Piece {n}", "Capo {n}"), name: l("Nazwa szkicu", "Name of the draft", "Nome della bozza"), join: l("Połącz z poprzednią", "Join with the one before", "Unisci al precedente"), split: l("Podziel tutaj", "Divide here", "Dividi qui"), first: l("Na okładkę", "As the cover", "In copertina"), move: l("Przenieś do", "Move to", "Sposta in"), away: l("Usuń", "Remove", "Togli"), tap: l("Dotknij zdjęcia, żeby je przenieść, usunąć albo podzielić grupę.", "Tap a photo to move it, remove it or divide the group.", "Tocca una foto per spostarla, toglierla o dividere il gruppo."),
  new: l("Nowy szkic", "A new draft", "Una bozza nuova"), old: l("Dodaj do rzeczy, która już jest", "Add to a piece that exists", "Aggiungi a un capo che c'è già"), chosen: l("Do: {t}", "To: {t}", "In: {t}"), save: l("Zapisz {n}", "Save {n}", "Salva {n}"), busy: l("Wysyłam {n} z {m}…", "Sending {n} of {m}…", "Invio {n} di {m}…"), open: l("Otwórz", "Open", "Apri"), ready: l("Gotowe", "Done", "Fatto"), again: l("Kolejne zdjęcia", "More photos", "Altre foto"), full: l("Rzecz może mieć najwyżej 12 zdjęć.", "A piece can have at most 12 photos.", "Un capo può avere al massimo 12 foto."), bad: l("Nie udało się: {e}", "It did not work: {e}", "Non è riuscito: {e}"), sum: l("{p} zdjęć, {g} rzeczy", "{p} photos, {g} pieces", "{p} foto, {g} capi"), none: l("Tego pliku nie da się odczytać jako zdjęcia.", "These files could not be read as photos.", "Questi file non si leggono come foto."),
};
export function PhotoSeries({ pieces }: { pieces: PickPiece[] }) {
  const L = useL(), toast = useToast(), [shots, setShots] = useState<Shot[]>([]), [groups, setGroups] = useState<Group[]>([]), [how, setHow] = useState<0 | 1 | 2>(1), [read, setRead] = useState<[number, number] | null>(null), [busy, setBusy] = useState<[number, number] | null>(null), [pick, setPick] = useState(""), [into, setInto] = useState(""), bin = useRef<string[]>([]);
  useEffect(() => () => bin.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const make = useCallback((s: Shot[], h: 0 | 1 | 2) => divide(s, h).map((x): Group => ({ id: x[0]!.id, shots: x, title: "", to: "" })), []);
  const add = async (files: File[]) => {
    const list = files.filter((f) => f.type.startsWith("image/")).slice(0, 80); if (!list.length) return; setRead([0, list.length]);
    const got = await readShots(list, (n) => setRead([n, list.length])); setRead(null); if (!got.length) return toast(T.none[L], "error"); bin.current.push(...got.map((x) => x.url));
    const open = groups.filter((g) => !g.done), all = [...shots.filter((x) => open.some((g) => g.shots.includes(x))), ...got];
    setShots(all); setGroups([...groups, ...make(got, how)]);
  };
  const redo = (h: 0 | 1 | 2) => { setHow(h); const kept = groups.filter((g) => g.done), used = new Set(kept.flatMap((g) => g.shots.map((x) => x.id))); setGroups([...kept, ...make(shots.filter((x) => !used.has(x.id)), h)]); setPick(""); };
  const edit = (id: string, p: Partial<Group>) => setGroups((v) => v.map((g) => (g.id === id ? { ...g, ...p } : g)));
  const act = (g: Group, s: Shot, k: "first" | "split" | "away" | string) => {
    setPick(""); const i = g.shots.indexOf(s), rest = g.shots.filter((x) => x !== s);
    if (k === "first") return edit(g.id, { shots: [s, ...rest] });
    if (k === "split") return setGroups((v) => v.flatMap((x) => (x.id === g.id ? [{ ...x, shots: x.shots.slice(0, i) }, { id: crypto.randomUUID(), shots: x.shots.slice(i), title: "", to: "" }] : [x])));
    if (k === "away") { setShots((v) => v.filter((x) => x !== s)); return setGroups((v) => v.map((x) => (x.id === g.id ? { ...x, shots: rest } : x)).filter((x) => x.shots.length)); }
    setGroups((v) => v.map((x) => (x.id === g.id ? { ...x, shots: rest } : x.id === k ? { ...x, shots: [...x.shots, s] } : x)).filter((x) => x.shots.length));
  };
  const todo = groups.filter((g) => !g.done);
  const save = async () => {
    const total = todo.reduce((n, g) => n + Math.min(12, g.shots.length), 0); let sent = 0; setBusy([0, total]); setPick("");
    for (const g of todo) {
      const urls: string[] = [];
      for (const s of g.shots.slice(0, 12)) { const f = s.file, up = await uploadImage(`products/${crypto.randomUUID()}.${(f.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg"}`, f); setBusy([++sent, total]); if (up.ok) urls.push(up.url); else toast(T.bad[L].replace("{e}", up.error), "error"); }
      if (!urls.length) continue;
      const n = groups.indexOf(g) + 1, r = g.to ? await addPhotos(g.to, urls) : await saveProduct({ title: g.title.trim() || T.piece[L].replace("{n}", String(n)), slug: `draft-${g.id.slice(0, 8)}`, maker: "", origin: "", year: null, era: "", category: "dresses", size: "", price: 0, price_eur: null, fabric: "", color: "", condition: "", measurements: "", venus: [], tone: "plum", note: "", images: urls, status: "draft", is_new: true, sort: 0 });
      if (r.ok) edit(g.id, { done: g.to || ("id" in r && r.id ? r.id : "") }); else toast(T.bad[L].replace("{e}", r.error ?? ""), "error");
    }
    setBusy(null);
  };
  const buttons = <div className="flex flex-wrap gap-2"><TakePhoto cls={btnPrimary} onFiles={(f) => void add(f)} /><ChoosePhoto multiple cls={btnPrimary} onFiles={(f) => void add(f)} /></div>;
  return (
    <div>
      <p className="max-w-2xl text-[16px] leading-relaxed opacity-75">{T.lead[L]}</p>
      <div className="mt-5">{read ? <p role="status" className="text-[16px]">{T.read[L].replace("{n}", String(read[0])).replace("{m}", String(read[1]))}</p> : !busy && buttons}</div>
      {todo.length > 0 && <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><p className="text-[16px] font-medium">{T.sum[L].replace("{p}", String(todo.reduce((n, g) => n + g.shots.length, 0))).replace("{g}", String(todo.length))}</p><div role="group" className="flex rounded-full border border-black/12 p-1 dark:border-white/15">{([0, 1, 2] as const).map((h) => <button key={h} type="button" aria-pressed={h === how} disabled={!!busy} onClick={() => redo(h)} className={cn("min-h-10 rounded-full px-4 text-[15px]", h === how && "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black")}>{T.how[h]![L]}</button>)}</div><p className="text-[15px] opacity-65">{T.tap[L]}</p></div>}
      <ol className="mt-6 space-y-5">{groups.map((g, i) => (
        <li key={g.id} className={cn("rounded-2xl border border-black/[0.08] bg-white p-4 sm:p-6 dark:border-white/12 dark:bg-white/[0.03]", g.done && "opacity-65")}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><h2 className="font-display text-2xl">{T.piece[L].replace("{n}", String(i + 1))}</h2>{g.done !== undefined ? <><span className="inline-flex items-center gap-2 text-[15px]"><Icon name="check" className="h-4 w-4" />{T.ready[L]}</span>{g.done && <Link href={`/admin/products/${g.done}`} className={btnGhost}>{T.open[L]}</Link>}</> : i > 0 && !groups[i - 1]!.done && <button type="button" disabled={!!busy} onClick={() => setGroups((v) => v.flatMap((x, k) => (k === i - 1 ? [{ ...x, shots: [...x.shots, ...g.shots] }] : k === i ? [] : [x])))} className="min-h-11 text-[15px] underline underline-offset-4">{T.join[L]}</button>}</div>
          <ul className="mt-4 flex flex-wrap gap-2.5">{g.shots.map((s, k) => <li key={s.id}><button type="button" disabled={!!g.done || !!busy} aria-pressed={pick === s.id} onClick={() => setPick(pick === s.id ? "" : s.id)} className={cn("relative block h-32 w-24 overflow-hidden rounded-lg border-2 sm:h-40 sm:w-30", pick === s.id ? "border-[#C6A15B]" : "border-transparent")}><img src={s.url} alt={`${i + 1}.${k + 1}`} className="h-full w-full object-cover" />{k === 0 && <span className="absolute inset-x-1 bottom-1 rounded bg-black/65 text-center text-[12px] text-white"><Icon name="star" className="mx-auto h-4 w-4" /></span>}</button></li>)}</ul>
          {g.shots.map((s, k) => s.id === pick && <div key={s.id} className="mt-3 flex flex-wrap items-center gap-2">{k > 0 && <button type="button" onClick={() => act(g, s, "first")} className={btnGhost}>{T.first[L]}</button>}{k > 0 && <button type="button" onClick={() => act(g, s, "split")} className={btnGhost}>{T.split[L]}</button>}{todo.length > 1 && <select value="" onChange={(e) => e.target.value && act(g, s, e.target.value)} aria-label={T.move[L]} className={cn(inputClass, "w-auto")}><option value="">{T.move[L]}…</option>{groups.map((x, n) => x.id !== g.id && !x.done && <option key={x.id} value={x.id}>{T.piece[L].replace("{n}", String(n + 1))}</option>)}</select>}<button type="button" onClick={() => act(g, s, "away")} className={btnGhost}>{T.away[L]}</button></div>)}
          {!g.done && g.done === undefined && <div className="mt-4">{g.to ? <p className="flex flex-wrap items-center gap-3 text-[16px]">{T.chosen[L].replace("{t}", pieces.find((p) => p.id === g.to)?.title ?? "")}<button type="button" onClick={() => edit(g.id, { to: "" })} className="min-h-11 text-[15px] underline underline-offset-4">{T.new[L]}</button></p> : <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><input value={g.title} maxLength={160} onChange={(e) => edit(g.id, { title: e.target.value })} placeholder={T.name[L]} aria-label={T.name[L]} className={cn(inputClass, "max-w-sm")} /><button type="button" onClick={() => setInto(into === g.id ? "" : g.id)} className="min-h-11 text-[15px] underline underline-offset-4">{T.old[L]}</button></div>}
            {into === g.id && !g.to && <div className="mt-3"><PiecePick pieces={pieces} value={[]} max={1} onChange={(v) => { if (v[0]) { edit(g.id, { to: v[0] }); setInto(""); } }} /></div>}{g.shots.length > 12 && <p role="alert" className="mt-2 text-[15px] text-red-700 dark:text-red-300">{T.full[L]}</p>}</div>}
        </li>))}</ol>
      {(todo.length > 0 || busy) && <div className="sticky bottom-5 z-10 mt-6 flex w-fit items-center rounded-full bg-[#17151A] p-2 text-white shadow-xl [&>p]:px-5 [&>p]:py-3">{busy ? <p role="status" className="text-[16px]">{T.busy[L].replace("{n}", String(busy[0])).replace("{m}", String(busy[1]))}</p> : <button type="button" onClick={() => void save()} className="min-h-12 rounded-full bg-[#C6A15B] px-7 text-[16px] text-[#17151A]">{T.save[L].replace("{n}", String(todo.length))}</button>}</div>}
    </div>
  );
}

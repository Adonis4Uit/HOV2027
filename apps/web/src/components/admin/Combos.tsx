"use client";
// Admin, my shortcuts (F10): the buttons in the menu, the strip that walks from one step to the next, and the page where they are made.
import { useEffect, useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { type Combo, type ComboStep, COMBOS_MAX, READY_COMBOS, runCombo, STEPS_MAX, useCombos } from "@/lib/admin-combos";
import { favName } from "@/lib/admin-favs";
import { ADMIN_TOOLS } from "@/lib/admin-index";
import { cn } from "@/lib/cn";
import { FEATURE_DEFS } from "@/lib/features";
import { finder } from "@/lib/find";
import { supabaseBrowser } from "@/lib/supabase/client";
import { l, pill, soft, useL } from "./studio/kit";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type Nav = Record<string, string>;
const T = {
  title: l("Moje skróty", "My shortcuts", "Le mie scorciatoie"), edit: l("Zmień", "Change", "Modifica"), step: l("Krok {a} z {b}", "Step {a} of {b}", "Passo {a} di {b}"), next: l("Dalej", "Next", "Avanti"), end: l("Zakończ", "Finish", "Finisci"), skip: l("Pomiń", "Skip", "Salta"), stop: l("Przerwij", "Stop", "Interrompi"), doit: l("Zrób to", "Do it", "Fallo"), busy: l("Chwila…", "One moment…", "Un momento…"), ok: l("Zrobione", "Done", "Fatto"), bad: l("Nie udało się. Spróbuj jeszcze raz.", "It did not work. Try again.", "Non è riuscito. Riprova."), all: l("„{n}”: wszystko zrobione", "«{n}»: everything done", "«{n}»: tutto fatto"),
  restore: l("Zrób punkt przywracania", "Make a restore point", "Fai un punto di ripristino"), refresh: l("Odśwież całą stronę dla klientek", "Make the whole site fresh for clients", "Aggiorna tutto il sito per le clienti"), on: l("Włącz: {x}", "Switch on: {x}", "Accendi: {x}"), off: l("Wyłącz: {x}", "Switch off: {x}", "Spegni: {x}"), open: l("Otwórz: {x}", "Open: {x}", "Apri: {x}"),
  ready: l("Gotowe skróty", "Ready shortcuts", "Scorciatoie pronte"), add: l("Dodaj", "Add", "Aggiungi"), added: l("Dodano: znajdziesz go na górze menu", "Added: you find it on top of the menu", "Aggiunta: la trovi in cima al menu"), here: l("Już dodany", "Already added", "Già aggiunta"), mine: l("Moje", "Mine", "Le mie"), none: l("Nie masz jeszcze skrótów. Weź gotowy albo zrób własny.", "You have no shortcuts yet. Take a ready one or make your own.", "Non hai ancora scorciatoie. Prendine una pronta o creane una tua."), make: l("Nowy skrót", "New shortcut", "Nuova scorciatoia"), name: l("Nazwa", "Name", "Nome"), nameEx: l("Mój poranek", "My morning", "La mia mattina"), run: l("Uruchom", "Start", "Avvia"), del: l("Usuń skrót", "Remove the shortcut", "Elimina la scorciatoia"), sure: l("Na pewno usunąć?", "Remove it for sure?", "Eliminare davvero?"), yes: l("Usuń", "Remove", "Elimina"), no: l("Zostaw", "Keep", "Tieni"), up: l("Wyżej", "Higher", "Più su"), down: l("Niżej", "Lower", "Più giù"), out: l("Usuń krok", "Remove the step", "Togli il passo"),
  what: l("Dodaj krok", "Add a step", "Aggiungi un passo"), page: l("Otwórz stronę", "Open a page", "Apri una pagina"), sw: l("Włącz lub wyłącz funkcję", "Switch a function", "Accendi o spegni una funzione"), find: l("Szukaj strony panelu", "Find a page of the dashboard", "Cerca una pagina del pannello"), findF: l("Szukaj funkcji", "Find a function", "Cerca una funzione"), noHit: l("Nic takiego nie ma.", "Nothing like that.", "Non c'è niente così."), dev: l("Zapisano tylko na tym urządzeniu", "Saved on this device only", "Salvato solo su questo dispositivo"), lim: l("Najwyżej {n} skrótów.", "At most {n} shortcuts.", "Al massimo {n} scorciatoie."), empty: l("Dodaj pierwszy krok.", "Add the first step.", "Aggiungi il primo passo."),
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k] ?? ""));
const useStep = (nav: Nav) => { const L = useL(); return (s: ComboStep) => (s.k === "open" ? fill(T.open[L], { x: favName({ h: s.h, n: s.n }, L, nav) }) : s.k === "restore" || s.k === "refresh" ? T[s.k][L] : fill(T[s.k][L], { x: FEATURE_DEFS.find((d) => d.key === s.key)?.label[L] ?? s.key })); };

/** The buttons on top of the side menu. */
export function ComboList({ uid, first, accent }: { uid: string; first: unknown; accent: string }) {
  const L = useL(), { list } = useCombos(uid, first), ready = list.filter((c) => c.s.length);
  if (!ready.length) return null;
  return (
    <div className="mb-2 border-b border-white/10 pb-3">
      <div className="flex min-h-9 items-center justify-between px-3 text-[13px]" style={{ color: accent }}><span>{T.title[L]}</span><Link href="/admin/combos" className="rounded px-1 py-1 text-white/55 hover:text-white">{T.edit[L]}</Link></div>
      {ready.map((c) => <button key={c.id} type="button" onClick={() => runCombo(c)} className="flex min-h-10 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-[13px] leading-snug text-white/75 hover:bg-white/5 hover:text-white"><Icon name="arrow" className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1">{c.n}</span><span className="text-white/40 tabular-nums">{c.s.length}</span></button>)}
    </div>
  );
}

/** The strip at the bottom that takes from one step to the next. */
export function ComboRunner({ nav }: { nav: Nav }) {
  const L = useL(), router = useRouter(), path = usePathname(), toast = useToast(), say = useStep(nav), [run, setRun] = useState<{ c: Combo; i: number } | null>(null), [busy, go] = useTransition();
  const at = (c: Combo, i: number) => { const s = c.s[i]; if (!s) { toast(fill(T.all[L], { n: c.n })); setRun(null); return; } setRun({ c, i }); if (s.k === "open") router.push(s.h); };
  useEffect(() => { const h = (e: Event) => { const c = (e as CustomEvent<Combo>).detail; if (c?.s?.length) at(c, 0); }; window.addEventListener("hov:combo", h); return () => window.removeEventListener("hov:combo", h); }); // eslint-disable-line react-hooks/exhaustive-deps
  if (!run) return null;
  const { c, i } = run, s = c.s[i]!, last = i === c.s.length - 1;
  const act = () => go(async () => {
    let ok = false;
    try {
      if (s.k === "restore") ok = !(await supabaseBrowser().rpc("restore_make" as never, { p_name: c.n, p_auto: false } as never)).error;
      else if (s.k === "refresh") ok = (await fetch("/api/admin/refresh", { method: "POST" })).ok;
      else if (s.k !== "open") { const { data, error } = await supabaseBrowser().from("site_settings").select("value").eq("key", "features").maybeSingle(); ok = !error && (await setSetting("features", { ...((data?.value ?? {}) as object), [s.key]: s.k === "on" })).ok; }
    } catch { ok = false; }
    toast(ok ? T.ok[L] : T.bad[L], ok ? "ok" : "error"); if (ok) { router.refresh(); at(c, i + 1); }
  });
  return (
    <div role="region" aria-label={c.n} data-at={path} className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-2xl rounded-2xl border border-[#C6A15B]/60 bg-[#17151A] p-4 text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)] lg:left-64">
      <div className="mb-3 flex gap-1" aria-hidden>{c.s.map((_, k) => <span key={k} className={cn("h-1 flex-1 rounded-full", k <= i ? "bg-[#C6A15B]" : "bg-white/15")} />)}</div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="min-w-0 flex-1 basis-52"><span className="block text-[13px] text-white/60">{c.n}, {fill(T.step[L], { a: i + 1, b: c.s.length }).toLowerCase()}</span><span className="block text-[16px] leading-snug">{say(s)}</span></p>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setRun(null)} className="min-h-11 rounded-full px-3 text-[15px] text-white/70 underline underline-offset-4">{T.stop[L]}</button>{s.k !== "open" && <button type="button" disabled={busy} onClick={() => at(c, i + 1)} className="min-h-11 rounded-full border border-white/25 px-4 text-[15px]">{T.skip[L]}</button>}<button type="button" disabled={busy} onClick={s.k === "open" ? () => at(c, i + 1) : act} className="min-h-11 rounded-full bg-[#C6A15B] px-5 text-[15px] font-medium text-[#17151A] disabled:opacity-60">{busy ? T.busy[L] : s.k !== "open" ? T.doit[L] : last ? T.end[L] : T.next[L]}</button></div>
      </div>
    </div>
  );
}

function Picker({ nav, sections, onPick }: { nav: Nav; sections: string[]; onPick: (s: ComboStep) => void }) {
  const L = useL(), [kind, setKind] = useState<"page" | "sw" | null>(null), [q, setQ] = useState(""), hit = finder(q);
  const pages = kind === "page" ? [...sections.map((s) => ({ h: s === "overview" ? "/admin" : s === "aistudio" ? "/aistudio" : `/admin/${s}`, n: nav[s] ?? s, k: "" })), ...ADMIN_TOOLS.filter((t) => sections.includes(t.sec)).map((t) => ({ h: t.href, n: t.title[L], k: `${t.info[L]} ${t.kw ?? ""}` }))].filter((p, i, a) => a.findIndex((x) => x.h === p.h) === i && (!hit || hit(`${p.n} ${p.k}`))).slice(0, 14) : [];
  const fs = kind === "sw" ? FEATURE_DEFS.filter((d) => !hit || hit(`${d.label.pl} ${d.label.en} ${d.label.it}`)).slice(0, 10) : [];
  const row = "flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left text-[15px] leading-snug hover:bg-[#B08D57]/10";
  return (
    <div className="mt-4 border-t border-black/[0.07] pt-4 dark:border-white/10">
      <p className="mb-2 text-[15px] font-medium">{T.what[L]}</p>
      <div className="flex flex-wrap gap-2">{(["page", "sw"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setQ(""); setKind(kind === k ? null : k); }} className={pill(kind === k)}>{T[k][L]}</button>)}{(["restore", "refresh"] as const).map((k) => <button key={k} type="button" onClick={() => onPick({ k })} className={pill(false)}>{T[k][L]}</button>)}</div>
      {kind && <div className="mt-3"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={kind === "page" ? T.find[L] : T.findF[L]} aria-label={kind === "page" ? T.find[L] : T.findF[L]} className={cn(inputClass, "h-12")} />
        <ul className="mt-2 max-h-72 divide-y divide-black/[0.05] overflow-y-auto rounded-xl border border-black/10 dark:divide-white/10 dark:border-white/15">
          {pages.map((p) => <li key={p.h}><button type="button" onClick={() => { onPick({ k: "open", h: p.h, n: p.n }); setKind(null); }} className={row}>{p.n}</button></li>)}
          {fs.map((d) => <li key={d.key} className="flex flex-wrap items-center gap-x-3 px-3 py-1.5"><span className="min-w-0 flex-1 basis-52 text-[15px] leading-snug">{d.label[L]}</span>{(["on", "off"] as const).map((k) => <button key={k} type="button" onClick={() => { onPick({ k, key: d.key }); setKind(null); }} className="min-h-11 px-2 text-[15px] underline underline-offset-4">{T[k][L].split(":")[0]}</button>)}</li>)}
          {!pages.length && !fs.length && <li className="p-4 text-[15px] opacity-60">{T.noHit[L]}</li>}
        </ul></div>}
    </div>
  );
}

/** Admin, My shortcuts. */
export function CombosPage({ uid, first, nav, sections }: { uid: string; first: unknown; nav: Nav; sections: string[] }) {
  const L = useL(), { list, save } = useCombos(uid, first), toast = useToast(), say = useStep(nav), [del, setDel] = useState("");
  const keep = async (v: Combo[]) => { if (!(await save(v))) toast(T.dev[L]); }, put = (id: string, c: Partial<Combo>) => void keep(list.map((x) => (x.id === id ? { ...x, ...c } : x)));
  const add = (c: Combo) => { if (list.length >= COMBOS_MAX) { toast(fill(T.lim[L], { n: COMBOS_MAX }), "error"); return; } void keep([...list, c]); toast(T.added[L]); };
  const swap = (a: ComboStep[], i: number, j: number) => { const b = [...a]; [b[i], b[j]] = [b[j]!, b[i]!]; return b; };
  const small = "grid h-11 w-10 shrink-0 place-items-center rounded-md text-lg hover:bg-black/5 disabled:opacity-25 dark:hover:bg-white/10";
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-3xl">{T.mine[L]}</h2><button type="button" onClick={() => add({ id: `m${Date.now().toString(36)}`, n: T.nameEx[L], s: [] })} className={cn(btnPrimary, "!h-12")}><Icon name="plus" className="h-4 w-4" /> {T.make[L]}</button></div>
        {!list.length && <Card><p className="text-[16px] leading-relaxed">{T.none[L]}</p></Card>}
        {list.map((c) => <Card key={c.id}>
          <div className="flex flex-wrap items-end gap-3"><label className="block min-w-0 flex-1 basis-56"><span className="mb-1.5 block text-[15px] font-medium">{T.name[L]}</span><input defaultValue={c.n} maxLength={40} onBlur={(e) => { const n = e.target.value.trim(); if (n && n !== c.n) put(c.id, { n }); else e.target.value = c.n; }} className={cn(inputClass, "h-12")} /></label><button type="button" disabled={!c.s.length} onClick={() => runCombo(c)} className={cn(btnPrimary, "!h-12 disabled:opacity-40")}>{T.run[L]}</button></div>
          {!c.s.length ? <p className={cn(soft, "mt-4")}>{T.empty[L]}</p> : <ol className="mt-4 divide-y divide-black/[0.06] dark:divide-white/10">{c.s.map((s, i) => <li key={i} className="flex items-center gap-1 py-1"><span className="w-7 shrink-0 font-display text-xl text-[#8A6A33] dark:text-[#D9BC8A]">{i + 1}</span><span className="min-w-0 flex-1 text-[15px] leading-snug">{say(s)}</span><button type="button" disabled={!i} aria-label={T.up[L]} onClick={() => put(c.id, { s: swap(c.s, i, i - 1) })} className={small}>↑</button><button type="button" disabled={i === c.s.length - 1} aria-label={T.down[L]} onClick={() => put(c.id, { s: swap(c.s, i, i + 1) })} className={small}>↓</button><button type="button" aria-label={T.out[L]} onClick={() => put(c.id, { s: c.s.filter((_, k) => k !== i) })} className={small}><Icon name="close" className="h-4 w-4" /></button></li>)}</ol>}
          {c.s.length < STEPS_MAX && <Picker nav={nav} sections={sections} onPick={(s) => put(c.id, { s: [...c.s, s] })} />}
          <div className="mt-4">{del === c.id ? <div className="flex flex-wrap items-center gap-3"><p className="text-[15px]">{T.sure[L]}</p><button type="button" onClick={() => { setDel(""); void keep(list.filter((x) => x.id !== c.id)); }} className={cn(btnGhost, "h-11")}>{T.yes[L]}</button><button type="button" onClick={() => setDel("")} className={cn(btnGhost, "h-11")}>{T.no[L]}</button></div> : <button type="button" onClick={() => setDel(c.id)} className="min-h-11 text-[15px] underline underline-offset-4 opacity-70">{T.del[L]}</button>}</div>
        </Card>)}
      </div>
      <Card title={T.ready[L]}>
        <ul className="divide-y divide-black/[0.06] dark:divide-white/10">{READY_COMBOS.map((r) => { const on = list.some((x) => x.id === r.id); return <li key={r.id} className="py-4 first:pt-0"><p className="font-display text-xl">{r.n[L]}</p><p className={soft}>{r.what[L]}</p><button type="button" disabled={on} onClick={() => add({ id: r.id, n: r.n[L], s: r.s })} className={cn(btnGhost, "mt-2 h-11 disabled:opacity-50")}>{on ? T.here[L] : T.add[L]}</button></li>; })}</ul>
      </Card>
    </div>
  );
}

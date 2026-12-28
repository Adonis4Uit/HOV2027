"use client";
import { useLocale } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { StaffFace } from "@/components/team/Staff";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { DESK_IDS, DESKS, type DeskId, type DesksCfg, normalizeDesks } from "@/lib/desks";
import { setSetting } from "@/lib/save-setting";
import type { StaffCard } from "@/lib/staff";
import { desksOf } from "@/lib/team";
import { supabaseBrowser } from "@/lib/supabase/client";
import { L3Field } from "./L3Field";
import { RoleChips } from "./RolePicker";
import { StaffEditor } from "./StaffEditor";
import { useToast } from "./Toaster";
import { l } from "./studio/kit";
import { btnGhost, btnPrimary, Card, inputClass, PageHead } from "./ui";

export type TeamRow = { id: string; name: string; email: string; role: string; team_scope: string | null; desks: DeskId[]; sup?: boolean; card: StaffCard | null };
const T = {
  title: l("Panele zespołu", "Panels of the team", "Pannelli del team"), lead: l("Do administracji wchodzą tylko administratorzy. Inne osoby widzą tylko swoje panele: jedna rola to jeden panel, a ról może być kilka.", "Only administrators enter the administration. Everybody else sees only their own panels: one role, one panel, and a person can have several roles.", "Nell'amministrazione entra solo chi amministra. Gli altri vedono solo i loro pannelli: un ruolo, un pannello, e una persona può avere più ruoli."),
  people: l("Osoby", "People", "Persone"), add: l("Dodaj osobę do zespołu", "Add a person to the team", "Aggiungi una persona al team"), addT: l("Musi mieć konto na stronie. Szukaj po imieniu lub e-mailu.", "She needs an account on the site. Search by name or e-mail.", "Deve avere un account sul sito. Cerca per nome o email."), find: l("Szukaj", "Search", "Cerca"), none: l("Nikogo nie znaleziono", "Nobody found", "Nessuno trovato"), admin: l("Administracja", "Administration", "Amministrazione"), no: l("Bez panelu", "No panel", "Nessun pannello"), edit: l("Zmień", "Change", "Modifica"), close: l("Zamknij", "Close", "Chiudi"), page: l("Strona osoby", "Her user page", "La sua scheda utente"),
  panels: l("Panele", "Panels", "Pannelli"), open: l("Otwórz panel", "Open the panel", "Apri il pannello"), name: l("Nazwa", "Name", "Nome"), color: l("Kolor", "Colour", "Colore"), note: l("Wiadomość na pierwszej stronie", "Message on the first page", "Messaggio nella prima pagina"), items: l("Co widać w tym panelu", "What this panel shows", "Che cosa mostra questo pannello"), must: l("zawsze", "always", "sempre"),
  covers: l("Zmień okładki", "Change the covers", "Cambia le copertine"), save: l("Zapisz panele", "Save the panels", "Salva i pannelli"), saved: l("Zapisane", "Saved", "Salvato"), back: l("Przywróć domyślny", "Back to default", "Torna al predefinito"), empty: l("Puste pole = nazwa domyślna: {n}", "Empty = the default name: {n}", "Vuoto = nome predefinito: {n}"),
};
export function DesksManager({ people: first, cfg: cfg0, top, end }: { people: TeamRow[]; cfg: DesksCfg; top?: React.ReactNode; end?: React.ReactNode }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T, n?: string) => (T[k][L] ?? T[k].en).replace("{n}", n ?? ""), toast = useToast(), [people, setPeople] = useState(first), [on, setOn] = useState<string | null>(null), [cfg, setCfg] = useState(cfg0), [busy, setBusy] = useState(false), [q, setQ] = useState(""), [found, setFound] = useState<TeamRow[] | null>(null);
  const look = async () => { const s = q.trim().replace(/[%,()]/g, ""); if (s.length < 2) return; const { data } = await supabaseBrowser().from("profiles").select("id, full_name, email, role, team_scope, desks" as never).or(`email.ilike.%${s}%,full_name.ilike.%${s}%`).limit(8); setFound(((data ?? []) as unknown as { id: string; full_name: string | null; email: string | null; role: string; team_scope: string | null; desks: DeskId[] | null }[]).map((p) => ({ id: p.id, name: p.full_name ?? "", email: p.email ?? "", role: p.role, team_scope: p.team_scope, desks: p.desks ?? [], card: null }))); };
  const take = (p: TeamRow) => { if (!people.some((x) => x.id === p.id)) setPeople([...people, p]); setFound(null); setQ(""); setOn(p.id); };
  const put = (d: DeskId, p: Partial<DesksCfg[DeskId]>) => setCfg({ ...cfg, [d]: { ...cfg[d], ...p } });
  const save = async () => { setBusy(true); const r = await setSetting("desks", cfg); setBusy(false); toast(r.ok ? t("saved") : r.error, r.ok ? "ok" : "error"); };
  return (
    <>
      <PageHead title={t("title")} lead={t("lead")} />
      {top}
      <h2 className="mb-4 font-display text-[1.9rem] leading-tight">{t("people")}</h2>
      <ul className="divide-y divide-black/8 rounded-2xl border border-black/8 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">
        {people.map((p) => { const adm = p.role === "admin", mine = adm ? (p.sup ? [] : p.desks) : desksOf(p); return (
          <li key={p.id} className="p-4 sm:p-5"><div className="flex flex-wrap items-center gap-x-4 gap-y-3"><StaffFace c={{ name: p.card?.name || p.name || p.email, photo: p.card?.photo ?? null }} className="h-12 w-12 text-[1.2rem]" /><div className="min-w-0 flex-1 basis-52"><p className="truncate text-[16px] font-medium">{p.name || p.email}</p><p className="truncate text-[14.5px] text-black/60 dark:text-white/60">{p.email}</p></div>
            <div className="flex flex-wrap gap-1.5"><RoleChips value={{ admin: adm, desks: mine }} sup={p.sup} /></div>
            <button type="button" aria-expanded={on === p.id} onClick={() => setOn(on === p.id ? null : p.id)} className={btnGhost}>{t(on === p.id ? "close" : "edit")}</button></div>
            {on === p.id && <div className="mt-5 border-t border-black/8 pt-6 dark:border-white/10"><StaffEditor id={p.id} admin={adm} sup={p.sup} desks={adm ? p.desks : mine} card={p.card} name={p.name} onSaved={(desks, card) => setPeople((l0) => l0.map((x) => (x.id === p.id ? { ...x, desks, card } : x)))} /><Link href={`/admin/users/${p.id}`} className="mt-5 inline-flex min-h-11 items-center text-[15px] underline underline-offset-4">{t("page")}</Link></div>}
          </li>); })}
      </ul>
      <Card className="mt-4"><p className="text-[16px] font-medium">{t("add")}</p><p className="mt-1 text-[15px] text-black/65 dark:text-white/65">{t("addT")}</p><form onSubmit={(e) => { e.preventDefault(); void look(); }} className="mt-3 flex max-w-lg gap-2"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("add")} className={cn(inputClass, "min-w-0 flex-1")} /><button className={btnPrimary}>{t("find")}</button></form>{found && (found.length ? <ul className="mt-3 max-w-lg divide-y divide-black/8 dark:divide-white/10">{found.map((p) => <li key={p.id}><button type="button" onClick={() => take(p)} className="flex min-h-14 w-full items-center gap-3 text-left"><Icon name="plus" className="h-4 w-4 shrink-0" /><span className="min-w-0"><span className="block truncate text-[15.5px]">{p.name || p.email}</span><span className="block truncate text-[14px] text-black/60 dark:text-white/60">{p.email}</span></span></button></li>)}</ul> : <p className="mt-3 text-[15px]">{t("none")}</p>)}</Card>
      <div className="mt-14 mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-[1.9rem] leading-tight">{t("panels")}</h2><Link href="/admin/media?v=img&g=desks" className={btnGhost}>{t("covers")}</Link></div>
      <div className="grid gap-4 xl:grid-cols-2">
        {DESK_IDS.map((d) => { const x = DESKS[d], c = cfg[d]; return (
          <section key={d} className="overflow-hidden rounded-2xl border border-black/8 bg-white dark:border-white/10 dark:bg-white/[0.03]">
            <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-white" style={{ background: c.color || x.color }}><h3 className="flex items-center gap-3 font-display text-[1.5rem] leading-tight"><Icon name={x.icon} className="h-5 w-5" />{c.name[L] || x.name[L]}</h3><Link href={`/desk/${d}`} className="inline-flex min-h-11 items-center rounded-full bg-white/15 px-4 text-[15px] hover:bg-white/25">{t("open")}</Link></header>
            <div className="space-y-5 p-5"><p className="text-[15px] leading-relaxed text-black/70 dark:text-white/70">{x.lead[L]}</p>
              <div><p className="mb-2 text-[15px] font-medium">{t("items")}</p><ul className="grid gap-x-4 sm:grid-cols-2">{x.items.map((i) => { const shows = i.fixed || !!i.off === c.flip.includes(i.id); return <li key={i.id}><label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" checked={shows} disabled={i.fixed} onChange={() => put(d, { flip: c.flip.includes(i.id) ? c.flip.filter((y) => y !== i.id) : [...c.flip, i.id] })} className="h-5 w-5 accent-[#8A6A33]" />{i.name[L]}{i.fixed && <span className="text-black/50 dark:text-white/50">({t("must")})</span>}</label></li>; })}</ul></div>
              <L3Field label={t("name")} value={c.name} onChange={(name) => put(d, { name })} about="the name of a panel of the team" max={50} /><p className="!mt-1.5 text-[14px] text-black/60 dark:text-white/60">{t("empty", x.name[L])}</p>
              <label className="flex items-center gap-3 text-[15px]"><input type="color" value={c.color || x.color} onChange={(e) => put(d, { color: e.target.value })} className="h-11 w-14 cursor-pointer rounded-md border border-black/15 bg-transparent dark:border-white/20" />{t("color")}</label>
              <L3Field label={t("note")} value={c.note} onChange={(note) => put(d, { note })} about="a message of the administration to who works in this panel" rows={3} max={1200} />
              <button type="button" onClick={() => setCfg({ ...cfg, [d]: normalizeDesks({})[d] })} className={btnGhost}>{t("back")}</button></div>
          </section>); })}
      </div>
      <div className="sticky bottom-4 mt-6 flex justify-end"><button type="button" disabled={busy} onClick={() => void save()} className={cn(btnPrimary, "shadow-lg")}>{t("save")}</button></div>
      {end}
    </>
  );
}

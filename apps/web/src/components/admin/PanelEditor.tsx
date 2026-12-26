"use client";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { ADMIN_NAV_DEFAULT, ADMIN_NAV_GROUPED, NAV_KEEP, navGroups, normalizeAdminNav, type AdminNavCfg, type AdminNavGroup } from "@/lib/admin-nav";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ADMIN_ICONS } from "./AdminShell";
import { IconPicker } from "./IconPicker";
import { useToast } from "./Toaster";
import { OwnInput } from "./OwnInput";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, labelClass } from "./ui";

type Loc = "pl" | "en" | "it";
const LOCS: Loc[] = ["pl", "en", "it"];
const T = {
  pl: { scope: "Dla kogo", me: "Tylko dla mnie", all: "Dla wszystkich administratorów", meNote: "Twoje własne menu: widzisz je tylko Ty i ma pierwszeństwo przed wspólnym.", allNote: "Wspólne menu: widzi je cały zespół, oprócz osób, które mają własne.", mineOn: "masz własne menu", mineOff: "używasz wspólnego menu", menu: "Pozycje menu", up: "W górę", down: "W dół", group: "Grupa", newGroup: "Nowa grupa", delGroup: "Usuń grupę (pozycje przechodzą do sąsiedniej)", langs: "Nazwa w innych językach", gName: "Nazwa grupy", noName: "bez nazwy", closed: "Na początku zwinięta", hide: "Ukryj", show: "Pokaż", hidden: "ukryta", edit: "Zmień nazwę i ikonę", name: "Nazwa", original: "Oryginał", itemReset: "Przywróć tę pozycję", keep: "zawsze widoczna", look: "Wygląd", accent: "Kolor akcentu", rail: "Tło menu", compact: "Wiersze niższe (więcej pozycji na ekranie)", icons: "Pokaż ikony", start: "Strona startowa panelu", save: "Zapisz", saved: "Zapisano. Menu już jest zmienione.", ready: "Gotowe grupy", readyNote: "Układa wszystkie pozycje w 7 grup. Możesz je potem zmienić.", flat: "Jedna lista", def: "Przywróć oryginał", defNote: "Wraca do menu takiego jak na początku (kolejność, nazwy, ikony, kolory).", sure: "Dotknij jeszcze raz", mineDel: "Usuń moje menu (wróć do wspólnego)", hint: "Ukrycie tylko porządkuje menu. O tym, kto co może otworzyć, decydują role i Opcje master. Ukryte sekcje nadal znajdziesz wyszukiwarką.", dirty: "Niezapisane zmiany", needDb: "Menu osobiste będzie działać po zatwierdzeniu aktualizacji bazy w Supabase. Na razie użyj «Dla wszystkich administratorów»." },
  en: { scope: "For whom", me: "Only for me", all: "For every administrator", meNote: "Your own menu: only you see it, and it wins over the shared one.", allNote: "The shared menu: the whole team sees it, except who has their own.", mineOn: "you have your own menu", mineOff: "you use the shared menu", menu: "Menu entries", up: "Up", down: "Down", group: "Group", newGroup: "New group", delGroup: "Delete the group (its entries go to the next one)", langs: "Name in the other languages", gName: "Group name", noName: "no name", closed: "Closed at first", hide: "Hide", show: "Show", hidden: "hidden", edit: "Change name and icon", name: "Name", original: "Original", itemReset: "Reset this entry", keep: "always visible", look: "Look", accent: "Accent colour", rail: "Menu background", compact: "Lower rows (more entries on the screen)", icons: "Show the icons", start: "First page of the dashboard", save: "Save", saved: "Saved. The menu has already changed.", ready: "Ready groups", readyNote: "Puts every entry in 7 groups. You can change them afterwards.", flat: "One list", def: "Back to the original", defNote: "Back to the menu as it was at first (order, names, icons, colours).", sure: "Tap again", mineDel: "Delete my menu (back to the shared one)", hint: "Hiding only tidies the menu. Roles and Master options decide who may open what. Hidden sections are still found by the search.", dirty: "Unsaved changes", needDb: "The personal menu will work after the database update is accepted in Supabase. For now use «For every administrator»." },
  it: { scope: "Per chi", me: "Solo per me", all: "Per tutti gli amministratori", meNote: "Il tuo menu personale: lo vedi solo tu e vince su quello comune.", allNote: "Il menu comune: lo vede tutto lo staff, tranne chi ha il suo.", mineOn: "hai un menu tuo", mineOff: "usi il menu comune", menu: "Voci del menu", up: "Su", down: "Giù", group: "Gruppo", newGroup: "Nuovo gruppo", delGroup: "Elimina il gruppo (le voci passano a quello vicino)", langs: "Nome nelle altre lingue", gName: "Nome del gruppo", noName: "senza nome", closed: "All'inizio chiuso", hide: "Nascondi", show: "Mostra", hidden: "nascosta", edit: "Cambia nome e icona", name: "Nome", original: "Originale", itemReset: "Ripristina questa voce", keep: "sempre visibile", look: "Aspetto", accent: "Colore d'accento", rail: "Sfondo del menu", compact: "Righe più basse (più voci sullo schermo)", icons: "Mostra le icone", start: "Prima pagina del pannello", save: "Salva", saved: "Salvato. Il menu è già cambiato.", ready: "Gruppi pronti", readyNote: "Mette tutte le voci in 7 gruppi. Poi li puoi cambiare.", flat: "Un solo elenco", def: "Torna all'originale", defNote: "Il menu torna com'era all'inizio (ordine, nomi, icone, colori).", sure: "Tocca di nuovo", mineDel: "Elimina il mio menu (torna a quello comune)", hint: "Nascondere serve solo a riordinare il menu. Chi può aprire cosa lo decidono i ruoli e le Opzioni master. Le sezioni nascoste si trovano sempre con la ricerca.", dirty: "Modifiche non salvate", needDb: "Il menu personale funzionerà dopo aver accettato l'aggiornamento del database in Supabase. Per ora usa «Per tutti gli amministratori»." },
} as const;

/** Admin › Admin Panel Editor: the dashboard's own menu, for one administrator or for all, always with a way back. */
export function PanelEditor({ lang, sections, nav, shared, mine }: { lang: string; sections: string[]; nav: Record<string, string>; shared: AdminNavCfg; mine: AdminNavCfg | null }) {
  const L = (LOCS.includes(lang as Loc) ? lang : "en") as Loc;
  const t = T[L];
  const toast = useToast();
  const { user } = useAuth();
  const [scope, setScope] = useState<"me" | "all">(mine ? "me" : "all");
  const [has, setHas] = useState(!!mine);
  const [saved, setSaved] = useState({ me: mine ?? shared, all: shared });
  const [v, setV] = useState<AdminNavCfg>(mine ?? shared);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [sure, setSure] = useState("");
  const [openG, setOpenG] = useState<string | null>(null);
  const groups = useMemo(() => navGroups(v, sections, true), [v, sections]);
  const up = (p: Partial<AdminNavCfg>) => { setV((x) => ({ ...x, ...p })); setDirty(true); };
  const setGroups = (g: AdminNavGroup[]) => up({ groups: g });
  const label = (s: string) => v.labels[s]?.[L] || nav[s] || s;
  const pickScope = (s: "me" | "all") => { setScope(s); setV(s === "me" ? (has ? saved.me : saved.all) : saved.all); setDirty(false); setOpen(null); };

  const move = (gi: number, i: number, d: -1 | 1) => {
    const g = groups.map((x) => ({ ...x, items: [...x.items] }));
    const from = g[gi]!, s = from.items[i]!;
    const j = i + d;
    if (j >= 0 && j < from.items.length) { from.items.splice(i, 1); from.items.splice(j, 0, s); }
    else {
      const to = g[gi + d];
      if (!to) return;
      from.items.splice(i, 1);
      if (d < 0) to.items.push(s); else to.items.unshift(s);
    }
    setGroups(g);
  };
  const moveTo = (gi: number, i: number, to: number) => {
    const g = groups.map((x) => ({ ...x, items: [...x.items] }));
    const [s] = g[gi]!.items.splice(i, 1);
    g[to]!.items.push(s!);
    setGroups(g);
  };
  const moveGroup = (gi: number, d: -1 | 1) => {
    const j = gi + d;
    if (j < 0 || j >= groups.length) return;
    const g = [...groups];
    [g[gi], g[j]] = [g[j]!, g[gi]!];
    setGroups(g);
  };
  const delGroup = (gi: number) => {
    if (groups.length < 2) return;
    const g = groups.map((x) => ({ ...x, items: [...x.items] }));
    const [d] = g.splice(gi, 1);
    const to = g[Math.max(0, gi - 1)]!;
    to.items.push(...d!.items);
    setGroups(g);
  };

  const store = async (next: AdminNavCfg | null, sc: "me" | "all") => {
    setBusy(true);
    let err = "";
    if (sc === "all") {
      const r = await setSetting("admin_nav", next ?? ADMIN_NAV_DEFAULT);
      if (!r.ok) err = r.error;
    } else {
      const { error } = await supabaseBrowser().from("admin_prefs").upsert({ user_id: user?.id, nav: next, updated_at: new Date().toISOString() });
      if (error) err = /nav/.test(error.message) ? t.needDb : error.message;
      else window.dispatchEvent(new Event("hov:refresh"));
    }
    setBusy(false);
    toast(err || t.saved, err ? "error" : "ok");
    return !err;
  };
  const save = async () => {
    const next = normalizeAdminNav({ ...v, groups });
    if (!(await store(next, scope))) return;
    setSaved((s) => ({ ...s, [scope]: next }));
    if (scope === "me") setHas(true);
    setV(next); setDirty(false);
  };
  const twice = (k: string, f: () => void) => { if (sure !== k) { setSure(k); window.setTimeout(() => setSure((x) => (x === k ? "" : x)), 4000); } else { setSure(""); f(); } };
  const tiny = "grid h-9 w-9 shrink-0 place-items-center rounded-md border border-black/10 text-sm transition hover:bg-black/[0.04] disabled:opacity-25 dark:border-white/15 dark:hover:bg-white/5";
  const sw = (on: boolean, f: () => void, text: string) => (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2 text-sm"><span>{text}</span>
      <button type="button" role="switch" aria-checked={on} onClick={f} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} /></button>
    </label>
  );

  return (
    <div className="space-y-6 pb-24">
      <Card title={t.scope}>
        <div role="tablist" className="grid gap-2 sm:grid-cols-2">
          {(["me", "all"] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={scope === k} onClick={() => pickScope(k)} className={cn("rounded-xl border p-4 text-left transition", scope === k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
              <span className="block text-sm font-medium">{k === "me" ? t.me : t.all}{k === "me" && <span className="ml-2 text-[11px] font-normal text-black/50 dark:text-white/50">({has ? t.mineOn : t.mineOff})</span>}</span>
              <span className="mt-1 block text-xs leading-relaxed text-black/55 dark:text-white/55">{k === "me" ? t.meNote : t.allNote}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={btnGhost} title={t.readyNote} onClick={() => setGroups(navGroups({ ...ADMIN_NAV_DEFAULT, groups: ADMIN_NAV_GROUPED }, sections, true))}>{t.ready}</button>
          <button type="button" className={btnGhost} onClick={() => setGroups([{ id: "all", name: {}, items: groups.flatMap((g) => g.items) }])}>{t.flat}</button>
          <button type="button" className={btnGhost} title={t.defNote} disabled={busy} onClick={() => twice("def", () => { setV(ADMIN_NAV_DEFAULT); setDirty(true); })}>{sure === "def" ? t.sure : t.def}</button>
          {scope === "me" && has && <button type="button" className={btnDanger} disabled={busy} onClick={() => twice("mine", async () => { if (await store(null, "me")) { setHas(false); setScope("all"); setV(saved.all); setDirty(false); } })}>{sure === "mine" ? t.sure : t.mineDel}</button>}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-black/50 dark:text-white/50">{t.hint}</p>
      </Card>

      <Card title={t.menu} action={<button type="button" className={btnGhost} onClick={() => setGroups([...groups, { id: `g${Date.now().toString(36)}`, name: { [L]: t.newGroup }, items: [] }])}><Icon name="plus" className="h-4 w-4" /> {t.newGroup}</button>}>
        <div className="space-y-5">
          {groups.map((g, gi) => (
            <section key={g.id} className="rounded-xl border border-black/10 p-3 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <div className="grid min-w-0 flex-1 basis-56 gap-2 sm:grid-cols-3">
                  {LOCS.filter((l) => l === L || openG === g.id).map((l) => <label key={l} className="flex items-center gap-2"><span className="w-5 text-[10px] text-black/45 uppercase dark:text-white/45">{l}</span><input aria-label={`${t.gName} ${l}`} className={inputClass} maxLength={40} placeholder={t.noName} value={g.name[l] ?? ""} onChange={(e) => setGroups(groups.map((x, k) => (k === gi ? { ...x, name: { ...x.name, [l]: e.target.value } } : x)))} /></label>)}
                </div>
                <div className="flex gap-1">
                  <button type="button" className={cn(tiny, "text-[10px]")} aria-expanded={openG === g.id} title={t.langs} aria-label={t.langs} onClick={() => setOpenG(openG === g.id ? null : g.id)}>PL·EN</button>
                  <button type="button" className={tiny} aria-label={t.up} disabled={gi === 0} onClick={() => moveGroup(gi, -1)}>↑</button>
                  <button type="button" className={tiny} aria-label={t.down} disabled={gi === groups.length - 1} onClick={() => moveGroup(gi, 1)}>↓</button>
                  <button type="button" className={tiny} aria-label={t.delGroup} title={t.delGroup} disabled={groups.length < 2} onClick={() => delGroup(gi)}>×</button>
                </div>
              </div>
              {groups.length > 1 && <label className="mt-2 flex items-center gap-2 text-xs text-black/60 dark:text-white/60"><input type="checkbox" className="h-4 w-4 accent-[#B08D57]" checked={!!g.closed} onChange={(e) => setGroups(groups.map((x, k) => (k === gi ? { ...x, closed: e.target.checked } : x)))} />{t.closed}</label>}
              <ul className="mt-3 divide-y divide-black/5 dark:divide-white/10">
                {g.items.map((s, i) => {
                  const off = v.hidden.includes(s);
                  const icon = ((v.icons[s] || ADMIN_ICONS[s]) ?? "star") as IconName;
                  return (
                    <li key={s} className="py-2">
                      <div className="flex items-center gap-2">
                        <button type="button" className={tiny} aria-label={t.up} disabled={gi === 0 && i === 0} onClick={() => move(gi, i, -1)}>↑</button>
                        <button type="button" className={tiny} aria-label={t.down} disabled={gi === groups.length - 1 && i === g.items.length - 1} onClick={() => move(gi, i, 1)}>↓</button>
                        <button type="button" onClick={() => setOpen(open === s ? null : s)} aria-expanded={open === s} title={t.edit} className={cn("flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm hover:bg-black/[0.03] dark:hover:bg-white/5", off && "opacity-45")}>
                          <Icon name={icon} className="h-4 w-4 shrink-0 text-[#8A6A33] dark:text-[#C6A15B]" />
                          <span className="min-w-0 leading-snug">{label(s)}</span>
                          {off && <span className="shrink-0 text-[10px] uppercase">{t.hidden}</span>}
                          <Icon name="edit" className="ml-auto h-3.5 w-3.5 shrink-0 opacity-40" />
                        </button>
                        {NAV_KEEP.includes(s) ? <span className="hidden text-[10px] text-black/40 sm:block dark:text-white/40">{t.keep}</span> : <button type="button" className={tiny} aria-pressed={off} aria-label={off ? t.show : t.hide} title={off ? t.show : t.hide} onClick={() => up({ hidden: off ? v.hidden.filter((x) => x !== s) : [...v.hidden, s] })}><Icon name="eye" className={cn("h-4 w-4", off && "opacity-30")} /></button>}
                      </div>
                      {open === s && (
                        <div className="mt-2 space-y-3 rounded-lg bg-black/[0.03] p-3 dark:bg-white/[0.05]">
                          <p className="text-xs text-black/50 dark:text-white/50">{t.original}: {nav[s] ?? s}</p>
                          <div className="grid gap-2 sm:grid-cols-3">
                            {LOCS.map((l) => <label key={l} className="block"><span className={labelClass}>{t.name} · {l}</span><OwnInput maxLength={40} value={v.labels[s]?.[l]} base={l === L ? nav[s] : ""} onChange={(x) => up({ labels: { ...v.labels, [s]: { ...v.labels[s], [l]: x } } })} /></label>)}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <IconPicker value={icon} onChange={(x) => up({ icons: { ...v.icons, [s]: x } })} label="" />
                            {groups.length > 1 && <select aria-label={t.group} className={cn(inputClass, "w-auto")} value={gi} onChange={(e) => moveTo(gi, i, Number(e.target.value))}>{groups.map((x, k) => <option key={x.id} value={k}>{t.group}: {x.name[L] || x.name.en || x.name.pl || x.name.it || `${k + 1}`}</option>)}</select>}
                            <button type="button" className={btnGhost} onClick={() => { const labels = { ...v.labels }, icons = { ...v.icons }; delete labels[s]; delete icons[s]; up({ labels, icons, hidden: v.hidden.filter((x) => x !== s) }); }}>{t.itemReset}</button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </Card>

      <Card title={t.look}>
        <div className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {([["accent", t.accent], ["rail", t.rail]] as const).map(([k, txt]) => (
            <label key={k} className="flex items-center justify-between gap-4 text-sm">{txt}<span className="flex items-center gap-2"><input type="color" value={v[k]} onChange={(e) => up({ [k]: e.target.value })} className="h-9 w-12 rounded border border-black/10 bg-transparent" /><button type="button" className="text-xs underline opacity-60" onClick={() => up({ [k]: ADMIN_NAV_DEFAULT[k] })}>↺</button></span></label>
          ))}
          {sw(v.favs, () => up({ favs: !v.favs }), { pl: "Ulubione na górze menu (gwiazdka przy nazwie strony)", en: "Favourites on top of the menu (star next to the name of the page)", it: "Preferiti in cima al menu (stella accanto al nome della pagina)" }[L])}
          {sw(v.compact, () => up({ compact: !v.compact }), t.compact)}
          {sw(v.showIcons, () => up({ showIcons: !v.showIcons }), t.icons)}
          <label className="block md:col-span-2"><span className={labelClass}>{t.start}</span>
            <select className={inputClass} value={sections.includes(v.start) ? v.start : "overview"} onChange={(e) => up({ start: e.target.value })}>{sections.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
          </label>
        </div>
      </Card>

      <div className="sticky bottom-4 z-20 flex flex-wrap items-center gap-3 rounded-xl border border-black/10 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-white/15 dark:bg-[#17151A]/95">
        <button type="button" className={btnPrimary} disabled={busy || !dirty} onClick={() => void save()}>{busy ? "…" : t.save} · {scope === "me" ? t.me : t.all}</button>
        {dirty && <span className="text-xs text-[#8A6A33] dark:text-[#C6A15B]">{t.dirty}</span>}
      </div>
    </div>
  );
}

"use client";
// G22 (switch «teamHere») and G23 (switch «adminNotes»): at the top of every page of the dashboard and of the panels, who else of the team is on it now, and the sticky notes left there, for oneself or for everybody.
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link, usePathname } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";

type Color = "sun" | "rose" | "sage" | "sky"; type Note = { id: number; path: string; body: string; color: Color; team: boolean; by_user: string; created_at: string; done_at: string | null; profiles?: { full_name: string | null } | null }; type Mate = { id: string; n: string; p: string };
const PAPER: Record<Color, string> = { sun: "#F8E7A8", rose: "#F5CFCB", sage: "#D3E2C6", sky: "#CDE1EE" }, COLORS = Object.keys(PAPER) as Color[];
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = {
  here: l("{n} też jest na tej stronie. Zostaje to, co zapisane jako ostatnie.", "{n} is on this page too. What is saved last is what stays.", "Su questa pagina c'è anche {n}. Resta quello che viene salvato per ultimo."), on: l("Teraz w panelu", "In the dashboard now", "Nel pannello adesso"), add: l("Karteczka", "Sticky note", "Biglietto"), all: l("Wszystkie karteczki", "All the notes", "Tutti i biglietti"), ph: l("Co warto pamiętać na tej stronie?", "What is worth remembering on this page?", "Che cosa c'è da ricordare in questa pagina?"), team: l("Dla całego zespołu", "For the whole team", "Per tutto il team"), mine: l("Tylko dla mnie", "Only for me", "Solo per me"), save: l("Przyklej", "Stick it", "Attacca"), cancel: l("Anuluj", "Cancel", "Annulla"), done: l("Zrobione", "Done", "Fatto"), edit: l("Zmień", "Change", "Modifica"), del: l("Usuń", "Delete", "Elimina"), none: l("Nie ma żadnych karteczek.", "There are no notes.", "Non c'è nessun biglietto."), go: l("Idź do strony", "Go to the page", "Vai alla pagina"), color: l("Kolor", "Colour", "Colore"), close: l("Zamknij", "Close", "Chiudi"),
};
/** One address for the same tool, opened in the dashboard or in a panel; the open tab counts, the search does not. */
export function notePath(path: string, search: string): string { const m = /^\/desk\/(\w+)(\/.*)?$/.exec(path), base = m && m[1] !== "reader" && m[2] ? `/admin${m[2]}` : path, q = new URLSearchParams(search), tab = ["tab", "t"].flatMap((k) => (q.get(k) ? [`${k}=${q.get(k)}`] : [])).join("&"); return (base + (tab ? `?${tab}` : "")).toLowerCase().replace(/[^a-z0-9/_?=&.-]/g, "").slice(0, 200) || "/admin"; }

export function TeamHere() {
  const showMates = useFeature("teamHere"), showNotes = useFeature("adminNotes"), L = adminLang(useLocale()), t = (k: keyof typeof X) => X[k][L], path = usePathname(), { user, profile } = useAuth(), [at, setAt] = useState(""), [mates, setMates] = useState<Mate[]>([]), [notes, setNotes] = useState<Note[]>([]), [form, setForm] = useState<{ id?: number; body: string; color: Color; team: boolean } | null>(null), [all, setAll] = useState(false), [err, setErr] = useState("");
  useEffect(() => { const f = () => setAt(notePath(path, location.search)); f(); window.addEventListener("popstate", f); const i = setInterval(f, 1500); return () => { window.removeEventListener("popstate", f); clearInterval(i); }; }, [path]);
  const me = user?.id ?? "", name = profile?.full_name || user?.email?.split("@")[0] || "";
  const load = useCallback(async () => { const { data } = await supabaseBrowser().from("admin_notes" as never).select("id, path, body, color, team, by_user, created_at, done_at, profiles(full_name)").is("done_at", null).order("created_at", { ascending: false }).limit(200); setNotes((data ?? []) as unknown as Note[]); }, []);
  useEffect(() => { if (showNotes && me) void load(); }, [showNotes, me, load]);
  // The room: its name is known only to the team; each one says who and where.
  const [say, setSay] = useState<((p: string) => void) | null>(null);
  useEffect(() => {
    if (!showMates || !me) return; const db = supabaseBrowser(); let ch: ReturnType<typeof db.channel> | null = null, on = true;
    void db.rpc("team_room" as never).then(({ data }) => { if (!on || !data) return; ch = db.channel(`team:${String(data)}`, { config: { presence: { key: me } } }); ch.on("presence", { event: "sync" }, () => { const s = ch!.presenceState<Mate>(); setMates(Object.entries(s).filter(([k]) => k !== me).flatMap(([k, v]) => v.map((x) => ({ id: k, n: String(x.n ?? "").slice(0, 60), p: String(x.p ?? "") })))); }).subscribe((st) => { if (st === "SUBSCRIBED" && on) setSay(() => (p: string) => void ch!.track({ id: me, n: name, p })); }); });
    return () => { on = false; setSay(null); if (ch) void db.removeChannel(ch); };
  }, [showMates, me, name]);
  useEffect(() => { if (at) say?.(at); }, [at, say]);
  const same = useMemo(() => [...new Set(mates.filter((m) => m.p === at).map((m) => m.n))], [mates, at]), others = useMemo(() => [...new Set(mates.map((m) => m.n))], [mates]), mine = notes.filter((n) => n.path === at);
  if (!me || (!showMates && !showNotes)) return null;
  const save = async () => { if (!form?.body.trim()) return; const v = { body: form.body.trim().slice(0, 800), color: form.color, team: form.team }, db = supabaseBrowser().from("admin_notes" as never), { error } = form.id ? await db.update(v as never).eq("id", form.id) : await db.insert({ ...v, path: at } as never); if (error) return setErr(error.message); setErr(""); setForm(null); void load(); };
  const end = async (n: Note, del?: boolean) => { const db = supabaseBrowser().from("admin_notes" as never), { error } = del ? await db.delete().eq("id", n.id) : await db.update({ done_at: new Date().toISOString() } as never).eq("id", n.id); if (error) setErr(error.message); else setNotes((a) => a.filter((x) => x.id !== n.id)); };
  const paper = (n: Note, link?: boolean) => <li key={n.id} style={{ background: PAPER[n.color] }} className="flex flex-col rounded-[4px] p-4 text-[#2B2118] shadow-[0_6px_16px_-8px_rgba(0,0,0,.45)]"><p className="text-[16px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{n.body}</p><p className="mt-3 text-[14.5px] opacity-70">{n.by_user === me ? (n.team ? t("team") : t("mine")) : (n.profiles?.full_name ?? "")}{" "}{new Date(n.created_at).toLocaleDateString(L, { day: "numeric", month: "long" })}</p><div className="mt-auto flex flex-wrap gap-x-5 pt-2 text-[15px]">{link && <Link href={n.path} onClick={() => setAll(false)} className="min-h-10 content-center underline underline-offset-4">{t("go")}</Link>}<button type="button" onClick={() => void end(n)} className="min-h-10 underline underline-offset-4">{t("done")}</button>{n.by_user === me && !link && <><button type="button" onClick={() => setForm({ id: n.id, body: n.body, color: n.color, team: n.team })} className="min-h-10 underline underline-offset-4">{t("edit")}</button><button type="button" onClick={() => void end(n, true)} className="min-h-10 underline underline-offset-4">{t("del")}</button></>}</div></li>;
  const small = "inline-flex min-h-10 items-center gap-2 rounded-full border border-black/12 px-4 text-[15px] transition hover:border-[#B08D57] dark:border-white/18", grid = "grid gap-3 sm:grid-cols-2 xl:grid-cols-3";
  return (
    <section aria-label={t("add")} data-print-hide className="mb-6 print:hidden">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {same.length > 0 && <p role="status" className="mr-auto rounded-2xl border border-[#B08D57]/60 bg-[#B08D57]/12 px-4 py-2 text-[15px]">{t("here").replace("{n}", same.join(", "))}</p>}
        {!same.length && others.length > 0 && <p className="mr-auto text-[15px] text-black/60 dark:text-white/60">{t("on")}: {others.join(", ")}</p>}
        {showNotes && <>{notes.length > mine.length && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={small}>{all ? t("close") : `${t("all")} (${notes.length})`}</button>}{!form && <button type="button" onClick={() => setForm({ body: "", color: "sun", team: true })} className={small}><Icon name="plus" className="h-4 w-4" />{t("add")}</button>}</>}
      </div>
      {form && <div style={{ background: PAPER[form.color] }} className="mt-3 rounded-[4px] p-4 text-[#2B2118] shadow-[0_6px_16px_-8px_rgba(0,0,0,.45)]"><textarea autoFocus rows={3} maxLength={800} value={form.body} aria-label={t("add")} placeholder={t("ph")} onChange={(e) => setForm({ ...form, body: e.target.value })} className="w-full resize-y bg-transparent text-[16.5px] leading-relaxed outline-none placeholder:text-[#2B2118]/55" />
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3"><div role="group" aria-label={t("color")} className="flex gap-2">{COLORS.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={form.color === c} onClick={() => setForm({ ...form, color: c })} style={{ background: PAPER[c] }} className={cn("h-9 w-9 rounded-full border-2", form.color === c ? "border-[#2B2118]" : "border-[#2B2118]/25")} />)}</div><label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[15.5px]"><input type="checkbox" checked={form.team} onChange={(e) => setForm({ ...form, team: e.target.checked })} className="h-5 w-5 accent-[#2B2118]" />{t("team")}</label><div className="ml-auto flex gap-2"><button type="button" onClick={() => { setForm(null); setErr(""); }} className="min-h-11 px-3 text-[15.5px] underline underline-offset-4">{t("cancel")}</button><button type="button" disabled={!form.body.trim()} onClick={() => void save()} className="min-h-11 rounded-full bg-[#2B2118] px-5 text-[15.5px] text-white disabled:opacity-40">{t("save")}</button></div></div></div>}
      {err && <p role="alert" className="mt-2 text-[15px] text-red-700 dark:text-red-300">{err}</p>}
      {showNotes && !all && mine.length > 0 && <ul className={cn("mt-3", grid)}>{mine.map((n) => paper(n))}</ul>}
      {showNotes && all && <ul className={cn("mt-3", grid)}>{notes.map((n) => paper(n, n.path !== at))}</ul>}
    </section>
  );
}

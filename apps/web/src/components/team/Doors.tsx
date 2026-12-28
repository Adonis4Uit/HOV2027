"use client";
/** N91b: the ways in for whoever works with us: the administration (only administrators) and one door for every panel the person has. Same names and colours as in Admin, Panels of the team. */
import { useLocale } from "next-intl";
import Image from "next/image";
import { focusOf } from "@/lib/media-picks";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useUiMedia } from "@/components/ui/SiteUi";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { DOOR_PLACES, type DoorPlace, useDoorPrefs, useLiveCalls } from "@/lib/door-prefs";
import { DESKS, type DesksCfg, type L3, normalizeDesks } from "@/lib/desks";
import { supabaseBrowser } from "@/lib/supabase/client";
import { desksOf, isTeam, roleOf } from "@/lib/team";

const T: Record<"enter" | "admin" | "adminT" | "yours" | "asked" | "going" | "times" | "choose" | "chooseT" | "close" | "wants" | "sit" | "later" | `at_${DoorPlace}`, L3> = {
  enter: { pl: "Wejdź: {n}", en: "Enter: {n}", it: "Entra: {n}" }, admin: { pl: "Panel administracyjny", en: "Administration", it: "Pannello amministrativo" },
  adminT: { pl: "Cała strona, sklep, osoby i ustawienia.", en: "The whole site, the shop, people and settings.", it: "Tutto il sito, il negozio, le persone e le impostazioni." }, yours: { pl: "Twoje panele", en: "Your panels", it: "I tuoi pannelli" },
  asked: { pl: "Prośba o czytanie", en: "Reading requested", it: "Lettura richiesta" }, going: { pl: "Czytanie trwa", en: "Reading in progress", it: "Lettura in corso" }, times: { pl: "Prośby o termin", en: "Requests for a time", it: "Richieste di un orario" },
  choose: { pl: "Które panele i gdzie", en: "Which panels, and where", it: "Quali pannelli, e dove" }, chooseT: { pl: "Odznacz to, czego nie chcesz widzieć w danym miejscu. Gdy ktoś czeka przy stole na żywo, Panel Astrologii pokaże się i tak.", en: "Untick what you do not want to see in a place. When somebody waits at the live table, the Astrology panel shows itself anyway.", it: "Togli la spunta a quello che non vuoi vedere in un posto. Se qualcuno aspetta al tavolo dal vivo, il Pannello Astrologia compare comunque." }, close: { pl: "Zamknij", en: "Close", it: "Chiudi" },
  at_menu: { pl: "Menu profilu", en: "Menu of the profile", it: "Menu del profilo" }, at_account: { pl: "Moje konto", en: "My account", it: "Il mio account" }, at_admin: { pl: "Administracja", en: "Administration", it: "Amministrazione" },
  wants: { pl: "{n} czeka przy stole na żywo", en: "{n} is waiting at the live table", it: "{n} aspetta al tavolo dal vivo" }, sit: { pl: "Usiądź", en: "Sit down", it: "Siediti" }, later: { pl: "Nie teraz", en: "Not now", it: "Non adesso" },
};
let asked: Promise<DesksCfg> | null = null;
const names = () => (asked ??= Promise.resolve(supabaseBrowser().from("site_settings").select("value").eq("key", "desks").maybeSingle()).then(({ data }) => normalizeDesks((data as { value?: unknown } | null)?.value), () => normalizeDesks(null)));
export type Door = { key: string; href: string; name: string; text: string; color: string; icon: "shield" | (typeof DESKS)["reader"]["icon"] };
/** Every door of who is signed in; empty for a client. */
export function useDoors(): { doors: Door[]; title: string; enter: (n: string) => string } {
  const L = useLocale() as keyof L3, { profile } = useAuth(), team = isTeam(profile), [cfg, setCfg] = useState<DesksCfg>(() => normalizeDesks(null)), t = (k: keyof typeof T) => T[k][L] ?? T[k].en;
  useEffect(() => { if (team) void names().then(setCfg); }, [team]);
  const doors: Door[] = !team ? [] : [...(roleOf(profile) === "admin" ? [{ key: "admin", href: "/admin", name: t("admin"), text: t("adminT"), color: "#17151A", icon: "shield" as const }] : []), ...desksOf(profile).map((d) => ({ key: d, href: `/desk/${d}`, name: cfg[d].name[L] || DESKS[d].name[L] || DESKS[d].name.en, text: DESKS[d].lead[L] ?? DESKS[d].lead.en, color: cfg[d].color || DESKS[d].color, icon: DESKS[d].icon }))];
  return { doors, title: t("yours"), enter: (n) => t("enter").replace("{n}", n) };
}
/** What is happening at a live table, lit: the only thing that shows by itself while the doors are folded. */
export function LiveLit({ onNavigate, className, card }: { onNavigate?: () => void; className?: string; card?: boolean }) {
  const c = useLiveCalls(), L = useLocale() as keyof L3, { doors } = useDoors(), d = doors.find((x) => x.key === "reader"), t = (k: keyof typeof T) => T[k][L] ?? T[k].en; if (!d) return null;
  const list = [...c.wait.map((x) => ({ key: x.code, href: `/desk/reader/live?t=${x.code}`, tag: t("asked"), who: x.who, hot: true })), ...c.open.slice(0, 2).map((x) => ({ key: x.code, href: `/desk/reader/live?t=${x.code}`, tag: t("going"), who: x.who, hot: false })), ...(c.asks ? [{ key: "asks", href: "/desk/reader/live", tag: String(c.asks), who: t("times"), hot: false }] : [])]; if (!list.length) return null;
  return <ul className={cn("grid gap-1.5", className)}>{list.map((x) => <li key={x.key}><Link href={x.href} onClick={onNavigate} className={cn("group relative flex items-center gap-3 overflow-hidden rounded-xl text-[#FBF3E8]", card ? "min-h-24 px-5 py-4" : "min-h-14 px-3.5 py-2", x.hot ? "hov-door-lit ring-2 ring-[#F0D9A4]" : "ring-1 ring-[#E8C27A]/60")} style={{ background: d.color }}><Icon name="tarot" className={cn("shrink-0 text-[#F0D9A4]", card ? "h-7 w-7" : "h-5 w-5")} /><span className="min-w-0 flex-1 text-left tracking-normal normal-case"><span className={cn("block truncate leading-tight", card ? "font-display text-[1.5rem]" : "text-[15.5px]")}>{x.who}</span><span className={cn("mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[14px] leading-snug", x.hot ? "bg-[#F0D9A4] text-[#2a1120]" : "bg-white/18")}><span aria-hidden className={cn("h-2 w-2 rounded-full", x.hot ? "animate-[hov-pulse_1.3s_ease-in-out_infinite] bg-[#B3204D]" : "bg-[#6FCF97]")} />{x.tag}</span></span><Icon name="arrow" className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" /></Link></li>)}</ul>;
}
/** One line with the names folded away; opened by who needs it. Closed every time a page opens. */
function Fold({ place, title, count, className, tone, gear, children }: { place: DoorPlace; title: string; count: number; className?: string; tone?: string; gear: () => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false), L = useLocale() as keyof L3, id = `doors-${place}`;
  return (
    <div className={className}>
      <div className="flex items-center"><button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl px-3 text-left text-[15.5px] tracking-normal normal-case transition-colors hover:bg-current/8" style={{ color: tone }}><Icon name="shield" className="h-[18px] w-[18px] shrink-0 opacity-80" /><span className="min-w-0 flex-1 truncate">{title}{count > 0 && <span className="opacity-60"> ({count})</span>}</span><Icon name="arrow" className={cn("h-4 w-4 shrink-0 transition-transform", open ? "-rotate-90" : "rotate-90")} /></button>
        {open && <button type="button" onClick={gear} aria-label={T.choose[L] ?? T.choose.en} title={T.choose[L] ?? T.choose.en} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-current/8" style={{ color: tone }}><Icon name="settings" className="h-[18px] w-[18px]" /></button>}</div>
      {open && <div id={id} className="hov-two-in pt-1.5">{children}</div>}
    </div>
  );
}
/** Which panels are shown where: the menu of the profile, the account, the administration. */
function Chooser({ doors, onClose }: { doors: Door[]; onClose: () => void }) {
  const L = useLocale() as keyof L3, t = (k: keyof typeof T) => T[k][L] ?? T[k].en, { prefs, save } = useDoorPrefs(), box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelector("button")?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [onClose]);
  const set = (p: DoorPlace, key: string, on: boolean) => void save({ ...prefs, [p]: on ? prefs[p].filter((x) => x !== key) : [...prefs[p], key] });
  return createPortal(
    <div role="dialog" aria-modal aria-label={t("choose")} className="fixed inset-0 z-[130] flex items-end justify-center bg-black/55 sm:items-center sm:p-6" onPointerDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} className="hov-two-in max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-[24px] bg-bg p-6 text-ink shadow-2xl sm:rounded-[24px] sm:p-8">
        <div className="flex items-start gap-4"><h2 className="min-w-0 flex-1 font-display text-[1.8rem] leading-tight">{t("choose")}</h2><button type="button" onClick={onClose} aria-label={t("close")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-ink/8"><Icon name="close" className="h-5 w-5" /></button></div>
        <p className="mt-1.5 text-[16px] leading-relaxed text-muted">{t("chooseT")}</p>
        {DOOR_PLACES.map((p) => <fieldset key={p} className="mt-6 border-t border-hairline pt-4"><legend className="sr-only">{t(`at_${p}`)}</legend><p aria-hidden className="font-display text-[1.3rem]">{t(`at_${p}`)}</p><div className="mt-1 grid gap-x-6 sm:grid-cols-2">{doors.filter((d) => d.key !== "admin").map((d) => <label key={d.key} className="flex min-h-12 cursor-pointer items-center gap-3 text-[16px] leading-tight"><input type="checkbox" checked={!prefs[p].includes(d.key)} onChange={(e) => set(p, d.key, e.target.checked)} className="h-5 w-5 shrink-0 accent-[#B08D57]" /><span aria-hidden className="h-4 w-4 shrink-0 rounded-full ring-1 ring-ink/15" style={{ background: d.color }} />{d.name}</label>)}</div></fieldset>)}
      </div>
    </div>, document.body);
}
/** The panels as coloured rows, folded: in the menu of the account, in the phone menu, beside the pages of the account. */
export function DoorRows({ admin = false, place, onNavigate, className, dense }: { /** Where it is: what is hidden there does not appear. */ place: "menu" | "account"; /** With the big door of the administration above, on its own: it is never folded with the panels. */ admin?: boolean; onNavigate?: () => void; className?: string; dense?: boolean }) {
  const { doors, title } = useDoors(), { prefs } = useDoorPrefs(), [gear, setGear] = useState(false), all = doors.filter((d) => d.key !== "admin"), list = all.filter((d) => !prefs[place].includes(d.key)), main = admin ? doors.find((d) => d.key === "admin") : undefined; if (!all.length && !main) return null;
  return (
    <div className={className}>
      {main && <Link href={main.href} onClick={onNavigate} className="group mb-1.5 flex min-h-[4.25rem] items-center gap-3.5 rounded-xl bg-ink px-4 text-bg transition-colors hover:bg-plum"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/60"><Icon name="shield" className="h-[18px] w-[18px] text-gold" /></span><span className="min-w-0 flex-1 text-left font-display text-[1.25rem] leading-tight tracking-normal normal-case">{main.name}</span><Icon name="arrow" className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" /></Link>}
      <LiveLit onNavigate={onNavigate} className="mb-1.5" />
      {/* With everything hidden the account still keeps the line that brings them back. */}
      {all.length > 0 && (list.length > 0 || place === "account") && <Fold place={place} title={title} count={list.length} gear={() => setGear(true)}><ul className="grid gap-1.5">{list.map((d) => <li key={d.key}><Link href={d.href} onClick={onNavigate} className={cn("group flex items-center gap-3 rounded-xl px-3.5 text-[15px] leading-tight text-[#FBF3E8] ring-1 ring-white/15 transition-[filter] hover:brightness-125", dense ? "min-h-11" : "min-h-12")} style={{ background: d.color }}><Icon name={d.icon} className="h-[18px] w-[18px] shrink-0 text-[#E8C27A]" /><span className="min-w-0 flex-1 py-1.5 text-left tracking-normal normal-case">{d.name}</span><Icon name="arrow" className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" /></Link></li>)}</ul></Fold>}
      {gear && <Chooser doors={doors} onClose={() => setGear(false)} />}
    </div>
  );
}
/** Short names for narrow places. */
const SHORT: Record<string, L3> = { reader: { pl: "Astrologia", en: "Astrology", it: "Astrologia" }, moderator: { pl: "Moderacja", en: "Moderation", it: "Moderazione" }, shop: { pl: "Sklep", en: "Shop", it: "Negozio" }, content: { pl: "Treści", en: "Contents", it: "Contenuti" } };
/** At the top of the menu of the dashboard. */
export function DoorTiles({ title, accent, onNavigate }: { title: string; accent: string; onNavigate?: () => void }) {
  const { doors } = useDoors(), { prefs } = useDoorPrefs(), [gear, setGear] = useState(false), L = useLocale() as keyof L3, list = doors.filter((d) => d.key !== "admin" && !prefs.admin.includes(d.key)); if (doors.length < 2) return null;
  return <div className="px-1 pb-4"><LiveLit onNavigate={onNavigate} className="mb-1.5" />{list.length > 0 && <Fold place="admin" title={title} count={list.length} tone={accent} gear={() => setGear(true)}><ul className="grid gap-1.5">{list.map((d) => <li key={d.key}><Link href={d.href} onClick={onNavigate} title={d.name} className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-[14px] leading-tight text-[#FBF3E8] ring-1 ring-white/20 hover:brightness-125" style={{ background: d.color }}><Icon name={d.icon} className="h-4 w-4 shrink-0 text-[#E8C27A]" /><span className="min-w-0 flex-1">{SHORT[d.key]?.[L] ?? d.name}</span><Icon name="arrow" className="h-3.5 w-3.5 shrink-0" /></Link></li>)}</ul></Fold>}{gear && <Chooser doors={doors} onClose={() => setGear(false)} />}</div>;
}
/** The big doors of the first page of the account: the cover of each panel (Admin, Images, Covers of the panels) over its colour. */
export function DoorCards({ className, app }: { className?: string; /** In HOV APP: one column, without the administration (the app has its own). */ app?: boolean }) {
  const { doors: every, title } = useDoors(), { prefs } = useDoorPrefs(), [gear, setGear] = useState(false), all = every.filter((d) => d.key !== "admin"), main = app ? undefined : every.find((d) => d.key === "admin"), doors = all.filter((d) => !prefs.account.includes(d.key)); if (!all.length && !main) return null;
  return <section aria-label={title} className={className}><LiveLit card className="mb-3" />{main && <ul className={cn("grid", all.length > 0 && "mb-3")}><DoorCard d={main} i={0} /></ul>}{all.length > 0 && <Fold place="account" title={title} count={doors.length} gear={() => setGear(true)} className="rounded-[18px] border border-hairline p-1.5"><ul className={cn("grid gap-3 p-1.5 pt-0", !app && doors.length > 1 && "sm:grid-cols-2", !app && doors.length > 2 && "xl:grid-cols-3")}>{doors.map((d, i) => <DoorCard key={d.key} d={d} i={i} />)}</ul></Fold>}{gear && <Chooser doors={every} onClose={() => setGear(false)} />}</section>;
}
function DoorCard({ d, i }: { d: Door; i: number }) {
  const pic = useUiMedia(`desk.${d.key}`), wide = d.key === "admin";
  return (
    <li className="hov-two-in" style={{ animationDelay: `${i * 70}ms` }}>
      <Link href={d.href} className={cn("group relative flex h-full min-h-52 flex-col justify-end overflow-hidden rounded-[22px] text-[#FBF3E8] md:min-h-60", wide && "min-h-68 md:min-h-[19rem]")} style={{ background: d.color }}>
        {pic && <Image src={pic} alt="" fill sizes="(min-width: 1280px) 420px, (min-width: 640px) 50vw, 100vw" style={{ objectPosition: focusOf(pic, "78% 50%") }} className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04] motion-reduce:transition-none" />}
        {/* The wide card of the administration keeps its picture (and the logo in it) clear: the words stand on a low shade. */}
        <span aria-hidden className="absolute inset-0" style={{ background: wide ? `linear-gradient(to top, ${d.color} 4%, ${d.color}CC 24%, ${d.color}00 52%)` : `linear-gradient(to top, ${d.color} 8%, ${d.color}D9 42%, ${d.color}26 82%)` }} />
        <span className="relative flex items-end gap-4 p-5 md:p-6"><span className="min-w-0 flex-1"><span className="block font-display text-[1.65rem] leading-[1.08] text-balance">{d.name}</span><span className="mt-1.5 block text-[15.5px] leading-snug text-[#FBF3E8]/90">{d.text}</span></span><Icon name="arrow" className="mb-1 h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" /></span>
      </Link>
    </li>
  );
}

/** A small light on the picture of the profile when somebody waits. */
export function LiveDot() { const c = useLiveCalls(); return c.wait.length ? <span aria-hidden className="absolute -top-0.5 -right-0.5 z-10 h-3 w-3 animate-[hov-pulse_1.3s_ease-in-out_infinite] rounded-full bg-[#D9486E] ring-2 ring-bg" /> : null; }
/** Somebody waits: a strip at the foot of any page, until she is answered or put off. */
export function LiveCall() {
  const c = useLiveCalls(), L = useLocale() as keyof L3, t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [off, setOff] = useState<string[]>([]), x = c.wait.find((w) => !off.includes(w.code)), [on, setOn] = useState(false), path = usePathname();
  useEffect(() => { setOn(true); try { setOff(JSON.parse(sessionStorage.getItem("hov.live.off") ?? "[]") as string[]); } catch { /* closed */ } }, []);
  // At the table itself nothing may cover the words: there the list of the panel tells.
  if (!on || !x || path.startsWith("/desk/reader/live")) return null; const put = () => { const n = [...off, x.code].slice(-20); setOff(n); try { sessionStorage.setItem("hov.live.off", JSON.stringify(n)); } catch { /* closed */ } };
  return createPortal(<div role="alert" className="hov-door-lit hov-two-in fixed inset-x-3 bottom-[calc(5.4rem+env(safe-area-inset-bottom))] z-[88] mx-auto flex max-w-lg flex-wrap items-center gap-x-4 gap-y-3 rounded-[22px] bg-[#2a1120] p-4 text-[#FBF3E8] shadow-2xl ring-2 ring-[#F0D9A4] sm:bottom-6 sm:flex-nowrap sm:p-5"><Icon name="tarot" className="h-7 w-7 shrink-0 text-[#F0D9A4]" /><p className="min-w-0 flex-1 basis-52 font-display text-[1.25rem] leading-tight">{t("wants").replace("{n}", x.who)}</p><span className="flex shrink-0 items-center gap-1 max-sm:w-full"><Link href={`/desk/reader/live?t=${x.code}`} onClick={put} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#F0D9A4] px-6 text-[16px] text-[#2a1120]">{t("sit")}</Link><button type="button" onClick={put} className="min-h-12 rounded-full px-4 text-[15.5px] hover:bg-white/10">{t("later")}</button></span></div>, document.body);
}

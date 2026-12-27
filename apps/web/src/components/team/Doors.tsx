"use client";
/** N91b: the ways in for whoever works with us: the administration (only administrators) and one door for every panel the person has. Same names and colours as in Admin, Panels of the team. */
import { useLocale } from "next-intl";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useUiMedia } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { DESKS, type DesksCfg, type L3, normalizeDesks } from "@/lib/desks";
import { supabaseBrowser } from "@/lib/supabase/client";
import { desksOf, isTeam, roleOf } from "@/lib/team";

const T: Record<"enter" | "admin" | "adminT" | "yours", L3> = {
  enter: { pl: "Wejdź: {n}", en: "Enter: {n}", it: "Entra: {n}" }, admin: { pl: "Panel administracyjny", en: "Administration", it: "Pannello amministrativo" },
  adminT: { pl: "Cała strona, sklep, osoby i ustawienia.", en: "The whole site, the shop, people and settings.", it: "Tutto il sito, il negozio, le persone e le impostazioni." }, yours: { pl: "Twoje panele", en: "Your panels", it: "I tuoi pannelli" },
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
/** The panels as coloured rows: in the menu of the account, in the phone menu, beside the pages of the account, at the foot of the dashboard. */
export function DoorRows({ admin = true, onNavigate, className, dense }: { /** With the administration first. */ admin?: boolean; onNavigate?: () => void; className?: string; dense?: boolean }) {
  const { doors } = useDoors(), list = doors.filter((d) => admin || d.key !== "admin"); if (!list.length) return null;
  return <ul className={cn("grid gap-1.5", className)}>{list.map((d) => <li key={d.key}><Link href={d.href} onClick={onNavigate} className={cn("group flex items-center gap-3 rounded-xl px-3.5 text-[15px] leading-tight text-[#FBF3E8] ring-1 ring-white/15 transition-[filter] hover:brightness-125", dense ? "min-h-11" : "min-h-12")} style={{ background: d.color }}><Icon name={d.icon} className="h-[18px] w-[18px] shrink-0 text-[#E8C27A]" /><span className="min-w-0 flex-1 py-1.5 text-left tracking-normal normal-case">{d.name}</span><Icon name="arrow" className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" /></Link></li>)}</ul>;
}
/** Short names for narrow places. */
const SHORT: Record<string, L3> = { reader: { pl: "Astrologia", en: "Astrology", it: "Astrologia" }, moderator: { pl: "Moderacja", en: "Moderation", it: "Moderazione" }, shop: { pl: "Sklep", en: "Shop", it: "Negozio" }, content: { pl: "Treści", en: "Contents", it: "Contenuti" } };
/** At the top of the menu of the dashboard. */
export function DoorTiles({ title, accent, onNavigate }: { title: string; accent: string; onNavigate?: () => void }) {
  const { doors } = useDoors(), L = useLocale() as keyof L3, list = doors.filter((d) => d.key !== "admin"); if (!list.length) return null;
  return <div className="px-1 pb-4"><p className="px-2 pb-2 text-[14px]" style={{ color: accent }}>{title}</p><ul className="grid gap-1.5">{list.map((d) => <li key={d.key}><Link href={d.href} onClick={onNavigate} title={d.name} className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-[14px] leading-tight text-[#FBF3E8] ring-1 ring-white/20 hover:brightness-125" style={{ background: d.color }}><Icon name={d.icon} className="h-4 w-4 shrink-0 text-[#E8C27A]" /><span className="min-w-0 flex-1">{SHORT[d.key]?.[L] ?? d.name}</span><Icon name="arrow" className="h-3.5 w-3.5 shrink-0" /></Link></li>)}</ul></div>;
}
/** The big doors of the first page of the account: the cover of each panel (Admin, Images, Covers of the panels) over its colour. */
export function DoorCards({ className, app }: { className?: string; /** In HOV APP: one column, without the administration (the app has its own). */ app?: boolean }) {
  const { doors: all, title } = useDoors(), doors = app ? all.filter((d) => d.key !== "admin") : all; if (!doors.length) return null;
  return <section aria-label={title} className={className}><h2 className="font-display text-3xl leading-tight">{title}</h2><ul className={cn("mt-4 grid gap-3", !app && doors.length > 1 && "sm:grid-cols-2", !app && doors.length > 2 && "xl:grid-cols-3")}>{doors.map((d, i) => <DoorCard key={d.key} d={d} i={i} />)}</ul></section>;
}
function DoorCard({ d, i }: { d: Door; i: number }) {
  const pic = useUiMedia(`desk.${d.key}`);
  return (
    <li className="hov-two-in" style={{ animationDelay: `${i * 70}ms` }}>
      <Link href={d.href} className="group relative flex h-full min-h-52 flex-col justify-end overflow-hidden rounded-[22px] text-[#FBF3E8] md:min-h-60" style={{ background: d.color }}>
        {pic && <Image src={pic} alt="" fill sizes="(min-width: 1280px) 420px, (min-width: 640px) 50vw, 100vw" className="object-cover object-[78%_50%] transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04] motion-reduce:transition-none" />}
        <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(to top, ${d.color} 8%, ${d.color}D9 42%, ${d.color}26 82%)` }} />
        <span className="relative flex items-end gap-4 p-5 md:p-6"><span className="min-w-0 flex-1"><span className="block font-display text-[1.65rem] leading-[1.08] text-balance">{d.name}</span><span className="mt-1.5 block text-[15.5px] leading-snug text-[#FBF3E8]/90">{d.text}</span></span><Icon name="arrow" className="mb-1 h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" /></span>
      </Link>
    </li>
  );
}

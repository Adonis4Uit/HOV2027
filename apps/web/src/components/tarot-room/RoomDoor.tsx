"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import type { Room } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { openSpreads, type TarotRooms } from "@/lib/tarot-rooms";
import type { Gate } from "@/lib/app-access";
import { keep, kept, type Kept, SpreadMap } from "./kit";

const ReadingRoom = dynamic(() => import("./ReadingRoom").then((m) => m.ReadingRoom), { ssr: false });

/** The door of the reading room: a wide invitation with six spreads one can start from. The address «#room» (or «#room-celtic») opens it at once. */
export function RoomDoor({ room, rooms, signs, app, image, gates, className }: { gates?: Record<string, Gate>; room: Room; rooms: TarotRooms; signs: Record<string, string>; app?: boolean; image?: string; className?: string }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), { decks } = useOracle(), [open, setOpen] = useState<string | null>(null), list = openSpreads(rooms, room), [left, setLeft] = useState<Kept | null>(null), [resume, setResume] = useState<Kept | null>(null);
  // A reading left in this tab: offered again at the door; back from the sign-in page it opens by itself.
  useEffect(() => { const k = kept(room); setLeft(k); if (k?.back) { keep(room, { ...k, back: false }); setResume(k); setOpen(""); } }, [room]);
  useEffect(() => { const f = () => { const m = /^#room(?:-(.+))?$/.exec(window.location.hash); if (m) setOpen(m[1] ?? ""); }; f(); window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); }, []);
  // E7: the spread of these days, from the calendar of the dashboard.
  const [now, setNow] = useState<{ id: string; why: string } | null>(null), front = now ? list.find((s) => s.id === now.id) : undefined;
  useEffect(() => { let on = true; if (rooms.plan.some((p) => p.room === room && !p.off)) void import("@/lib/spread-plan").then((m) => { const x = m.spreadToday(rooms, room); if (on && x) setNow({ id: x.id, why: x.why[lang] }); }); return () => { on = false; }; }, [rooms, room, lang]);
  const close = useCallback(() => { setOpen(null); setResume(null); setLeft(kept(room)); if (window.location.hash.startsWith("#room")) history.replaceState(history.state, "", window.location.pathname + window.location.search); }, [room]);
  if (!rooms[room].on || !list.length) return null;
  const some = list.filter((s) => s.pos.length > 1 && s.id !== front?.id).slice(0, 6);
  return (
    <section id="table" className={cn("relative scroll-mt-28 overflow-hidden bg-[#1c0c17] text-[#F3E9DD]", app ? "rounded-[26px]" : "", className)}>
      {image && <Image src={image} alt="" fill sizes={app ? "(min-width: 900px) 860px, 100vw" : "100vw"} className="object-cover" />}
      <div aria-hidden className={cn("absolute inset-0", image ? "bg-[linear-gradient(90deg,rgba(23,9,18,.94)_18%,rgba(23,9,18,.72)_55%,rgba(23,9,18,.35))]" : "bg-[radial-gradient(90%_90%_at_80%_20%,#5a1c40,transparent_65%)]")} />
      <div className={cn("relative mx-auto", app ? "p-6 sm:p-10" : "max-w-[1440px] hov-x py-16 md:py-24")}>
        <div className="max-w-2xl">
          <h2 className="font-display text-[clamp(2.4rem,6.4vw,4.6rem)] leading-[0.98] text-balance">{t(`${room}.door`)}</h2>
          <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/85">{t(`${room}.doorText`, { n: list.length, d: room === "couture" ? 1 : decks.length })}</p>
          <button type="button" onClick={() => setOpen("")} className="mt-8 inline-flex min-h-14 items-center gap-3 rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14] transition-colors hover:bg-[#dcbb83]">{t("enter")}<Icon name="arrow" className="h-4 w-4" /></button>
          {left && list.some((s) => s.id === left.spread) && <button type="button" onClick={() => { setResume(left); setOpen(""); }} className="mt-4 block min-h-12 text-left text-[17px] underline decoration-[#C9A46A] underline-offset-[7px]">{t("resume", { s: list.find((s) => s.id === left.spread)!.name[lang] })}</button>}
        </div>
        {front && now && <button type="button" onClick={() => setOpen(front.id)} className="group mt-10 grid w-full max-w-3xl grid-cols-[auto_minmax(0,1fr)] items-center gap-5 rounded-[20px] border border-[#C9A46A]/45 bg-[#C9A46A]/[0.08] p-5 text-left transition-colors hover:border-[#C9A46A] sm:gap-7 sm:p-6"><SpreadMap pos={front.pos} figure={front.figure} on className="h-24 w-auto max-w-[38vw] sm:h-28" /><span className="min-w-0"><span className="block text-[16px] text-[#E3C98F]">{now.why}</span><span className="mt-1 block font-display text-[1.7rem] leading-tight decoration-[#C9A46A] underline-offset-4 group-hover:underline sm:text-[2rem]">{front.name[lang]}</span><span className="mt-1.5 block text-[16px] leading-relaxed text-white/80">{front.when[lang]}</span></span></button>}
        <ul className={cn("mt-12 grid grid-cols-2 gap-x-4 gap-y-6 border-t border-white/20 pt-7 sm:grid-cols-3", !app && "lg:grid-cols-6")}>
          {some.map((s) => <li key={s.id}><button type="button" onClick={() => setOpen(s.id)} className="group flex h-full w-full flex-col items-start text-left"><SpreadMap pos={s.pos} figure={s.figure} className="h-16 w-auto max-w-full transition-transform duration-500 group-hover:-translate-y-1" /><span className="mt-3 font-display text-[1.25rem] leading-tight decoration-[#C9A46A] underline-offset-4 group-hover:underline">{s.name[lang]}</span><span className="mt-1 text-[15px] text-white/70">{t("n", { n: s.pos.length })}</span></button></li>)}
        </ul>
      </div>
      {open !== null && <ReadingRoom room={room} rooms={rooms} signs={signs} app={app} first={open || front?.id} resume={resume} gates={gates} onClose={close} />}
    </section>
  );
}

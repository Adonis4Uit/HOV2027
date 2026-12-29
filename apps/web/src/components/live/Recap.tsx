"use client";
/** N94: the end of a live table. Nobody is thrown out: both see the whole reading, with its cards, and can still talk; the table closes when one of them closes it. */
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { type Face, ROOM_BTN, ROOM_GHOST } from "@/components/tarot-room/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { LivePast, LiveView } from "@/lib/live";
import { sheetOf } from "@/lib/live-sheet";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { KeepThree } from "./KeepThree";
import { TableSheet } from "./TableSheet";

export function Recap({ v, client, here, onShut, leave, app, notes, talk }: { v: LiveView; /** How the client is called. */ client: string; here: boolean; onShut: () => Promise<string | null>; leave: string; app?: boolean; notes?: React.ReactNode; talk?: React.ReactNode }) {
  const t = useTranslations("LiveTable"), reader = v.side === "reader", closed = v.status === "closed", [body, setBody] = useState<string | null>(null), [faces, setFaces] = useState<Record<string, Face[]>>({}), [sure, setSure] = useState(false), [busy, setBusy] = useState(false);
  const table = useMemo<LivePast[]>(() => [...(v.state.past ?? []), { n: v.state.n, spread: v.state.spread, deck: v.state.deck, q: v.state.q, cards: v.state.cards, extra: v.state.extra }], [v.state]), decks = [...new Set(table.map((x) => x.deck ?? ""))].join();
  useEffect(() => { track("live.end"); }, []);
  // The text as it was handed over (she may have corrected it), in the language of the client.
  useEffect(() => { let off = false, n = 0; const ask = async () => { const { data } = await supabaseBrowser().from("readings").select("body").eq("id", v.reading!).maybeSingle(); if (off) return; if (data?.body) setBody(data.body as string); else if (n++ < 3) setTimeout(() => void ask(), 1500); else setBody(""); }; void ask(); return () => { off = true; }; }, [v.reading]);
  useEffect(() => { let off = false; for (const d of decks.split(",")) void fetch(`/api/tarot-read?room=classic&deck=${d}&lang=${v.lang}`).then((r) => (r.ok ? (r.json() as Promise<Face[]>) : [])).then((x) => { if (!off) setFaces((o) => ({ ...o, [d]: x })); }, () => {}); return () => { off = true; }; }, [decks, v.lang]);
  const ok = body !== null && decks.split(",").every((d) => faces[d]), rounds = useMemo(() => (ok ? sheetOf(body!, table, (d, n) => faces[d ?? ""]?.find((f) => f.n === n)) : []), [ok, body, table, faces]);
  const shut = async () => { if (!sure) { setSure(true); return; } setBusy(true); await onShut(); setBusy(false); };
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-lenis-prevent>
      <div className="mx-auto max-w-4xl px-5 pt-8 pb-20 sm:px-10 sm:pt-12">
        <header className="text-center">
          <Icon name="star" className="mx-auto h-7 w-7 text-[#E8C27A]" />
          <h1 className="mt-4 font-display text-[clamp(2.1rem,6vw,3.6rem)] leading-[1.03] text-balance">{t(reader ? "recap.titleR" : "recap.title")}</h1>
          <p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-white/85">{t(closed ? (reader ? "recap.closedR" : "recap.closed") : reader ? "recap.leadR" : "recap.lead", { n: client })}</p>
          {reader && !closed && <p className="mt-4 inline-flex items-center gap-2.5 rounded-full bg-white/10 px-4 py-2 text-[15.5px]"><span aria-hidden className={cn("h-2.5 w-2.5 rounded-full", here ? "bg-[#6FCF97]" : "bg-white/40")} />{t(here ? "recap.sees" : "recap.away", { n: client })}</p>}
        </header>
        <div lang={v.lang} className="mt-12">{ok ? <TableSheet rounds={rounds} dark /> : <p role="status" className="animate-pulse py-16 text-center text-[17px]">{t("coming")}</p>}</div>
        {ok && v.reading && <KeepThree rounds={rounds} id={v.reading} lang={v.lang} dark className="mt-14" />}
        <footer className="mt-14 border-t border-white/15 pt-8">
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={`/readings/view/${v.reading}`} target={closed ? undefined : "_blank"} className={closed ? ROOM_BTN : ROOM_GHOST}>{t(reader ? "recap.openR" : "openIt")}</Link>
            {closed ? <Link href={app ? "/hovapp/live" : leave} className={ROOM_GHOST}>{t("leave")}</Link> : <button type="button" disabled={busy} onClick={() => void shut()} className={ROOM_BTN}>{t(sure ? "recap.sure" : "recap.shut")}</button>}
          </div>
          {!closed && <p className="mx-auto mt-4 max-w-md text-center text-[15.5px] leading-relaxed text-white/70">{t(reader ? "recap.shutTR" : "recap.shutT")}</p>}
          {talk}
          {notes}
        </footer>
      </div>
    </div>
  );
}

"use client";
/* eslint-disable @next/next/no-img-element */
// E37: the visitor laid the cards at home and takes one picture; the cards are recognised and put in their places. Whatever is wrong is corrected here, before the reading.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { cn } from "@/lib/cn";
import type { Room, Spread } from "@/lib/spreads";
import { matchPlaces, type Seen } from "@/lib/photo-spread";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { askVision, toDataUrl } from "@/lib/vision";
import { type Drawn, type Face, ROOM_BTN, ROOM_GHOST } from "./kit";

type Slot = { n: number; rev: boolean } | null;

export function PhotoSpread({ room, spread, faces, taken, onDone }: { room: Room; spread: Spread; faces: Face[]; taken: number[]; onDone: (d: Drawn[]) => void }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), [pic, setPic] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [slots, setSlots] = useState<Slot[] | null>(null);
  const names = useMemo(() => [...faces].filter((f) => !taken.includes(f.n)), [faces, taken]);
  useEffect(() => () => { if (pic) URL.revokeObjectURL(pic); }, [pic]);
  const read = async (files: File[]) => {
    const f = files[0]; if (!f) return; const url = URL.createObjectURL(f); setPic(url); setErr(""); setSlots(null); setBusy(true);
    try {
      const img = new window.Image(); img.src = url; await img.decode();
      const r = await askVision<{ cards: Seen[] }>("tarot", toDataUrl(img, 1600), lang, { use: "site", room, count: spread.pos.length });
      if (!r.ok) { setErr(r.error === "limit" || r.error === "budget" || r.error === "off" ? r.error : "bad"); return; }
      const ok = new Set(names.map((x) => x.n)), found = (r.data.cards ?? []).filter((c, i, a) => ok.has(c.n) && a.findIndex((x) => x.n === c.n) === i);
      if (!found.length) { setErr("none"); return; }
      setSlots(matchPlaces(spread.pos, found)); track("room.photo");
    } catch { setErr("bad"); } finally { setBusy(false); }
  };
  const used = (slots ?? []).flatMap((s) => (s ? [s.n] : [])), ready = !!slots && used.length === spread.pos.length && new Set(used).size === used.length, missing = slots ? spread.pos.length - used.length : 0;
  const put = (i: number, s: Slot) => setSlots((a) => a!.map((x, j) => (j === i ? s : x)));
  return (
    <section className="mt-6 rounded-[22px] border border-[#C9A46A]/45 bg-white/[0.04] p-5 sm:p-7" aria-live="polite">
      <h3 className="font-display text-[1.6rem] leading-tight">{t(slots ? "photo.check" : "photo.title")}</h3>
      <p className="mt-2 max-w-xl text-[16.5px] leading-relaxed text-white/80">{slots ? (missing ? t("photo.missing", { n: missing }) : t("photo.checkText")) : t("photo.text")}</p>
      {(busy || slots) && pic && <span className="relative mt-5 block w-fit overflow-hidden rounded-[14px]"><img src={pic} alt="" className={cn("block max-h-[42vh] w-auto max-w-full", busy && "opacity-60")} />{busy && <span aria-hidden className="absolute inset-0 animate-pulse bg-[#C9A46A]/20" />}</span>}
      {slots && (
        <ol className="mt-6 divide-y divide-white/15 border-y border-white/15">
          {spread.pos.map((p, i) => { const s = slots[i] ?? null, f = s && faces.find((x) => x.n === s.n), twice = !!s && used.filter((n) => n === s.n).length > 1; return (
            <li key={i} className="grid grid-cols-[52px_minmax(0,1fr)] items-center gap-x-4 py-4">
              <span className={cn("block aspect-[2/3] overflow-hidden rounded-[5px] bg-white/10", s?.rev && "rotate-180")}>{f && <img src={f.img} alt="" className="h-full w-full object-cover" />}</span>
              <div className="min-w-0">
                <label htmlFor={`ph-${i}`} className="block text-[15.5px] text-[#E3C98F]">{i + 1}. {p.name[lang]}</label>
                <select id={`ph-${i}`} value={s?.n ?? ""} onChange={(e) => put(i, e.target.value ? { n: Number(e.target.value), rev: s?.rev ?? false } : null)} className={cn("mt-1.5 h-12 w-full max-w-sm rounded-[12px] border bg-[#22101c] px-3 text-[17px] outline-none focus:border-[#F0D9A4]", !s || twice ? "border-[#E9A08A]" : "border-white/25")}><option value="">{t("photo.pick")}</option>{names.map((x) => <option key={x.n} value={x.n}>{x.name}</option>)}</select>
                {twice && <p className="mt-1.5 text-[15px] text-[#F2B9A6]">{t("photo.twice")}</p>}
                {s && <label className="mt-1.5 inline-flex min-h-11 cursor-pointer items-center gap-3 text-[16px]"><input type="checkbox" checked={s.rev} onChange={(e) => put(i, { n: s.n, rev: e.target.checked })} className="h-5 w-5 accent-[#C9A46A]" />{t("own.rev")}</label>}
              </div>
            </li>
          ); })}
        </ol>
      )}
      {err && <p role="alert" className="mt-4 max-w-xl text-[16.5px] leading-relaxed text-[#F2B9A6]">{t(`photo.${err as "bad"}`)}</p>}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {slots && <button type="button" disabled={!ready} onClick={() => onDone(slots.map((s) => ({ n: s!.n, rev: s!.rev })))} className={ROOM_BTN}>{t("photo.ok")}</button>}
        <PhotoButtons onFiles={(f) => void read(f)} busy={busy && t("photo.wait")} cls={ROOM_GHOST} />
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-white/65">{t("photo.privacy")}</p>
    </section>
  );
}

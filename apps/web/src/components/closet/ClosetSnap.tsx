"use client";
// D34 (switch «closetSnap», 25/12/2026): photograph many clothes one after the other. The colours are read on the device; type and fabric from the photo only when
// the member asks for it. Everything can be corrected before the pieces go in the wardrobe.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { cn } from "@/lib/cn";
import { CLOSET_KINDS, CLOSET_TYPES, FABRIC_GROUPS, hueIndex, SEASONS, shrink, type ClosetKind } from "@/lib/closet";
import { fromReading, seasonsOf } from "@/lib/closet-snap";
import { askVision, toDataUrl, type VisionGarment } from "@/lib/vision";
import { NEW_PIECE, typeName, type Draft } from "./ClosetForm";

const MAX = 12;
type Shot = Draft & { key: number; file: File; /** The type is known (read or chosen). */ set: boolean; /** The member wrote the name herself. */ named: boolean; note?: "none" | "limit" | "fail" };

async function picture(f: File): Promise<string | null> {
  const bmp = await createImageBitmap(f, { imageOrientation: "from-image" }).catch(() => null);
  if (!bmp) return null;
  const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height; c.getContext("2d")?.drawImage(bmp, 0, 0);
  return toDataUrl(c);
}

export function ClosetSnap({ busy, msg, onSave, onCancel }: { busy: boolean; msg: string; onSave: (xs: Draft[]) => void; onCancel: () => void }) {
  const t = useTranslations("Closet"), hues = t.raw("hues") as string[];
  const [shots, setShots] = useState<Shot[]>([]), [at, setAt] = useState<{ n: number; all: number } | null>(null), [bad, setBad] = useState(""), next = useRef(1), gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);
  const label = (x: Pick<Shot, "kind" | "type" | "colors" | "set">) => { const w = x.set ? typeName(t, x) : t("photo"), h = x.colors[0] ? hues[hueIndex(x.colors[0])] : ""; return `${w.charAt(0).toUpperCase()}${w.slice(1)}${h ? `, ${h}` : ""}`; };
  const put = (key: number, v: Partial<Shot>) => setShots((a) => a.map((x) => { if (x.key !== key) return x; const y = { ...x, ...v }; return y.named ? y : { ...y, name: label(y) }; }));
  const add = async (files: File[]) => {
    setBad("");
    const room = MAX - shots.length; if (files.length > room) setBad(t("snap.max", { n: MAX }));
    for (const f of files.slice(0, Math.max(0, room))) {
      const r = await shrink(f);
      if (!r) { setBad(t("snap.bad")); continue; }
      const x: Shot = { ...NEW_PIECE, key: next.current++, file: f, set: false, named: false, thumb: r.thumb, colors: r.colors };
      setShots((a) => [...a, { ...x, name: label(x) }]);
    }
  };
  const read = async () => {
    const todo = shots.filter((x) => !x.set); setBad("");
    for (const [i, x] of todo.entries()) {
      if (gone.current) return;
      setAt({ n: i + 1, all: todo.length });
      const img = await picture(x.file), r = img ? await askVision<VisionGarment>("garment", img, "en", { use: "wardrobe", timeoutMs: 60_000 }) : ({ ok: false, error: "image" } as const);
      if (!r.ok) { const stop = r.error === "limit" || r.error === "off"; put(x.key, { note: r.error === "limit" ? "limit" : "fail" }); if (stop) break; continue; }
      const g = fromReading(r.data);
      if (!g) put(x.key, { note: "none" });
      else put(x.key, { kind: g.kind, type: g.type, fabric: g.fabric, seasons: g.seasons, colors: g.colors.length ? g.colors : x.colors, set: g.kind !== "other", note: g.kind === "other" ? "none" : undefined });
    }
    if (!gone.current) setAt(null);
  };
  const ready = shots.length > 0 && shots.every((x) => x.set), field = "h-12 w-full min-w-0 rounded-xl border border-current/20 bg-transparent px-3 text-[16px] outline-none focus:border-gold [&_option]:text-black [&_optgroup]:text-black";
  return (
    <div>
      <h2 className="font-display text-3xl leading-tight">{t("snap.title")}</h2>
      <p className="mt-2 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("snap.lead")}</p>
      {shots.length < MAX && <PhotoButtons multiple className="mt-5" onFiles={(f) => void add(f)} disabled={busy || !!at} />}
      {(bad || msg) && <p role="alert" className="mt-4 text-[16px] text-red-700 dark:text-red-300">{bad || msg}</p>}
      {shots.length > 0 && (
        <>
          {!ready && (
            <div className="mt-7 border-y border-current/15 py-5">
              <button type="button" disabled={!!at || busy} onClick={() => void read()} className="min-h-13 rounded-full bg-[#C9A46A] px-7 text-[17px] text-[#1A1210] disabled:opacity-60">{at ? t("snap.reading", at) : t("snap.read")}</button>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed opacity-75">{t("snap.readX")}</p>
            </div>
          )}
          <ul className="mt-7 grid gap-x-10 gap-y-8 lg:grid-cols-2">{shots.map((x) => (
            <li key={x.key} className="grid grid-cols-[104px_minmax(0,1fr)] gap-4 sm:grid-cols-[132px_minmax(0,1fr)]">
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.thumb!} alt="" className="aspect-[3/4] w-full rounded-2xl object-cover" />
                <div className="mt-2.5 flex gap-2">{x.colors.map((c) => <span key={c} title={hues[hueIndex(c)]} className="h-7 w-7 rounded-full border border-current/25" style={{ background: c }} />)}</div>
              </div>
              <div className="min-w-0 space-y-2.5">
                <div className="flex gap-2">
                  <input aria-label={t("name")} maxLength={80} value={x.name} onChange={(e) => put(x.key, { name: e.target.value, named: true })} className={field} />
                  <button type="button" aria-label={t("snap.drop", { name: x.name })} onClick={() => setShots((a) => a.filter((y) => y.key !== x.key))} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-current/20 hover:border-gold"><Icon name="close" className="h-5 w-5" /></button>
                </div>
                <select aria-label={t("kind")} value={x.set ? x.kind : ""} onChange={(e) => { const kind = e.target.value as ClosetKind; put(x.key, { kind, type: null, seasons: [...SEASONS], set: true, note: undefined }); }} className={cn(field, !x.set && "border-gold")}>
                  <option value="" disabled>{t("snap.need")}</option>{CLOSET_KINDS.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
                </select>
                {x.set && CLOSET_TYPES[x.kind].length > 0 && <select aria-label={t("snap.typeAny")} value={x.type ?? ""} onChange={(e) => put(x.key, { type: e.target.value || null, seasons: seasonsOf(e.target.value || null) })} className={field}><option value="">{t("snap.typeAny")}</option>{CLOSET_TYPES[x.kind].map((k) => <option key={k} value={k}>{t(`types.${k}` as "types.coat")}</option>)}</select>}
                {x.set && <select aria-label={t("fabric")} value={x.fabric ?? ""} onChange={(e) => put(x.key, { fabric: e.target.value || null })} className={field}><option value="">{t("fabric")}: {t("fabricNone").toLowerCase()}</option>{(Object.keys(FABRIC_GROUPS) as (keyof typeof FABRIC_GROUPS)[]).map((g) => <optgroup key={g} label={t(`fabricGroups.${g}`)}>{FABRIC_GROUPS[g].map((f) => <option key={f} value={f}>{t(`fabrics.${f}` as "fabrics.silk")}</option>)}</optgroup>)}</select>}
                {x.note && !x.set && <p role="status" className="text-[15px] leading-snug">{t(`snap.${x.note}`)}</p>}
              </div>
            </li>
          ))}</ul>
        </>
      )}
      <div className="mt-9 flex flex-wrap gap-3">
        {shots.length > 0 && <button type="button" disabled={!ready || busy || !!at} onClick={() => onSave(shots.map(({ key: _k, file: _f, set: _s, named: _n, note: _o, ...d }) => ({ ...d, name: d.name.trim().slice(0, 80) || label({ ...d, set: true }) })))} className="min-h-13 rounded-full bg-[#7A1E4E] px-8 text-[17px] text-white disabled:opacity-45">{t("snap.save", { n: shots.length })}</button>}
        <button type="button" onClick={onCancel} className="min-h-13 px-5 text-[17px] underline underline-offset-4">{t("cancel")}</button>
      </div>
      {shots.some((x) => !x.set) && <p role="status" className="mt-3 text-[16px]">{t("snap.missing", { n: shots.filter((x) => !x.set).length })}</p>}
      <p className="mt-4 text-[15px] opacity-70">{t("private")}</p>
    </div>
  );
}

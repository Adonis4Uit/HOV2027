"use client";
// My wardrobe › the form of one piece: type, colours (basic, own palette, every colour), fabric, season, occasions; everything can also be written by hand.
import { useMyColours } from "@/lib/my-colours";
import { useFeature } from "@/components/ui/SiteUi";
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useBought } from "@/components/lab/LabAccount";
import { allYear, CLOSET_KINDS, CLOSET_OCCASIONS, CLOSET_TYPES, FABRIC_GROUPS, hueIndex, SEASONS, shrink, SWATCHES, type ClosetItem, type ClosetKind } from "@/lib/closet";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Garment } from "@/components/venus/Garment";
import { ColourPicker } from "./ColourPicker";

export type Draft = Omit<ClosetItem, "id" | "worn" | "cared_at" | "created_at"> & { id?: string };
export const NEW_PIECE: Draft = { name: "", kind: "dress", type: null, colors: [], fabric: null, seasons: [...SEASONS], occasions: [], venus: [], thumb: null, slug: null };
const FABRICS = new Set<string>(Object.values(FABRIC_GROUPS).flat()), HEX = /^#[0-9a-f]{6}$/;
const known = (o: string) => (CLOSET_OCCASIONS as readonly string[]).includes(o);
export const typeName = (t: ReturnType<typeof useTranslations<"Closet">>, x: { kind: ClosetKind; type?: string | null }) => (!x.type ? t(`kinds.${x.kind}`) : CLOSET_TYPES[x.kind].includes(x.type) ? t(`types.${x.type}` as "types.coat") : x.type);

/** The photo of a piece; without one, our drawing of that garment in its first colour, with all its colours as dots. */
export function Pic({ x, className }: { x: Pick<ClosetItem, "thumb" | "name" | "colors"> & Partial<Pick<ClosetItem, "kind" | "type">>; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden rounded-2xl bg-current/[0.06]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {x.thumb ? <img src={x.thumb} alt={x.name} className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden className="absolute inset-0 grid place-items-center bg-[#F4ECDF]"><Garment p={{ id: x.name, kind: x.kind ?? "other", type: x.type ?? null, fabric: null, ink: { hex: x.colors[0] ?? "#B9B6B1" } }} className="aspect-square w-3/5 max-w-full" />{x.colors.length > 1 && <span className="absolute inset-x-0 bottom-[6%] flex justify-center gap-1.5">{x.colors.slice(0, 5).map((c) => <span key={c} className="h-3 w-3 rounded-full ring-1 ring-black/15" style={{ background: c }} />)}</span>}</span>}
    </span>
  );
}

export function ClosetForm({ start, user, used, busy, msg, setMsg, onSave, onCancel, onDelete }: { start: Draft; user: User; /** Colours of the other pieces that are not among the basic ones: they join the palette by themselves. */ used: string[]; busy: boolean; msg: string; setMsg: (m: string) => void; onSave: (d: Draft) => void; onCancel: () => void; onDelete?: () => void }) {
  const t = useTranslations("Closet"), to = useTranslations("Shop.occasions"), bought = useBought(), hues = t.raw("hues") as string[];
  const [d, setD] = useState<Draft>(() => ({ ...start, seasons: allYear(start.seasons) ? [...SEASONS] : start.seasons })), put = (x: Partial<Draft>) => setD((o) => ({ ...o, ...x }));
  const [ownType, setOwnType] = useState(!!start.type && !CLOSET_TYPES[start.kind].includes(start.type)), [ownOcc, setOwnOcc] = useState(start.occasions.some((o) => !known(o))), [occText, setOccText] = useState(start.occasions.filter((o) => !known(o)).join(", "));
  const [pal, setPal] = useState<string[]>([]), [pick, setPick] = useState(false), [tidy, setTidy] = useState(false), [three, setThree] = useState(false);
  const td = useTranslations("ColourDrawer"), drawerOn = useFeature("colourDrawer"), kept = useMyColours().items, drawer = drawerOn ? (kept ?? []).map((x) => x.data).filter((c) => !SWATCHES.includes(c.hex) && !pal.includes(c.hex)).slice(0, 24) : [];
  useEffect(() => { void supabaseBrowser().from("profiles").select("palette" as "id").eq("id", user.id).maybeSingle().then(({ data }) => setPal([...new Set([...((data as { palette?: string[] } | null)?.palette ?? []), ...used])].filter((c) => HEX.test(c) && !SWATCHES.includes(c)).slice(0, 24))); }, [user.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const keepPal = async (next: string[]) => { const old = pal; setPal(next); const { error } = await supabaseBrowser().from("profiles").update({ palette: next } as never).eq("id", user.id); if (error) { setPal(old); setMsg(t("err")); } };
  const hue = (c: string) => hues[hueIndex(c)] ?? c;
  const colour = (c: string) => { if (d.colors.includes(c)) { setThree(false); return put({ colors: d.colors.filter((x) => x !== c) }); } if (d.colors.length >= 3) return setThree(true); put({ colors: [...d.colors, c] }); };
  const file = async (f?: File) => { if (!f) return; const r = await shrink(f); if (!r) return setMsg(t("err")); put({ thumb: r.thumb, colors: r.colors }); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); if (!d.name.trim()) return;
    const own = ownOcc ? occText.split(/[,;\n]/).map((x) => x.trim().slice(0, 40)).filter(Boolean).slice(0, 6) : [];
    onSave({ ...d, name: d.name.trim().slice(0, 80), type: d.type?.trim().slice(0, 40) || null, fabric: d.fabric?.trim().slice(0, 40) || null, seasons: d.seasons.length ? d.seasons : [...SEASONS], occasions: [...new Set([...d.occasions.filter(known), ...own])] });
  };
  const chip = (on: boolean, small = false) => cn("inline-flex min-h-11 items-center rounded-full border text-[15px] transition-colors", small ? "px-3.5" : "px-4", on ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/20 hover:border-gold");
  const box = "mt-1.5 h-12 w-full rounded-xl border border-current/20 bg-transparent px-4 text-[16px] outline-none focus:border-gold", hint = "mt-1.5 text-[14px] leading-snug opacity-70";
  const dot = (c: string, act: () => void, label: string, kill = false) => <button key={c} type="button" aria-label={label} title={hue(c)} aria-pressed={kill ? undefined : d.colors.includes(c)} onClick={act} className={cn("relative h-11 w-11 rounded-full border border-current/20", !kill && d.colors.includes(c) && "ring-2 ring-gold ring-offset-2 ring-offset-transparent")} style={{ background: c }}>{kill && <span aria-hidden className="absolute -top-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-[#17151A] text-[11px] text-white">✕</span>}</button>;
  const year = d.seasons.length === 4, fabric = !d.fabric ? "" : FABRICS.has(d.fabric) ? d.fabric : "other";

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-7">
      <h2 className="font-display text-3xl leading-tight">{d.id ? t("edit") : t("add")}</h2>
      {!d.id && !!bought?.length && !d.thumb && <div><p className="text-[15px] opacity-70">{t("bought")}</p><div className="hov-noscrollbar mt-2 flex gap-3 overflow-x-auto pb-2">{bought.map((b) => <button key={b.id} type="button" onClick={() => put({ name: b.title.slice(0, 80), thumb: b.image && /^(\/media\/|https:\/\/)/.test(b.image) ? b.image : null, venus: (b.venus ?? []).slice(0, 12) })} className="w-28 shrink-0 text-left text-[13px] leading-snug"><Pic x={{ thumb: b.image, name: b.title, colors: [] }} className="mb-1.5 aspect-[3/4]" />{b.title}</button>)}</div></div>}
      <div className="flex items-center gap-4">
        <Pic x={{ ...d, name: d.name || t("photo") }} className="h-36 w-28 shrink-0" />
        <div className="min-w-0"><PhotoButtons onFiles={(f) => void file(f[0])} /><p className={hint}>{t("photoHint")}</p></div>
      </div>
      <label className="block text-[15px]">{t("name")}<input required maxLength={80} value={d.name} onChange={(e) => put({ name: e.target.value })} placeholder={t("namePh")} className={box} /></label>

      <fieldset>
        <legend className="text-[15px]">{t("kind")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">{CLOSET_KINDS.map((k) => <button key={k} type="button" aria-pressed={d.kind === k} onClick={() => { if (k === d.kind) return; put({ kind: k, type: null }); setOwnType(k === "other"); }} className={chip(d.kind === k)}>{t(`kinds.${k}`)}</button>)}</div>
        {CLOSET_TYPES[d.kind].length > 0 && <div role="group" aria-label={t("typeLabel")} className="mt-4"><p className="text-[14px] opacity-70">{t("typeLabel")}</p><div className="mt-2 flex flex-wrap gap-2">{CLOSET_TYPES[d.kind].map((k) => <button key={k} type="button" aria-pressed={d.type === k} onClick={() => { put({ type: d.type === k ? null : k }); setOwnType(false); }} className={chip(d.type === k, true)}>{t(`types.${k}` as "types.coat")}</button>)}<button type="button" aria-expanded={ownType} onClick={() => { setOwnType(!ownType); put({ type: null }); }} className={chip(ownType, true)}>{t("write")}…</button></div></div>}
        {(ownType || d.kind === "other") && <label className="mt-3 block text-[14px]">{t("ownType")}<input autoFocus={ownType && !d.type} maxLength={40} value={d.type ?? ""} onChange={(e) => put({ type: e.target.value || null })} placeholder={t("ownTypePh")} className={box} /></label>}
      </fieldset>

      <fieldset>
        <legend className="text-[15px]">{t("chosen")}</legend>
        <div className="mt-2 flex min-h-12 flex-wrap items-center gap-2">
          {d.colors.length ? d.colors.map((c) => <button key={c} type="button" aria-label={t("remove", { name: hue(c) })} onClick={() => colour(c)} className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-gold py-1 pr-3.5 pl-1.5 text-[15px]"><span aria-hidden className="h-8 w-8 rounded-full border border-current/20" style={{ background: c }} />{hue(c)} <span aria-hidden className="opacity-60">✕</span></button>) : <p className="text-[15px] opacity-70">{t("chosenNone")}</p>}
        </div>
        {three && d.colors.length >= 3 && <p role="status" className="mt-2 text-[14px] text-[#7A1E4E] dark:text-[#E8A9C4]">{t("threeAlready")}</p>}
        <p className="mt-5 text-[14px] opacity-70">{t("ready")}</p>
        <div className="mt-2 flex flex-wrap gap-2">{SWATCHES.map((c) => dot(c, () => colour(c), hue(c)))}</div>
        {drawer.length > 0 && <><p className="mt-5 text-[14px] opacity-70">{td("title")}</p><div className="mt-2 flex flex-wrap gap-2.5">{drawer.map((c) => dot(c.hex, () => colour(c.hex), c.name))}</div></>}
        <div className="mt-5 flex items-end justify-between gap-3"><p className="text-[14px] opacity-70">{t("myPalette")}</p>{pal.length > 0 && <button type="button" aria-pressed={tidy} onClick={() => setTidy(!tidy)} className="-my-2 min-h-11 text-[14px] underline underline-offset-4">{tidy ? t("tidyDone") : t("tidy")}</button>}</div>
        {pal.length ? <div className="mt-2 flex flex-wrap gap-2.5">{pal.map((c) => (tidy ? dot(c, () => void keepPal(pal.filter((x) => x !== c)), t("remove", { name: hue(c) }), true) : dot(c, () => colour(c), hue(c))))}</div> : null}
        <p className={hint}>{pal.length ? (tidy ? t("tidyHint") : t("myPaletteHint")) : t("paletteEmpty")}</p>
        <button type="button" aria-expanded={pick} onClick={() => setPick(!pick)} className="mt-3 inline-flex min-h-12 items-center gap-3 rounded-full border border-gold py-1 pr-5 pl-2 text-[15px]"><span aria-hidden className="h-8 w-8 rounded-full" style={{ background: "conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)" }} />{pick ? t("pickClose") : t("pickOpen")}</button>
        {pick && <ColourPicker start={d.colors.at(-1) ?? "#7a1e4e"} photo={d.thumb} name={hue} labels={t.raw("pick") as never} full={d.colors.length >= 3} isKept={(c) => pal.includes(c) || SWATCHES.includes(c)} onUse={(c) => { if (!d.colors.includes(c)) colour(c); }} onKeep={(c) => void keepPal([c, ...pal].slice(0, 24))} />}
      </fieldset>

      <div>
        <label className="block text-[15px]">{t("fabric")}<select value={fabric} onChange={(e) => put({ fabric: e.target.value || null })} className="mt-1.5 h-12 w-full rounded-xl border border-current/20 bg-transparent px-3 text-[16px] outline-none focus:border-gold [&_option]:text-black [&>optgroup]:text-black"><option value="">{t("fabricNone")}</option>{Object.entries(FABRIC_GROUPS).map(([g, l]) => <optgroup key={g} label={t(`fabricGroups.${g}` as "fabricGroups.light")}>{l.map((f) => <option key={f} value={f}>{t(`fabrics.${f}` as "fabrics.cotton")}</option>)}</optgroup>)}<option value="other">{t("fabrics.other")}</option></select></label>
        {fabric === "other" && <label className="mt-3 block text-[14px]">{t("ownFabric")}<input maxLength={40} value={d.fabric === "other" ? "" : (d.fabric ?? "")} onChange={(e) => put({ fabric: e.target.value || "other" })} placeholder={t("ownFabricPh")} className={box} /></label>}
      </div>

      <fieldset>
        <legend className="text-[15px]">{t("seasons")}</legend>
        <div className="mt-2 flex flex-wrap gap-2"><button type="button" aria-pressed={year} onClick={() => put({ seasons: [...SEASONS] })} className={chip(year)}>{t("year")}</button>{SEASONS.map((s) => { const on = !year && d.seasons.includes(s); return <button key={s} type="button" aria-pressed={on} onClick={() => put({ seasons: year ? [s] : on ? (d.seasons.length > 1 ? d.seasons.filter((x) => x !== s) : [...SEASONS]) : [...d.seasons, s] })} className={chip(on)}>{t(`season.${s}`)}</button>; })}</div>
        <p className={hint}>{t("many")}</p>
      </fieldset>

      <fieldset>
        <legend className="text-[15px]">{t("occasions")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">{CLOSET_OCCASIONS.map((o) => { const on = d.occasions.includes(o); return <button key={o} type="button" aria-pressed={on} onClick={() => put({ occasions: on ? d.occasions.filter((x) => x !== o) : [...d.occasions, o] })} className={chip(on)}>{to.has(o as "home") ? to(o as "home") : t(`occ.${o}` as "occ.date")}</button>; })}<button type="button" aria-expanded={ownOcc} onClick={() => setOwnOcc(!ownOcc)} className={chip(ownOcc)}>{t("write")}…</button></div>
        <p className={hint}>{t("many")}</p>
        {ownOcc && <label className="mt-3 block text-[14px]">{t("ownOcc")}<input maxLength={200} value={occText} onChange={(e) => setOccText(e.target.value)} placeholder={t("ownOccPh")} className={box} /></label>}
      </fieldset>

      {msg && <p role="alert" className="text-[15px] text-red-700 dark:text-red-300">{msg}</p>}
      <div className="flex flex-wrap gap-3"><button type="submit" disabled={busy} className="min-h-12 rounded-full bg-[#7A1E4E] px-8 text-[15px] text-white disabled:opacity-50">{t("save")}</button><button type="button" onClick={onCancel} className="min-h-12 px-4 text-[15px] underline underline-offset-4">{t("cancel")}</button>{onDelete && <button type="button" onClick={onDelete} className="ml-auto min-h-12 px-2 text-[15px] text-red-700 dark:text-red-300">{t("del")}</button>}</div>
      <p className="text-[14px] opacity-65">{t("private")}</p>
    </form>
  );
}

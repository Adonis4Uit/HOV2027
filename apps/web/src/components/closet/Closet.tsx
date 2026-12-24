"use client";
// Account › My wardrobe (ideas 37 and 41, also in the HOV APP): the member's clothes, the outfit of the day, when each was worn, its care.
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBought } from "@/components/lab/LabAccount";
import { appSignIn } from "@/components/hovapp/Gate";
import { Link } from "@/i18n/navigation";
import { OCCASIONS } from "@/lib/catalog";
import { careDue, careKey, CLOSET_FABRICS, CLOSET_KINDS, daysSince, dayOf, feelNow, lastWorn, outfits, SEASONS, shrink, SWATCHES, wearsSince, type ClosetItem, type ClosetKind, type Feel } from "@/lib/closet";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { COLOURS } from "@/lib/venus-traits";

type Draft = Omit<ClosetItem, "id" | "worn" | "cared_at" | "created_at"> & { id?: string };
const NEW: Draft = { name: "", kind: "dress", colors: [], fabric: null, seasons: [], occasions: [], venus: [], thumb: null, slug: null };
const tb = () => supabaseBrowser().from("closet_items" as never);
const toggle = (a: string[], x: string, max = 99) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x].slice(-max));

function Pic({ x, className }: { x: Pick<ClosetItem, "thumb" | "name" | "colors">; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden rounded-2xl bg-current/[0.06]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {x.thumb ? <img src={x.thumb} alt={x.name} className="absolute inset-0 h-full w-full object-cover" /> : <span aria-hidden className="absolute inset-0 flex">{(x.colors.length ? x.colors : ["#b9b6b1"]).map((c) => <span key={c} className="h-full flex-1" style={{ background: c }} />)}</span>}
    </span>
  );
}

export function Closet({ sky, signsIn, tab: tab0 = "today", app }: { app?: boolean; /** Today's sign of Venus. */ sky: Sign; signsIn: Record<string, string>; tab?: string }) {
  const t = useTranslations("Closet"), tl = useTranslations("Lab.requests"), to = useTranslations("Shop.occasions"), loc = useLocale(), { user, profile } = useAuth(), bought = useBought();
  const [items, setItems] = useState<ClosetItem[] | null>(null), [tab, setTab] = useState(["today", "all", "care"].includes(tab0) ? tab0 : "today"), [draft, setDraft] = useState<Draft | null>(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [feel, setFeel] = useState<Feel>("mild"), [occ, setOcc] = useState(""), [n, setN] = useState(0), [done, setDone] = useState<string[] | null>(null), [filter, setFilter] = useState<ClosetKind | "">("");
  const mine = (profile?.venus_sign ?? null) as Sign | null, today = dayOf();
  useEffect(() => setFeel(feelNow()), []);
  const load = useCallback(async () => { if (!user) return; const { data, error } = await tb().select("*").order("created_at", { ascending: false }); if (error) setMsg(t("err")); setItems((data as unknown as ClosetItem[] | null) ?? []); }, [user, t]);
  useEffect(() => { void load(); }, [load]);
  const patch = async (id: string, v: Partial<ClosetItem>) => { setItems((a) => a && a.map((x) => (x.id === id ? { ...x, ...v } : x))); const { error } = await tb().update(v as never).eq("id", id); if (error) { setMsg(t("err")); void load(); } };
  const list = useMemo(() => (items ? outfits(items, { feel, occasion: occ, mine: mine ? COLOURS[mine] : [], sky: COLOURS[sky], day: today }) : []), [items, feel, occ, mine, sky, today]);
  useEffect(() => { setN(0); }, [feel, occ]);
  if (!user) return <p className="text-center text-[16px]"><Link href={app ? appSignIn("/hovapp/closet", "login") : "/login?next=/account/closet"} className="inline-flex min-h-12 items-center rounded-full bg-[#7A1E4E] px-8 text-white">{tl("join")}</Link></p>;
  if (!items) return <div className="h-64 animate-pulse rounded-3xl bg-current/[0.05]" aria-busy />;

  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(loc, { day: "numeric", month: "long" });
  const chip = (on: boolean) => cn("inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] transition-colors", on ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/20 hover:border-gold");
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!draft?.name.trim()) return; setBusy(true); setMsg("");
    const { id, ...v } = { ...draft, name: draft.name.trim().slice(0, 80) };
    const { error } = id ? await tb().update(v as never).eq("id", id) : await tb().insert(v as never);
    setBusy(false); if (error) return setMsg(error.message.includes("closet_full") ? t("full") : t("err")); setDraft(null); void load();
  };
  const wear = async (xs: ClosetItem[]) => { setDone(xs.map((x) => x.id)); await Promise.all(xs.filter((x) => !x.worn.includes(today)).map((x) => patch(x.id, { worn: [...x.worn, today].slice(-500) }))); };
  const unwear = async () => { const ids = done ?? []; setDone(null); await Promise.all(items.filter((x) => ids.includes(x.id)).map((x) => patch(x.id, { worn: x.worn.filter((d) => d !== today) }))); };
  const file = async (f?: File) => { if (!f || !draft) return; const r = await shrink(f); if (!r) return setMsg(t("err")); setDraft((d) => d && { ...d, thumb: r.thumb, colors: r.colors }); };

  if (draft) return (
    <form onSubmit={save} className="max-w-2xl space-y-6">
      <h2 className="font-display text-3xl leading-tight">{draft.id ? t("edit") : t("add")}</h2>
      {!draft.id && !!bought?.length && !draft.thumb && <div><p className="text-[15px] opacity-70">{t("bought")}</p><div className="hov-noscrollbar mt-2 flex gap-3 overflow-x-auto pb-2">{bought.map((b) => <button key={b.id} type="button" onClick={() => setDraft({ ...draft, name: b.title.slice(0, 80), thumb: b.image && /^(\/media\/|https:\/\/)/.test(b.image) ? b.image : null, venus: (b.venus ?? []).slice(0, 12) })} className="w-28 shrink-0 text-left text-[13px] leading-snug"><Pic x={{ thumb: b.image, name: b.title, colors: [] }} className="mb-1.5 aspect-[3/4]" />{b.title}</button>)}</div></div>}
      <div className="flex items-center gap-4">
        <Pic x={{ ...draft, name: draft.name || t("photo") }} className="h-36 w-28 shrink-0" />
        <div className="min-w-0"><label className="inline-flex min-h-12 cursor-pointer items-center rounded-full border border-gold px-5 text-[15px] focus-within:outline-2 focus-within:outline-gold">{t("take")}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { void file(e.target.files?.[0]); e.target.value = ""; }} /></label><p className="mt-2 text-[13px] leading-snug opacity-65">{t("photoHint")}</p></div>
      </div>
      <label className="block text-[15px]">{t("name")}<input required maxLength={80} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={t("namePh")} className="mt-1.5 h-12 w-full rounded-xl border border-current/20 bg-transparent px-4 text-[16px] outline-none focus:border-gold" /></label>
      <fieldset><legend className="text-[15px]">{t("kind")}</legend><div className="mt-2 flex flex-wrap gap-2">{CLOSET_KINDS.map((k) => <button key={k} type="button" aria-pressed={draft.kind === k} onClick={() => setDraft({ ...draft, kind: k })} className={chip(draft.kind === k)}>{t(`kinds.${k}`)}</button>)}</div></fieldset>
      <fieldset><legend className="text-[15px]">{t("colors")}</legend><div className="mt-2 flex flex-wrap gap-2">{SWATCHES.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={draft.colors.includes(c)} onClick={() => setDraft({ ...draft, colors: toggle(draft.colors, c, 3) })} className={cn("h-11 w-11 rounded-full border border-current/20", draft.colors.includes(c) && "ring-2 ring-gold ring-offset-2 ring-offset-transparent")} style={{ background: c }} />)}</div></fieldset>
      <label className="block text-[15px]">{t("fabric")}<select value={draft.fabric ?? ""} onChange={(e) => setDraft({ ...draft, fabric: e.target.value || null })} className="mt-1.5 h-12 w-full rounded-xl border border-current/20 bg-transparent px-3 text-[16px] outline-none focus:border-gold [&>option]:text-black"><option value="">—</option>{CLOSET_FABRICS.map((f) => <option key={f} value={f}>{t(`fabrics.${f}`)}</option>)}</select></label>
      <fieldset><legend className="text-[15px]">{t("seasons")}</legend><div className="mt-2 flex flex-wrap gap-2">{SEASONS.map((s) => <button key={s} type="button" aria-pressed={draft.seasons.includes(s)} onClick={() => setDraft({ ...draft, seasons: toggle(draft.seasons, s) })} className={chip(draft.seasons.includes(s))}>{t(`season.${s}`)}</button>)}</div><p className="mt-1.5 text-[13px] opacity-65">{t("allYear")}</p></fieldset>
      <fieldset><legend className="text-[15px]">{t("occasions")}</legend><div className="mt-2 flex flex-wrap gap-2">{OCCASIONS.map((o) => <button key={o} type="button" aria-pressed={draft.occasions.includes(o)} onClick={() => setDraft({ ...draft, occasions: toggle(draft.occasions, o) })} className={chip(draft.occasions.includes(o))}>{to(o)}</button>)}</div></fieldset>
      {msg && <p role="alert" className="text-[15px] text-red-600 dark:text-red-300">{msg}</p>}
      <div className="flex flex-wrap gap-3"><button type="submit" disabled={busy} className="min-h-12 rounded-full bg-[#7A1E4E] px-8 text-[15px] text-white disabled:opacity-50">{t("save")}</button><button type="button" onClick={() => { setDraft(null); setMsg(""); }} className="min-h-12 px-4 text-[15px] underline underline-offset-4">{t("cancel")}</button>{draft.id && <button type="button" onClick={async () => { if (!confirm(t("sure"))) return; await tb().delete().eq("id", draft.id!); setDraft(null); void load(); }} className="ml-auto min-h-12 px-2 text-[15px] text-red-700 dark:text-red-300">{t("del")}</button>}</div>
      <p className="text-[13px] opacity-65">{t("private")}</p>
    </form>
  );

  const has = (k: ClosetKind) => items.some((x) => x.kind === k), look = list.length ? list[n % list.length]! : null, due = items.filter(careDue), month = items.filter((x) => { const l = lastWorn(x); return l && daysSince(l) <= 30; }).length;
  const missing = [...(!has("dress") && !(has("top") && has("bottom")) ? [t("needBody")] : []), ...(!has("shoes") ? [t("kinds.shoes").toLowerCase()] : [])];
  const Card = (x: ClosetItem, care = false) => { const l = lastWorn(x); return (
    <li key={x.id} className="flex min-w-0 flex-col">
      <button type="button" onClick={() => setDraft({ ...x })} className="group block text-left" aria-label={`${t("edit")}: ${x.name}`}><Pic x={x} className={cn(care ? "aspect-[4/3]" : "aspect-[3/4]", "transition-transform duration-500 group-hover:-translate-y-1")} /><span className="mt-3 block truncate font-display text-xl leading-tight">{x.name}</span></button>
      {care ? <><p className="mt-1 text-[14px] opacity-70">{t("since", { n: wearsSince(x) })}</p><p className="mt-1 text-[15px] leading-relaxed">{t(`care.${careKey(x)}` as "care.other")}</p><button type="button" onClick={() => void patch(x.id, { cared_at: today })} className="mt-2 min-h-11 self-start rounded-full border border-gold px-5 text-[15px]">{t("cared")}</button></> : <>
        <p className="mt-1 text-[14px] leading-snug opacity-70">{l ? t("last", { date: fmt(l) }) : t("neverWorn")}{x.worn.length > 1 && <> · {t("times", { n: x.worn.length })}</>}{l && daysSince(l) > 90 && <> · {t("sleeping")}</>}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2"><button type="button" aria-pressed={x.worn.includes(today)} onClick={() => void patch(x.id, { worn: x.worn.includes(today) ? x.worn.filter((d) => d !== today) : [...x.worn, today] })} className={cn("min-h-11 rounded-full border px-4 text-[14px]", x.worn.includes(today) ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/20 hover:border-gold")}>{t("today")}</button><label className="relative inline-flex min-h-11 items-center px-1 text-[14px] underline underline-offset-4">{t("onDay")}<input type="date" max={today} aria-label={`${t("onDay")}: ${x.name}`} value="" onChange={(e) => { const d = e.target.value; if (d && d <= today && !x.worn.includes(d)) void patch(x.id, { worn: [...x.worn, d].sort() }); }} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* old browsers open it themselves */ } }} className="absolute inset-0 cursor-pointer opacity-0" /></label></div></>}
    </li>); };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">{(["today", "all", "care"] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={chip(tab === k)}>{t(`tabs.${k}`)}{k === "care" && due.length > 0 && <span className="ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[12px] text-black">{due.length}</span>}</button>)}<button type="button" onClick={() => setDraft(NEW)} className="min-h-11 rounded-full border border-gold px-5 text-[15px] sm:ml-auto">+ {t("add")}</button></div>
      {msg && <p role="alert" className="mt-4 text-[15px] text-red-600 dark:text-red-300">{msg}</p>}
      {!items.length ? <p className="mt-10 max-w-lg font-display text-2xl leading-snug">{t("empty")}</p> : tab === "today" ? (
        <div className="mt-8">
          <div className="flex flex-wrap items-center gap-2 text-[15px]"><span className="opacity-70">{t("for")}</span>{(["cold", "mild", "warm"] as const).map((f) => <button key={f} type="button" aria-pressed={feel === f} onClick={() => setFeel(f)} className={chip(feel === f)}>{t(`feel.${f}`)}</button>)}<select aria-label={t("occasions")} value={occ} onChange={(e) => setOcc(e.target.value)} className="h-11 rounded-full border border-current/20 bg-transparent px-4 text-[15px] [&>option]:text-black"><option value="">{t("any")}</option>{OCCASIONS.map((o) => <option key={o} value={o}>{to(o)}</option>)}</select></div>
          {!look ? <p className="mt-8 text-[17px]">{t("few", { what: missing.join(", ") || t("needBody") })}</p> : (
            <div key={look.items.map((x) => x.id).join()} className="hov-two-in mt-8 grid gap-8 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-12">
              <ul className="grid grid-cols-6 gap-2.5">{look.items.map((x, i) => <li key={x.id} className={cn("min-w-0", i === 0 ? "col-span-4 row-span-2" : "col-span-2")}><Pic x={x} className={i === 0 ? "h-full min-h-72" : "aspect-square"} />{i > 0 && <p className="mt-1 truncate text-[13px] opacity-75">{x.name}</p>}</li>)}</ul>
              <div className="min-w-0 self-center">
                <p className="font-display text-[clamp(1.7rem,3vw,2.5rem)] leading-tight">{look.items.map((x) => x.name).join(", ")}</p>
                <ul className="mt-5 space-y-2 text-[16px] leading-relaxed opacity-85">{look.why.map((w) => <li key={w.k}>{t(`why.${w.k}`, { sign: signsIn[w.k === "sky" ? sky : (mine ?? sky)] ?? "", name: w.name ?? "", n: w.n ?? 0 })}</li>)}</ul>
                {missing.length > 0 && <p className="mt-4 text-[14px] opacity-65">{t("few", { what: missing.join(", ") })}</p>}
                <div className="mt-6 flex flex-wrap items-center gap-3">{done ? <p role="status" className="text-[16px]">{t("worn")} <button type="button" onClick={() => void unwear()} className="min-h-11 px-2 underline underline-offset-4">{t("undo")}</button></p> : <><button type="button" onClick={() => void wear(look.items)} className="min-h-12 rounded-full bg-[#7A1E4E] px-7 text-[15px] text-white">{t("wear")}</button>{list.length > 1 && <button type="button" onClick={() => setN(n + 1)} className="min-h-12 rounded-full border border-current/25 px-6 text-[15px] hover:border-gold">{t("shuffle")}</button>}</>}</div>
              </div>
            </div>
          )}
        </div>
      ) : tab === "all" ? (
        <div className="mt-8">
          <p className="text-[15px] opacity-70">{t("stats", { n: items.length, worn: month })}</p>
          <div className="mt-3 flex flex-wrap gap-2">{CLOSET_KINDS.filter(has).map((k) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(filter === k ? "" : k)} className={chip(filter === k)}>{t(`kinds.${k}`)}</button>)}</div>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 xl:grid-cols-4">{items.filter((x) => !filter || x.kind === filter).map((x) => Card(x))}</ul>
        </div>
      ) : (
        <div className="mt-8">
          <p className="max-w-2xl text-[15px] leading-relaxed opacity-75">{t("careLead")}</p>
          <h2 className="mt-7 font-display text-3xl leading-tight">{due.length ? t("due") : t("fine")}</h2>
          {!due.length ? <p className="mt-2 text-[16px]">{t("nothing")}</p> : <ul className="mt-5 grid gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">{due.map((x) => Card(x, true))}</ul>}
          {items.some((x) => !careDue(x) && wearsSince(x) > 0) && <ul className="mt-9 divide-y divide-current/10 border-y border-current/10">{items.filter((x) => !careDue(x) && wearsSince(x) > 0).map((x) => <li key={x.id} className="flex flex-wrap items-center gap-x-4 py-3 text-[15px]"><span className="min-w-0 flex-1">{x.name}</span><span className="opacity-65">{t("since", { n: wearsSince(x) })}</span></li>)}</ul>}
        </div>
      )}
    </div>
  );
}

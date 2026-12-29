"use client";
// Account › My wardrobe (ideas 37 and 41, also in the HOV APP): the member's clothes, the outfit of the day, when each was worn, its care.
import { useLocale, useTranslations } from "next-intl";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { appSignIn } from "@/components/hovapp/Gate";
import { Link } from "@/i18n/navigation";
import { EmptyScene } from "@/components/ui/EmptyScene";
import { useFeature } from "@/components/ui/SiteUi";
import { CareSheet } from "@/components/care/CareSheet";
import { fabricOf } from "@/lib/fabrics";
import { careDue, careKey, CLOSET_KINDS, CLOSET_OCCASIONS, daysSince, dayOf, feelNow, lastWorn, hueIndex, outfits, wearsSince, type ClosetItem, type ClosetKind, type Feel } from "@/lib/closet";
import { colourRank } from "@/lib/closet-snap";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { COLOURS } from "@/lib/venus-traits";
import { ClosetSnap } from "./ClosetSnap";
import { ClosetForm, NEW_PIECE, Pic, typeName, type Draft } from "./ClosetForm";

const SORTS = ["new", "type", "colour", "rest"] as const;
type Sort = (typeof SORTS)[number];
const tb = () => supabaseBrowser().from("closet_items" as never);

export function Closet({ sky, signsIn, tab: tab0 = "today", app }: { app?: boolean; /** Today's sign of Venus. */ sky: Sign; signsIn: Record<string, string>; tab?: string }) {
  const t = useTranslations("Closet"), tl = useTranslations("Lab.requests"), to = useTranslations("Shop.occasions"), loc = useLocale(), { user, profile } = useAuth();
  const [items, setItems] = useState<ClosetItem[] | null>(null), [tab, setTab] = useState(["today", "all", "care"].includes(tab0) ? tab0 : "today"), [draft, setDraft] = useState<Draft | null>(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [feel, setFeel] = useState<Feel>("mild"), [occ, setOcc] = useState(""), [n, setN] = useState(0), [done, setDone] = useState<string[] | null>(null), [filter, setFilter] = useState<ClosetKind | "">("");
  const snapOn = useFeature("closetSnap"), [snap, setSnap] = useState(false), [note, setNote] = useState(""), [sort, setSort] = useState<Sort>("new");
  useEffect(() => { try { const v = localStorage.getItem("hov.closet.sort"); if (SORTS.includes(v as Sort)) setSort(v as Sort); } catch { /* storage blocked */ } if (snapOn && new URLSearchParams(location.search).has("snap")) setSnap(true); }, [snapOn]);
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
  const occName = (o: string) => (to.has(o as "home") ? to(o as "home") : t.has(`occ.${o}` as "occ.date") ? t(`occ.${o}` as "occ.date") : o);
  const chip = (on: boolean) => cn("inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] transition-colors", on ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/20 hover:border-gold");
  const save = async ({ id, ...v }: Draft) => {
    setBusy(true); setMsg("");
    const { error } = id ? await tb().update(v as never).eq("id", id) : await tb().insert(v as never);
    setBusy(false); if (error) return setMsg(error.message.includes("closet_full") ? t("full") : t("err")); setDraft(null); void load();
  };
  const saveMany = async (xs: Draft[]) => {
    setBusy(true); setMsg("");
    const { error } = await tb().insert(xs.map(({ id: _id, ...v }) => v) as never);
    setBusy(false); if (error) return setMsg(error.message.includes("closet_full") ? t("full") : t("err"));
    setSnap(false); setTab("all"); setNote(t("snap.saved", { n: xs.length })); void load();
  };
  /** The wardrobe in the order chosen, in groups with a name (by type, by colour) or in one. */
  const groups = (): { name: string; items: ClosetItem[] }[] => {
    const xs = items.filter((x) => !filter || x.kind === filter), hues = t.raw("hues") as string[], byColour = (a: ClosetItem, b: ClosetItem) => colourRank(a.colors[0]) - colourRank(b.colors[0]);
    if (sort === "type") return CLOSET_KINDS.map((k) => ({ name: t(`kinds.${k}`), items: xs.filter((x) => x.kind === k).sort((a, b) => (a.type ?? "~").localeCompare(b.type ?? "~") || byColour(a, b)) })).filter((g) => g.items.length);
    if (sort === "colour") { const out: { name: string; items: ClosetItem[] }[] = []; for (const x of [...xs].sort(byColour)) { const name = x.colors[0] ? hues[hueIndex(x.colors[0])]! : t("sort.noColour"), g = out.find((y) => y.name === name); if (g) g.items.push(x); else out.push({ name, items: [x] }); } return out; }
    if (sort === "rest") return [{ name: "", items: [...xs].sort((a, b) => (lastWorn(a) ?? "").localeCompare(lastWorn(b) ?? "")) }];
    return [{ name: "", items: xs }];
  };
  const wear = async (xs: ClosetItem[]) => { setDone(xs.map((x) => x.id)); await Promise.all(xs.filter((x) => !x.worn.includes(today)).map((x) => patch(x.id, { worn: [...x.worn, today].slice(-500) }))); };
  const unwear = async () => { const ids = done ?? []; setDone(null); await Promise.all(items.filter((x) => ids.includes(x.id)).map((x) => patch(x.id, { worn: x.worn.filter((d) => d !== today) }))); };

  if (draft) return <ClosetForm key={draft.id ?? "new"} start={draft} user={user} used={[...new Set(items.flatMap((x) => x.colors))]} busy={busy} msg={msg} setMsg={setMsg} onSave={(d) => void save(d)} onCancel={() => { setDraft(null); setMsg(""); }} onDelete={draft.id ? async () => { if (!confirm(t("sure"))) return; await tb().delete().eq("id", draft.id!); setDraft(null); void load(); } : undefined} />;

  if (snap) return <ClosetSnap busy={busy} msg={msg} onSave={(xs) => void saveMany(xs)} onCancel={() => { setSnap(false); setMsg(""); }} />;

  const has = (k: ClosetKind) => items.some((x) => x.kind === k), look = list.length ? list[n % list.length]! : null, due = items.filter(careDue), month = items.filter((x) => { const l = lastWorn(x); return l && daysSince(l) <= 30; }).length;
  const missing = [...(!has("dress") && !(has("top") && has("bottom")) ? [t("needBody")] : []), ...(!has("shoes") ? [t("kinds.shoes").toLowerCase()] : [])];
  const Card = (x: ClosetItem, care = false) => { const l = lastWorn(x); return (
    <li key={x.id} className="flex min-w-0 flex-col">
      <button type="button" onClick={() => { const { id, name, kind, type, colors, fabric, seasons, occasions, venus, thumb, slug } = x; setDraft({ id, name, kind, type, colors, fabric, seasons, occasions, venus, thumb, slug }); }} className="group block text-left" aria-label={`${t("edit")}: ${x.name}`}><Pic x={x} className={cn(care ? "aspect-[4/3]" : "aspect-[3/4]", "transition-transform duration-500 group-hover:-translate-y-1")} /><span className="mt-3 block truncate font-display text-xl leading-tight">{x.name}</span></button>
      {care ? <><p className="mt-1 text-[14px] opacity-70">{t("since", { n: wearsSince(x) })}</p><p className="mt-1 text-[15px] leading-relaxed">{t(`care.${careKey(x)}` as "care.other")}</p><button type="button" onClick={() => void patch(x.id, { cared_at: today })} className="mt-2 min-h-11 self-start rounded-full border border-gold px-5 text-[15px]">{t("cared")}</button></> : <>
        {x.type && <p className="mt-0.5 text-[14px] leading-snug opacity-70 first-letter:uppercase">{typeName(t, x)}</p>}<p className="mt-1 text-[14px] leading-snug opacity-70">{l ? t("last", { date: fmt(l) }) : t("neverWorn")}{x.worn.length > 1 && <> · {t("times", { n: x.worn.length })}</>}{l && daysSince(l) > 90 && <> · {t("sleeping")}</>}</p>{fabricOf(x.fabric) && <CareSheet fabric={fabricOf(x.fabric)!} closet fold />}
        <div className="mt-2 flex flex-wrap items-center gap-2"><button type="button" aria-pressed={x.worn.includes(today)} onClick={() => void patch(x.id, { worn: x.worn.includes(today) ? x.worn.filter((d) => d !== today) : [...x.worn, today] })} className={cn("min-h-11 rounded-full border px-4 text-[14px]", x.worn.includes(today) ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/20 hover:border-gold")}>{t("today")}</button><label className="relative inline-flex min-h-11 items-center px-1 text-[14px] underline underline-offset-4">{t("onDay")}<input type="date" max={today} aria-label={`${t("onDay")}: ${x.name}`} value="" onChange={(e) => { const d = e.target.value; if (d && d <= today && !x.worn.includes(d)) void patch(x.id, { worn: [...x.worn, d].sort() }); }} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* old browsers open it themselves */ } }} className="absolute inset-0 cursor-pointer opacity-0" /></label></div></>}
    </li>); };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">{(["today", "all", "care"] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={chip(tab === k)}>{t(`tabs.${k}`)}{k === "care" && due.length > 0 && <span className="ml-2 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[12px] text-black">{due.length}</span>}</button>)}<div className="flex flex-wrap gap-2 sm:ml-auto">{snapOn && <button type="button" onClick={() => { setNote(""); setSnap(true); }} className="min-h-11 rounded-full bg-[#C9A46A] px-5 text-[15px] text-[#1A1210]">{t("snap.open")}</button>}<button type="button" onClick={() => setDraft(NEW_PIECE)} className="min-h-11 rounded-full border border-gold px-5 text-[15px]">{t("add")}</button></div></div>
      {note && <p role="status" className="mt-4 text-[16px]">{note}</p>}
      {msg && <p role="alert" className="mt-4 text-[15px] text-red-600 dark:text-red-300">{msg}</p>}
      {!items.length ? <EmptyScene pic="lookmachine" className="mt-8" title={t("emptyT")} text={t("empty")} /> : tab === "today" ? (
        <div className="mt-8">
          <div className="flex flex-wrap items-center gap-2 text-[15px]"><span className="opacity-70">{t("for")}</span>{(["cold", "mild", "warm"] as const).map((f) => <button key={f} type="button" aria-pressed={feel === f} onClick={() => setFeel(f)} className={chip(feel === f)}>{t(`feel.${f}`)}</button>)}<select aria-label={t("occasions")} value={occ} onChange={(e) => setOcc(e.target.value)} className="h-11 rounded-full border border-current/20 bg-transparent px-4 text-[15px] [&>option]:text-black"><option value="">{t("any")}</option>{[...CLOSET_OCCASIONS, ...new Set(items.flatMap((x) => x.occasions).filter((o) => !(CLOSET_OCCASIONS as readonly string[]).includes(o)))].map((o) => <option key={o} value={o}>{occName(o)}</option>)}</select></div>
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
          {items.length > 1 && <label className="mt-4 inline-flex min-h-11 items-center gap-3 text-[15px]">{t("sort.by")}<select value={sort} onChange={(e) => { const v = e.target.value as Sort; setSort(v); try { localStorage.setItem("hov.closet.sort", v); } catch { /* storage blocked */ } }} className="h-11 rounded-full border border-current/20 bg-transparent px-4 text-[15px] [&>option]:text-black">{SORTS.map((k) => <option key={k} value={k}>{t(`sort.${k}`)}</option>)}</select></label>}
          {groups().map((g) => <Fragment key={g.name}>{g.name && <h2 className="mt-9 font-display text-2xl leading-tight first-letter:uppercase">{g.name} <span className="text-[16px] opacity-60">{g.items.length}</span></h2>}<ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 xl:grid-cols-4">{g.items.map((x) => Card(x))}</ul></Fragment>)}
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

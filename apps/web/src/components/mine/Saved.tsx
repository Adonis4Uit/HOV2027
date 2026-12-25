"use client";
// Idea 41 of N48 (switch «savedAll»): everything she kept, in one place: pieces, articles, cards and readings, looks. With folders.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useSiteLink } from "@/components/hovapp/SiteLink";
import { useFeature } from "@/components/ui/SiteUi";
import { Garment } from "@/components/venus/Garment";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { ClosetItem } from "@/lib/closet";
import { finder } from "@/lib/find";
import { lightUrl } from "@/lib/light-img";
import { capsuleReels, closetReels, type Piece } from "@/lib/look-machine";
import { productImage } from "@/lib/media";
import { newRef, useItems } from "@/lib/my-items";
import { useNotes } from "@/lib/my-notes";
import { lookRef, type MachineLook, useFolders, useKept } from "@/lib/my-saved";
import { usePieceNames } from "@/lib/piece-names";
import { SEASON_PALETTE, type Season } from "@/lib/season";
import { COLOURS } from "@/lib/style";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Reading } from "./KeepReading";
import { Kept, lineOf, MiniCard, useCardName } from "./kit";
import { Ribbon } from "./SaveCard";

export type SavedArticle = { slug: string; title: string; img: string | null };
const TYPES = ["piece", "article", "card", "look", "note"] as const;
type Type = (typeof TYPES)[number];
type Thing = { key: string; type: Type; title: string; sub?: string; at: string; href: string; img?: string | null; cards?: { n: number; rev?: boolean }[]; look?: Piece[]; colours?: string[]; note?: string; gone?: boolean; drop?: () => void };
type Row = { pieces: { at: string; id: string; slug: string; title: string; img: string | null; gone: boolean }[]; boards: { id: string; title: string; at: string }[]; saves: { id: string; kind: string; title: string; at: string; season?: Season }[]; closet: ClosetItem[] };
const EMPTY: Row = { pieces: [], boards: [], saves: [], closet: [] };

export function Saved({ articles, app }: { articles: SavedArticle[]; app?: boolean }) {
  const t = useTranslations("Saved"), tIn = useTranslations("SignsIn"), fmt = useFormatter(), locale = useLocale(), on = useFeature("savedAll"), { user, loading } = useAuth(), uid = user?.id ?? null, { name } = useCardName(), siteOk = useSiteLink(), line = lineOf(app);
  const art = useKept("article"), card = useKept("card"), look = useKept<MachineLook>("look"), reading = useItems<Reading>("reading"), fold = useFolders(), notes = useNotes(), noteOn = useFeature("privateNotes");
  const [rows, setRows] = useState<{ uid: string | null; r: Row } | null>(null), [type, setType] = useState<Type | "">(""), [folder, setFolder] = useState(""), [q, setQ] = useState(""), [open, setOpen] = useState<Thing | null>(null), names = usePieceNames(!!rows?.r.pieces.length);
  useEffect(() => {
    if (loading) return;
    if (!uid) return setRows({ uid, r: EMPTY });
    let live = true; const sb = supabaseBrowser();
    void (async () => {
      const [w, b, s, c] = await Promise.all([
        sb.from("wishlist").select("created_at, products(id, slug, title, images, status)").order("created_at", { ascending: false }).limit(200),
        sb.from("boards").select("id, title, updated_at").order("updated_at", { ascending: false }).limit(50),
        sb.from("app_saves").select("id, kind, title, created_at, data").eq("user_id", uid).in("kind", ["selfscan", "tryon"]).order("created_at", { ascending: false }).limit(40),
        sb.from("closet_items" as never).select("id,name,kind,type,colors,fabric,thumb"),
      ]);
      const src = (v: ReturnType<typeof productImage>) => (typeof v === "string" ? v : (v?.src ?? null));
      const r: Row = {
        pieces: ((w.data ?? []) as unknown as { created_at: string; products: { id: string; slug: string; title: string; images: string[] | null; status: string } | null }[]).filter((x) => x.products).map((x) => ({ at: x.created_at, id: x.products!.id, slug: x.products!.slug, title: x.products!.title, img: src(productImage({ slug: x.products!.slug, images: x.products!.images ?? undefined })), gone: x.products!.status === "sold" })),
        boards: ((b.data ?? []) as { id: string; title: string; updated_at: string }[]).map((x) => ({ id: x.id, title: x.title, at: x.updated_at })),
        saves: ((s.data ?? []) as unknown as { id: string; kind: string; title: string | null; created_at: string; data: { season?: Season } | null }[]).map((x) => ({ id: String(x.id), kind: x.kind, title: x.title ?? "", at: x.created_at, season: x.data?.season })),
        closet: (c.data as unknown as ClosetItem[] | null) ?? [],
      };
      if (live) setRows({ uid, r });
    })().catch(() => { if (live) setRows({ uid, r: EMPTY }); });
    return () => { live = false; };
  }, [uid, loading]);

  const unheart = async (id: string) => { setRows((s) => s && { ...s, r: { ...s.r, pieces: s.r.pieces.filter((x) => x.id !== id) } }); await supabaseBrowser().from("wishlist").delete().eq("product_id", id).eq("user_id", uid!); };
  const ready = !!rows && rows.uid === uid && !!art.items && !!card.items && !!look.items && !!reading.items && !!notes.items && !!fold.folders;
  const all = useMemo<Thing[]>(() => {
    if (!ready) return [];
    const r = rows!.r, reels = closetReels(r.closet), href = (h: string) => (app && !siteOk(h) ? "" : h);
    return [
      ...r.pieces.map((p): Thing => ({ key: `piece:${p.id}`, type: "piece", title: names?.[p.slug]?.[0] ?? p.title, sub: p.gone ? t("sold") : names?.[p.slug]?.[1], at: p.at, href: href(`/shop/${p.slug}`), img: p.img, gone: p.gone, drop: () => void unheart(p.id) })),
      ...art.items!.flatMap((x): Thing[] => { const a = articles.find((y) => y.slug === x.ref); return a ? [{ key: `article:${x.ref}`, type: "article", title: a.title, at: x.at, href: href(`/journal/${x.ref}`), img: a.img, drop: () => void art.drop(x.ref) }] : []; }),
      ...card.items!.flatMap((x): Thing[] => { const n = Number(x.ref); return n > 0 ? [{ key: `card:${n}`, type: "card", title: name({ n }), at: x.at, href: href(n > 22 ? "/tarot" : `/tarot/${n}`), cards: [{ n }], drop: () => void card.drop(x.ref) }] : []; }),
      // A kept reading is thrown away only from its own page, where the answer is: here it can be found and put in a folder.
      ...reading.items!.map((x): Thing => ({ key: `reading:${x.ref}`, type: "card", title: x.data.q || t("reading"), sub: x.data.cards.map((c) => name(c)).slice(0, 3).join(", "), at: x.at, href: app ? "/hovapp/after" : "/tarot/after", cards: x.data.cards.slice(0, 3) })),
      ...look.items!.map((x): Thing => { const own = !!x.data.own, s = x.data.s as Sign, R = own ? reels : SIGNS.includes(s) ? capsuleReels(s, COLOURS[s].map((hex) => ({ hex }))) : [], ps = x.data.p.map((id, i) => R[i]?.find((y) => y.id === id)); return { key: `look:${x.ref}`, type: "look", title: own ? t("lookMine") : t("lookOf", { sign: tIn(s) }), at: x.at, href: `${app ? "/hovapp" : ""}/venus/machine?look=${encodeURIComponent(lookRef(x.data))}`, look: ps.every(Boolean) ? (ps as Piece[]) : undefined, drop: () => void look.drop(x.ref) }; }),
      ...(noteOn ? notes.items! : []).map((x): Thing => ({ key: `note:${x.ref}`, type: "note", title: x.data.t || x.ref.split("/").pop()!.replace(/-/g, " "), at: x.at, href: href(x.ref), note: x.data.x, drop: () => void notes.drop(x.ref) })),
      ...r.boards.map((x): Thing => ({ key: `board:${x.id}`, type: "look", title: x.title, sub: t("board"), at: x.at, href: "/hovapp/boards" })),
      ...r.saves.map((x): Thing => ({ key: `save:${x.id}`, type: "look", title: x.title || t(x.kind === "tryon" ? "tryon" : "scan"), sub: t(x.kind === "tryon" ? "tryon" : "scan"), at: x.at, href: x.kind === "tryon" ? "/hovapp/fitting" : "/hovapp/self", colours: x.season ? SEASON_PALETTE[x.season]?.colors.slice(0, 6) : undefined })),
    ].sort((a, b) => b.at.localeCompare(a.at));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, rows, art.items, card.items, look.items, reading.items, notes.items, noteOn, names, articles, app, locale]);
  if (!on) return null;
  if (!ready) return <p role="status" className="py-10 text-[16px] opacity-70">{t("wait")}</p>;

  const inFolder = (f: string) => all.filter((x) => fold.of(x.key).includes(f)), cur = fold.folders!.find((x) => x.ref === folder), hit = finder(q);
  const base = cur ? inFolder(cur.ref) : all, list = base.filter((x) => (!type || x.type === type) && (!hit || hit(`${x.title} ${x.sub ?? ""} ${x.note ?? ""} ${t(`type.${x.type}`)}`))), n = (k: Type) => base.filter((x) => x.type === k).length;
  const where = user && art.where === "account" ? "account" : "device";
  return (
    <div>
      {!all.length ? (
        <div className={cn("rounded-[26px] border p-7 sm:p-10", line)}>
          <h2 className="font-display text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.02]">{t("empty")}</h2>
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("emptyText")}</p>
          <p className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-[16.5px]">{([["/shop", "toShop"], ["/journal", "toJournal"], ["/tarot", "toCards"], ["/venus/machine", "toLooks"]] as const).map(([h, k]) => <Link key={k} href={app && k === "toCards" ? "/hovapp/oracle#tarot" : app && k === "toLooks" ? "/hovapp/venus/machine" : h} data-shop-link={h === "/shop" || undefined} className="inline-flex min-h-11 items-center underline decoration-[#C9A46A] underline-offset-[6px]">{t(k)}</Link>)}</p>
        </div>
      ) : <>
        <FolderShelf folders={fold.folders!} open={folder} onOpen={(r) => { setFolder((x) => (x === r ? "" : r)); setType(""); }} things={inFolder} onAdd={(nm) => { const r = newRef(); void fold.add(r, { name: nm }); }} line={line} />
        <div className="@container mt-9"><div className="flex flex-col gap-4 @4xl:flex-row @4xl:items-center @4xl:justify-between">
          <div className="hov-noscrollbar -mx-[var(--hov-x,20px)] flex gap-2.5 overflow-x-auto px-[var(--hov-x,20px)] lg:mx-0 lg:flex-wrap lg:px-0">
            {(["", ...TYPES] as const).filter((k) => !k || n(k) > 0).map((k) => <button key={k || "all"} type="button" aria-pressed={type === k} onClick={() => setType(k)} className={cn("inline-flex min-h-12 shrink-0 items-center gap-2.5 rounded-full border px-5 text-[15.5px] transition-colors", type === k ? "border-[#C9A46A] bg-[#C9A46A]/20" : cn(line, "hover:border-[#C9A46A]"))}>{t(k ? `type.${k}` : "all")} <span className="tabular-nums opacity-60">{fmt.number(k ? n(k) : base.length)}</span></button>)}
          </div>
          {all.length > 8 && <label className={cn("flex min-h-12 items-center gap-3 rounded-full border px-5 @4xl:w-72", line)}><Icon name="search" className="h-4 w-4 opacity-60" /><span className="sr-only">{t("search")}</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" /></label>}
        </div></div>
        {cur && <FolderHead key={cur.ref} name={cur.data.name} line={line} count={base.length} onRename={(nm) => void fold.add(cur.ref, { name: nm })} onRemove={() => { setFolder(""); void fold.remove(cur.ref); }} onBack={() => setFolder("")} />}
        {!list.length ? <p className="mt-10 text-[17px] opacity-75">{t(cur && !base.length ? "folderEmpty" : "none")}</p> : (
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:gap-x-6 xl:grid-cols-4">{list.map((x) => <li key={x.key} className="group relative min-w-0">
            <Tile x={x} line={line} />
            <button type="button" onClick={() => setOpen(x)} aria-label={t("manage", { x: x.title })} title={t("folders")} className="absolute top-2 right-2 grid h-11 w-11 place-items-center rounded-full bg-[#0C0B0D]/60 text-[#F5EEE1] backdrop-blur-sm transition-colors hover:bg-[#0C0B0D]/85"><Ribbon on={fold.of(x.key).length > 0} className="h-[18px] w-[18px]" /></button>
          </li>)}</ul>
        )}
      </>}
      <Kept signed={!!user} where={where} app={app} here={app ? "/hovapp/saved" : "/account/saved"} className="mt-10" />
      <Sheet x={open} onClose={() => setOpen(null)} folders={fold.folders!} mine={open ? fold.of(open.key) : []} onSet={(l) => open && void fold.set(open.key, l)} onNew={async (nm) => { if (!open) return; const r = newRef(); await fold.add(r, { name: nm }); await fold.set(open.key, [...fold.of(open.key), r]); }} />
    </div>
  );
}

/** The picture of a thing: a photo, one or three cards, the drawn garments of a look, or its colours. */
function Face({ x, small }: { x: Thing; small?: boolean }) {
  if (x.img) return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={lightUrl(x.img, small ? 256 : 640)} alt="" loading="lazy" className={cn("absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none", x.gone && "opacity-55 grayscale-[.4]")} />);
  if (x.note) return <span className={cn("absolute inset-0 overflow-hidden bg-[#F6EFE2] text-[#2A1720]", small ? "p-1.5" : "p-5")}><span className={cn("whitespace-pre-wrap [overflow-wrap:anywhere]", small ? "line-clamp-6 text-[7px] leading-tight" : "line-clamp-[9] text-[16px] leading-relaxed")}>{x.note}</span></span>;
  if (x.cards) return <span className="absolute inset-0 grid place-items-center bg-[radial-gradient(90%_70%_at_50%_30%,#4a2038,#1b1016)]">{x.cards.length === 1 ? <MiniCard c={x.cards[0]!} className="!w-[54%]" sizes="220px" alt={false} /> : <span className="flex w-[84%] justify-center">{x.cards.map((c, i) => <span key={i} className="w-[42%] first:-rotate-6 last:rotate-6 [&:not(:first-child)]:-ml-[12%]"><MiniCard c={c} sizes="140px" alt={false} /></span>)}</span>}</span>;
  if (x.look) return <span className="absolute inset-0 grid grid-cols-2 content-center items-center gap-x-1 bg-[#EFE7DA] p-[9%] text-[#1d1218]">{x.look.map((p, j) => <Garment key={j} p={p} className={cn("aspect-square w-full", j === 2 && "col-span-2 mx-auto !w-1/2")} />)}</span>;
  if (x.colours?.length) return <span className="absolute inset-0 grid grid-cols-2">{x.colours.map((c) => <span key={c} style={{ background: c }} />)}</span>;
  return <span className="absolute inset-0 grid place-items-center bg-[radial-gradient(90%_70%_at_50%_30%,#5a3a22,#1b1016)] text-[#E3C98F]"><Icon name={x.type === "look" ? "atelier" : "star"} className={small ? "h-5 w-5" : "h-9 w-9"} /></span>;
}
function Tile({ x, line }: { x: Thing; line: string }) {
  const t = useTranslations("Saved"), inner = <>
    <span className={cn("relative block aspect-[4/5] overflow-hidden rounded-[16px] border", line)}><Face x={x} /></span>
    <span className="mt-3 block text-[14.5px] opacity-65">{x.sub && x.type !== "card" ? x.sub : t(`one.${x.key.startsWith("reading:") ? "reading" : x.type}` as "one.piece")}</span>
    <span className="mt-0.5 line-clamp-2 font-display text-[21px] leading-tight sm:text-[23px]">{x.title}</span>
  </>;
  return x.href ? <Link href={x.href} className="block">{inner}</Link> : <div>{inner}</div>;
}

function FolderShelf({ folders, open, onOpen, things, onAdd, line }: { folders: { ref: string; data: { name: string } }[]; open: string; onOpen: (r: string) => void; things: (r: string) => Thing[]; onAdd: (name: string) => void; line: string }) {
  const t = useTranslations("Saved"), [add, setAdd] = useState(false);
  return (
    <section aria-label={t("folders")}>
      <ul className="hov-noscrollbar -mx-[var(--hov-x,20px)] flex gap-4 overflow-x-auto px-[var(--hov-x,20px)] py-1 lg:mx-0 lg:flex-wrap lg:px-0">
        {folders.map((f) => { const l = things(f.ref); return <li key={f.ref} className="w-36 shrink-0 sm:w-44"><button type="button" aria-pressed={open === f.ref} onClick={() => onOpen(f.ref)} className="group block w-full text-left">
          <span className={cn("grid aspect-[4/3] grid-cols-[2fr_1fr] grid-rows-2 gap-0.5 overflow-hidden rounded-[16px] border-2 transition-colors", open === f.ref ? "border-[#C9A46A]" : cn(line, "group-hover:border-[#C9A46A]/70"))}>{[0, 1, 2].map((i) => <span key={i} className={cn("relative overflow-hidden bg-[#C9A46A]/15", !i && "row-span-2")}>{l[i] && <Face x={l[i]!} small />}</span>)}</span>
          <span className="mt-2.5 block truncate text-[16.5px]">{f.data.name}</span><span className="block text-[14.5px] opacity-65">{t("n", { n: l.length })}</span>
        </button></li>; })}
        <li className="w-36 shrink-0 sm:w-44"><button type="button" onClick={() => setAdd(true)} aria-expanded={add} className={cn("flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed px-3 text-center text-[15.5px] leading-snug transition-colors hover:border-[#C9A46A]", line)}><Icon name="plus" className="h-5 w-5 text-gold" />{t("newFolder")}</button></li>
      </ul>
      {add && <NameForm className="mt-4 max-w-md" line={line} onSave={(n) => { onAdd(n); setAdd(false); }} onCancel={() => setAdd(false)} />}
    </section>
  );
}
function NameForm({ value = "", onSave, onCancel, className, line }: { value?: string; onSave: (n: string) => void; onCancel?: () => void; className?: string; line: string }) {
  const t = useTranslations("Saved"), id = useId(), [v, setV] = useState(value), box = useRef<HTMLInputElement>(null);
  useEffect(() => { box.current?.focus(); }, []);
  return (
    <form className={className} onSubmit={(e) => { e.preventDefault(); const n = v.trim().replace(/\s+/g, " "); if (n) onSave(n); }}>
      <label htmlFor={id} className="block text-[15px] opacity-75">{t("folderName")}</label>
      <div className="mt-2 flex flex-wrap gap-2.5"><input ref={box} id={id} value={v} maxLength={40} placeholder={t("folderPh")} onChange={(e) => setV(e.target.value)} className={cn("h-12 min-w-0 flex-1 basis-44 rounded-full border bg-transparent px-5 text-[16.5px] outline-none focus:border-[#C9A46A]", line)} /><button type="submit" disabled={!v.trim()} className="min-h-12 rounded-full bg-[#C9A46A] px-6 text-[16px] text-[#1A0A14] disabled:opacity-50">{t("save")}</button>{onCancel && <button type="button" onClick={onCancel} className="min-h-12 px-2 text-[16px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("cancel")}</button>}</div>
    </form>
  );
}
function FolderHead({ name, count, onRename, onRemove, onBack, line }: { name: string; count: number; onRename: (n: string) => void; onRemove: () => void; onBack: () => void; line: string }) {
  const t = useTranslations("Saved"), [edit, setEdit] = useState(false), [sure, setSure] = useState(false), link = "inline-flex min-h-11 items-center underline decoration-[#C9A46A] underline-offset-[6px]";
  return (
    <div className={cn("mt-9 border-t pt-6", line)}>
      {edit ? <NameForm value={name} line={line} className="max-w-md" onSave={(n) => { onRename(n); setEdit(false); }} onCancel={() => setEdit(false)} /> : <>
        <h2 className="font-display text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.02] break-words">{name}</h2>
        <p className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-[15.5px]"><span className="opacity-70">{t("n", { n: count })}</span><button type="button" onClick={() => setEdit(true)} className={link}>{t("rename")}</button><button type="button" onClick={() => (sure ? onRemove() : setSure(true))} className={link}>{t(sure ? "removeSure" : "removeFolder")}</button><button type="button" onClick={onBack} className={link}>{t("backAll")}</button></p>
        {sure && <p className="mt-1 text-[15px] opacity-70">{t("removeNote")}</p>}
      </>}
    </div>
  );
}

/** One thing: in which folders it goes, or out of the saved things. */
function Sheet({ x, onClose, folders, mine, onSet, onNew }: { x: Thing | null; onClose: () => void; folders: { ref: string; data: { name: string } }[]; mine: string[]; onSet: (l: string[]) => void; onNew: (n: string) => Promise<void> }) {
  const t = useTranslations("Saved"), dlg = useRef<HTMLDialogElement>(null), [add, setAdd] = useState(false);
  useEffect(() => { const d = dlg.current; if (!d) return; if (x && !d.open) { setAdd(false); d.showModal(); } else if (!x && d.open) d.close(); }, [x]);
  return (
    <dialog ref={dlg} onClose={onClose} onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }} aria-label={x?.title} className="m-auto w-[min(94vw,460px)] rounded-[24px] border border-white/15 bg-[#17101A] p-0 text-[#F5EEE1] backdrop:bg-black/60 max-sm:mb-3">
      {x && <div className="max-h-[80dvh] overflow-y-auto p-6 sm:p-7">
        <div className="flex items-center gap-4"><span className="relative block h-20 w-16 shrink-0 overflow-hidden rounded-[10px]"><Face x={x} small /></span><p className="min-w-0 flex-1 font-display text-[23px] leading-tight break-words">{x.title}</p><button type="button" onClick={() => dlg.current?.close()} aria-label={t("close")} className="grid h-11 w-11 shrink-0 place-items-center self-start"><Icon name="close" className="h-4 w-4" /></button></div>
        <p className="mt-6 text-[15.5px] opacity-75">{t(folders.length ? "putIn" : "noFolders")}</p>
        <ul className="mt-2">{folders.map((f) => { const yes = mine.includes(f.ref); return <li key={f.ref}><label className="flex min-h-13 cursor-pointer items-center gap-4 border-t border-white/12 text-[17px]"><input type="checkbox" checked={yes} onChange={() => onSet(yes ? mine.filter((z) => z !== f.ref) : [...mine, f.ref])} className="h-5 w-5 accent-[#C9A46A]" /><span className="min-w-0 break-words">{f.data.name}</span></label></li>; })}</ul>
        {add ? <NameForm className="mt-4" line="border-white/25" onSave={(n) => void onNew(n).then(() => setAdd(false))} onCancel={() => setAdd(false)} /> : <button type="button" onClick={() => setAdd(true)} className="mt-3 inline-flex min-h-12 items-center gap-2.5 text-[16px] text-[#E3C98F]"><Icon name="plus" className="h-4 w-4" />{t("newFolder")}</button>}
        {x.drop && <button type="button" onClick={() => { x.drop!(); onSet([]); dlg.current?.close(); }} className="mt-4 flex min-h-13 w-full items-center justify-center gap-2.5 rounded-full border border-white/25 text-[16px] transition-colors hover:border-[#E08A7A]"><Icon name="trash" className="h-4 w-4" />{t("drop")}</button>}
      </div>}
    </dialog>
  );
}

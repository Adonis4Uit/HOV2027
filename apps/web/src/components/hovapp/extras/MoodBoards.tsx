"use client";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { productImage } from "@/lib/media";
import { shrinkImage } from "@/lib/shrink-image";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useOracle } from "@/components/matrix/OracleProvider";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { Gated, appSignIn } from "../Gate";
import { SiteLink } from "@/components/hovapp/SiteLink";

type Board = { id: string; title: string; updated_at: string };
type Item = { id: number; board_id: string; kind: "piece" | "color" | "card" | "quote" | "image" | "note"; ref: string; note: string | null; sort: number };
type Piece = { id: string; slug: string; title: string; images: string[] | null };
const MAX_BOARDS = 12;
const MAX_ITEMS = 40;
const SWATCHES = ["#1b1a2e", "#3b2a5a", "#7a2e3b", "#b23a48", "#e0a3a8", "#f2d28b", "#c9a227", "#8a6d3b", "#3f5e4a", "#9bb89f", "#2f4b7c", "#a7c3e6", "#f5efe6", "#d9c7b0", "#6b4f3a", "#111111"];
const pImg = (p: Piece) => imgSrc(productImage({ slug: p.slug, images: p.images ?? undefined }));
const imgSrc = (x: unknown) => (typeof x === "string" ? x : (x as { src?: string } | null)?.src ?? "");

/** Mood boards: wishlist pieces, colours, tarot cards, quotes, notes and photos on one board, with a shareable collage. */
export function MoodBoards() {
  const t = useTranslations("Extras.boards");
  const loc = useLocale();
  const lang = pickLang(loc);
  const on = useFeature("moodBoards");
  const { arcanum, arcana } = useOracle();
  const { user } = useAuth();
  const [boards, setBoards] = useState<Board[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [pieces, setPieces] = useState<Record<string, Piece>>({});
  const [wish, setWish] = useState<Piece[]>([]);
  const [title, setTitle] = useState("");
  const [add, setAdd] = useState<"" | "piece" | "color" | "card" | "quote" | "image">("");
  const [text, setText] = useState("");
  const [color, setColor] = useState("#b23a48");
  const [busy, setBusy] = useState("");
  const [sure, setSure] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const sb = useMemo(() => supabaseBrowser(), []);

  const loadBoards = useCallback(async () => {
    if (!user) return;
    const { data } = await sb.from("boards").select("id, title, updated_at").order("updated_at", { ascending: false });
    setBoards((data ?? []) as Board[]);
  }, [sb, user]);
  const loadItems = useCallback(async (id: string) => {
    const { data } = await sb.from("board_items").select("id, board_id, kind, ref, note, sort").eq("board_id", id).order("sort").order("id");
    const list = (data ?? []) as Item[];
    setItems(list);
    const ids = list.filter((i) => i.kind === "piece").map((i) => i.ref).filter((r) => !pieces[r]);
    if (ids.length) {
      const { data: ps } = await sb.from("products").select("id, slug, title, images").in("id", ids);
      setPieces((p) => ({ ...p, ...Object.fromEntries(((ps ?? []) as Piece[]).map((x) => [x.id, x])) }));
    }
  }, [sb, pieces]);
  useEffect(() => void loadBoards(), [loadBoards]);
  useEffect(() => { if (open) void loadItems(open); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (add !== "piece" || wish.length || !user) return;
    sb.from("wishlist").select("products(id, slug, title, images)").order("created_at", { ascending: false }).then(({ data }) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const list = (data ?? []).map((r: any) => r.products).filter(Boolean) as Piece[];
      setWish(list);
      setPieces((p) => ({ ...p, ...Object.fromEntries(list.map((x) => [x.id, x])) }));
    });
  }, [add, wish.length, sb, user]);

  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  if (!user)
    return (
      <div className="rounded-3xl border border-white/10 p-6 text-center">
        <p className="text-sm opacity-80">{t("signIn")}</p>
        <Link href={appSignIn("/hovapp/boards", "register")} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[color:var(--app-gold)] px-6 text-[10px] tracking-[0.2em] text-[color:var(--app-bg)] uppercase">{t("signInBtn")}</Link>
      </div>
    );

  const board = boards.find((b) => b.id === open) ?? null;
  const createBoard = async () => {
    const name = title.trim() || t("untitled");
    if (boards.length >= MAX_BOARDS) return;
    const { data } = await sb.from("boards").insert({ title: name.slice(0, 80) }).select("id, title, updated_at").single();
    setTitle("");
    if (data) { setBoards((b) => [data as Board, ...b]); setOpen((data as Board).id); track("moodBoards"); }
  };
  const touch = async (id: string) => { await sb.from("boards").update({ updated_at: new Date().toISOString() }).eq("id", id); };
  const addItem = async (kind: Item["kind"], ref: string, note?: string) => {
    if (!open || items.length >= MAX_ITEMS) return;
    const sort = (items.at(-1)?.sort ?? 0) + 1;
    const { error } = await sb.from("board_items").insert({ board_id: open, kind, ref: ref.slice(0, 600), note: note ? note.slice(0, 400) : null, sort });
    if (!error) { setAdd(""); setText(""); await touch(open); void loadItems(open); }
  };
  const move = async (i: number, d: -1 | 1) => {
    const a = items[i], b = items[i + d];
    if (!a || !b) return;
    await Promise.all([sb.from("board_items").update({ sort: b.sort }).eq("id", a.id), sb.from("board_items").update({ sort: a.sort === b.sort ? a.sort + d : a.sort }).eq("id", b.id)]);
    if (open) void loadItems(open);
  };
  const removeItem = async (it: Item) => {
    await sb.from("board_items").delete().eq("id", it.id);
    if (it.kind === "image" && it.ref.includes(`/looks/${user.id}/`)) {
      const path = it.ref.split("/media/")[1];
      if (path) await sb.storage.from("media").remove([decodeURIComponent(path)]);
    }
    setItems((x) => x.filter((y) => y.id !== it.id));
  };
  const removeBoard = async (b: Board) => {
    if (sure !== b.id) { setSure(b.id); return; }
    await sb.from("boards").delete().eq("id", b.id);
    setSure("");
    setOpen(null);
    void loadBoards();
  };
  const rename = async (v: string) => {
    if (!board) return;
    const name = v.trim().slice(0, 80) || t("untitled");
    await sb.from("boards").update({ title: name, updated_at: new Date().toISOString() }).eq("id", board.id);
    setBoards((x) => x.map((b) => (b.id === board.id ? { ...b, title: name } : b)));
  };
  const upload = async (f: File) => {
    setBusy("up");
    try {
      const small = await shrinkImage(f, 1200, 0.85);
      const path = `looks/${user.id}/board-${Date.now()}.jpg`;
      const up = await sb.storage.from("media").upload(path, small, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      await addItem("image", sb.storage.from("media").getPublicUrl(path).data.publicUrl);
    } catch {
      /* the upload failed: nothing added */
    }
    setBusy("");
  };
  const collage = async () => {
    if (!board) return;
    setBusy("png");
    const W = 1080, H = 1350, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d")!;
    g.fillStyle = "#14121f"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#f2d28b"; g.font = "600 30px Georgia, serif"; g.textAlign = "center";
    g.fillText("HOUSE OF VENUS", W / 2, 80);
    g.font = "italic 54px Georgia, serif"; g.fillStyle = "#f5efe6"; g.fillText(board.title.slice(0, 32), W / 2, 150);
    const cells = items.slice(0, 9), cols = 3, pad = 36, cw = (W - pad * (cols + 1)) / cols, ch = cw * 1.25, top = 200;
    const load = (src: string) => new Promise<HTMLImageElement | null>((res) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    for (let i = 0; i < cells.length; i++) {
      const it = cells[i]!, x = pad + (i % cols) * (cw + pad), y = top + Math.floor(i / cols) * (ch + pad);
      g.save(); g.beginPath(); g.roundRect(x, y, cw, ch, 22); g.clip();
      g.fillStyle = "#221f33"; g.fillRect(x, y, cw, ch);
      let src = "";
      if (it.kind === "piece" && pieces[it.ref]) src = pImg(pieces[it.ref]!);
      if (it.kind === "card") src = imgSrc(arcanum(Number(it.ref)).image);
      if (it.kind === "image") src = it.ref;
      if (it.kind === "color") { g.fillStyle = it.ref; g.fillRect(x, y, cw, ch); }
      const im = src ? await load(src) : null;
      if (im) { const r = Math.max(cw / im.width, ch / im.height); g.drawImage(im, x + (cw - im.width * r) / 2, y + (ch - im.height * r) / 2, im.width * r, im.height * r); }
      if (it.kind === "quote" || it.kind === "note") {
        g.fillStyle = "#f5efe6"; g.font = "italic 30px Georgia, serif"; g.textAlign = "center";
        const words = it.ref.split(/\s+/); let line = "", ly = y + 70;
        for (const w of words) { const next = line ? `${line} ${w}` : w; if (g.measureText(next).width > cw - 40) { g.fillText(line, x + cw / 2, ly); line = w; ly += 40; if (ly > y + ch - 30) break; } else line = next; }
        if (ly <= y + ch - 30) g.fillText(line, x + cw / 2, ly);
      }
      g.restore();
    }
    g.fillStyle = "rgba(245,239,230,.6)"; g.font = "24px Georgia, serif"; g.textAlign = "center"; g.fillText("houseofvenus.pl", W / 2, H - 40);
    try {
      const url = c.toDataURL("image/png");
      const a = document.createElement("a"); a.href = url; a.download = `${board.title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40) || "board"}.png`; a.click();
      track("moodBoards");
    } catch {
      /* an image without permission to be drawn: nothing saved */
    }
    setBusy("");
  };

  const tile = "rounded-2xl border border-white/10 bg-white/[0.04]";
  const chipBtn = (k: typeof add, label: string) => (
    <button type="button" onClick={() => setAdd(add === k ? "" : k)} className={cn("inline-flex min-h-10 items-center justify-center rounded-full border px-4 text-center text-[11px] leading-snug", add === k ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15" : "border-white/15")}>{label}</button>
  );

  return (
    <Gated kind="boards" teaser={<div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[4/5] rounded-2xl bg-white/10" />)}</div>}>
      {!board ? (
        <div className="space-y-5">
          <form onSubmit={(e) => { e.preventDefault(); void createBoard(); }} className="flex gap-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={t("newPh")} aria-label={t("new")} className="min-h-11 min-w-0 flex-1 rounded-full border border-white/15 bg-transparent px-4 text-sm outline-none focus:border-[color:var(--app-gold)]" />
            <button type="submit" disabled={boards.length >= MAX_BOARDS} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-[color:var(--app-gold)] px-5 text-[10px] tracking-[0.18em] text-[color:var(--app-bg)] uppercase disabled:opacity-50"><Icon name="plus" className="h-4 w-4" />{t("new")}</button>
          </form>
          {boards.length >= MAX_BOARDS && <p className="text-center text-xs opacity-70">{t("max", { n: MAX_BOARDS })}</p>}
          {boards.length === 0 ? <p className="text-center text-sm opacity-70">{t("empty")}</p> : (
            <ul className="grid grid-cols-2 gap-3">
              {boards.map((b) => (
                <li key={b.id}><button type="button" onClick={() => setOpen(b.id)} className={cn(tile, "flex min-h-28 w-full flex-col justify-between p-4 text-left")}><Icon name="heart" className="h-5 w-5 text-[color:var(--app-glow)]" /><span className="font-display text-lg leading-tight">{b.title}</span></button></li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { setOpen(null); setAdd(""); }} aria-label={t("back")} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15">‹</button>
            <input defaultValue={board.title} key={board.id} onBlur={(e) => void rename(e.target.value)} maxLength={80} aria-label={t("rename")} className="min-h-10 min-w-0 flex-1 rounded-full border border-transparent bg-transparent px-3 font-display text-xl outline-none focus:border-white/15" />
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {chipBtn("piece", t("addPiece"))}{chipBtn("color", t("addColor"))}{chipBtn("card", t("addCard"))}{chipBtn("quote", t("addQuote"))}{chipBtn("image", t("addImage"))}
          </div>
          {add === "piece" && (
            <div className={cn(tile, "p-3")}>
              {wish.length === 0 ? <p className="p-2 text-center text-sm opacity-70">{t("noWish")} <SiteLink href="/shop" className="underline">{t("toShop")}</SiteLink></p> : (
                <ul className="grid grid-cols-3 gap-2">
                  {wish.map((p) => (
                    <li key={p.id}><button type="button" onClick={() => void addItem("piece", p.id)} className="block w-full overflow-hidden rounded-xl text-left"><img src={pImg(p)} alt="" className="aspect-[4/5] w-full object-cover" /><span className="mt-1 line-clamp-2 block text-[11px] leading-snug">{p.title}</span></button></li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {add === "color" && (
            <div className={cn(tile, "space-y-3 p-4")}>
              <div className="grid grid-cols-8 gap-2">{SWATCHES.map((c) => <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className={cn("aspect-square rounded-full border-2", color === c ? "border-white" : "border-transparent")} style={{ background: c }} />)}</div>
              <div className="flex items-center gap-2"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label={t("pick")} className="h-11 w-14 shrink-0 rounded-lg bg-transparent" /><input value={text} onChange={(e) => setText(e.target.value)} maxLength={60} placeholder={t("colorName")} className="min-h-11 min-w-0 flex-1 rounded-full border border-white/15 bg-transparent px-4 text-sm outline-none" /><button type="button" onClick={() => void addItem("color", color, text.trim() || undefined)} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-[color:var(--app-gold)] px-5 text-[10px] tracking-[0.18em] text-[color:var(--app-bg)] uppercase">{t("add")}</button></div>
            </div>
          )}
          {add === "card" && (
            <ul className={cn(tile, "grid grid-cols-4 gap-2 p-3")}>
              {arcana.map((a) => (
                <li key={a.n}><button type="button" onClick={() => void addItem("card", String(a.n))} className="block w-full text-center"><img src={imgSrc(a.image)} alt="" className="aspect-[2/3] w-full rounded-lg object-cover" /><span className="mt-1 block truncate text-[10px]">{a.name[lang]}</span></button></li>
              ))}
            </ul>
          )}
          {add === "quote" && (
            <div className={cn(tile, "space-y-2 p-4")}>
              <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={400} rows={3} placeholder={t("quotePh")} className="w-full rounded-xl border border-white/15 bg-transparent p-3 text-sm outline-none" />
              <button type="button" disabled={!text.trim()} onClick={() => void addItem("quote", text.trim())} className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[color:var(--app-gold)] px-5 text-[10px] tracking-[0.18em] text-[color:var(--app-bg)] uppercase disabled:opacity-50">{t("add")}</button>
            </div>
          )}
          {add === "image" && (
            <div className={cn(tile, "p-4 text-center")}>
              <button type="button" disabled={busy === "up"} onClick={() => file.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[color:var(--app-gold)] px-5 text-[10px] tracking-[0.18em] text-[color:var(--app-bg)] uppercase disabled:opacity-60"><Icon name="upload" className="h-4 w-4" />{busy === "up" ? t("sending") : t("choosePhoto")}</button>
              <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
              <p className="mt-2 text-xs opacity-60">{t("photoNote")}</p>
            </div>
          )}
          {items.length === 0 ? <p className="text-center text-sm opacity-70">{t("boardEmpty")}</p> : (
            <ul className="columns-2 gap-3 [&>li]:mb-3">
              {items.map((it, i) => {
                const p = it.kind === "piece" ? pieces[it.ref] : null;
                const a = it.kind === "card" ? arcanum(Number(it.ref)) : null;
                return (
                  <li key={it.id} className={cn(tile, "break-inside-avoid overflow-hidden")}>
                    {it.kind === "piece" && p && <SiteLink keep href={`/shop/${p.slug}`} className="block"><img src={pImg(p)} alt="" className="aspect-[4/5] w-full object-cover" /><span className="block p-2 text-[11px] leading-snug">{p.title}</span></SiteLink>}
                    {it.kind === "card" && a && <div><img src={imgSrc(a.image)} alt="" className="aspect-[2/3] w-full object-cover" /><span className="block p-2 text-center text-[11px]">{a.numeral} · {a.name[lang]}</span></div>}
                    {it.kind === "image" && <img src={it.ref} alt="" className="w-full object-cover" />}
                    {it.kind === "color" && <div className="flex aspect-square items-end p-3" style={{ background: it.ref }}><span className="rounded-full bg-black/40 px-2 py-0.5 text-[10px] text-white">{it.note || it.ref}</span></div>}
                    {(it.kind === "quote" || it.kind === "note") && <p className="p-4 font-display text-lg leading-snug italic">“{it.ref}”</p>}
                    <div className="flex items-center justify-between border-t border-white/10 px-2 py-1">
                      <span className="flex gap-1">
                        <button type="button" aria-label={t("up")} disabled={i === 0} onClick={() => void move(i, -1)} className="h-8 w-8 rounded-full text-sm disabled:opacity-30">↑</button>
                        <button type="button" aria-label={t("down")} disabled={i === items.length - 1} onClick={() => void move(i, 1)} className="h-8 w-8 rounded-full text-sm disabled:opacity-30">↓</button>
                      </span>
                      <button type="button" aria-label={t("remove")} onClick={() => void removeItem(it)} className="h-8 w-8 rounded-full"><Icon name="trash" className="mx-auto h-4 w-4 opacity-70" /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={!items.length || busy === "png"} onClick={() => void collage()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[color:var(--app-gold)] px-5 text-center text-[10px] leading-snug tracking-[0.18em] text-[color:var(--app-bg)] uppercase disabled:opacity-50"><Icon name="upload" className="h-4 w-4" />{busy === "png" ? t("making") : t("collage")}</button>
            <button type="button" onClick={() => void removeBoard(board)} className="inline-flex min-h-11 items-center justify-center rounded-full border border-red-300/40 px-5 text-center text-[10px] leading-snug tracking-[0.18em] text-red-200 uppercase">{sure === board.id ? t("sure") : t("delete")}</button>
          </div>
        </div>
      )}
    </Gated>
  );
}

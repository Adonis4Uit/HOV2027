"use client";
// D38 (switch «holdMenu»): touch and hold a garment, a sign, a card or an article to open a small menu: what it is, save it, send it, a
// private note, open it. Only with a finger: with the mouse there is the right button of the computer. One listener for the whole site and app.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Ribbon } from "@/components/mine/SaveCard";
import { NoteForm } from "@/components/mine/PageNote";
import { useFeature } from "@/components/ui/SiteUi";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { noteRef, useNotes } from "@/lib/my-notes";
import { useKept } from "@/lib/my-saved";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

const THING = /^\/(shop\/(?!compare|colours|sold)[^/]+|journal\/[^/]+|venus\/[^/]+|tarot\/[^/]+|astrology\/(signs|planets|houses|sun-rising|aspects)\/[^/]+|numbers\/[^/]+)$/;
type Hit = { href: string; ref: string; title: string; img?: string };
type Info = { title: string; sub: string; text?: string; image?: string; href: string };
const books = new Map<string, Promise<Map<string, Info>>>();
const book = (l: string) => { if (!books.has(l)) books.set(l, fetch(`/api/search-index?locale=${l}`).then((r) => r.json()).then((j: { items?: Info[] }) => new Map((j.items ?? []).map((i) => [i.href, i]))).catch(() => { books.delete(l); return new Map<string, Info>(); })); return books.get(l)!; };

export function HoldMenu() {
  const on = useFeature("holdMenu"), [hit, setHit] = useState<Hit | null>(null);
  useEffect(() => {
    if (!on) return;
    let id = 0, x = 0, y = 0, block = false, a: HTMLAnchorElement | null = null;
    const stop = () => { clearTimeout(id); if (a) a.style.removeProperty("scale"); a = null; };
    const free = () => document.documentElement.removeAttribute("data-held");
    // Only a scroll of what is under the finger stops it: the small rows that move by themselves do not count.
    const scroll = (e: Event) => { if (a && (e.target === document || (e.target as Element).contains?.(a))) stop(); };
    const down = (e: PointerEvent) => {
      stop(); block = false; free();
      if (e.pointerType === "mouse" || !e.isPrimary) return;
      const el = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null; if (!el || el.origin !== location.origin || el.closest("dialog,[data-nohold]")) return;
      const p = el.pathname.replace(/^\/(pl|en|it)(?=\/)/, ""), ref = p.replace(/^\/hovapp(?=\/)/, ""); if (!THING.test(ref)) return;
      a = el; x = e.clientX; y = e.clientY;
      id = window.setTimeout(() => {
        const im = el.querySelector("img"), title = (el.getAttribute("aria-label") || el.querySelector("h1,h2,h3,h4,.font-display")?.textContent || im?.alt || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 90);
        block = true; document.documentElement.setAttribute("data-held", ""); stop(); try { navigator.vibrate?.(12); } catch { /* not there */ }
        track("hold.open"); setHit({ href: p, ref, title, img: im?.currentSrc || undefined });
      }, 480);
    };
    const move = (e: PointerEvent) => { if (a && Math.hypot(e.clientX - x, e.clientY - y) > 9) stop(); };
    // The click that comes when the finger goes up, and the browser's own menu for links, would cover this one.
    const click = (e: MouseEvent) => { if (block) { e.preventDefault(); e.stopImmediatePropagation(); block = false; free(); } };
    const menu = (e: Event) => { if (a || block) e.preventDefault(); };
    addEventListener("pointerdown", down, { passive: true }); addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", stop); addEventListener("pointercancel", stop); addEventListener("scroll", scroll, { passive: true, capture: true }); addEventListener("click", click, true); addEventListener("contextmenu", menu);
    document.documentElement.setAttribute("data-hold", "");
    return () => { stop(); removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", stop); removeEventListener("pointercancel", stop); removeEventListener("scroll", scroll, true); removeEventListener("click", click, true); removeEventListener("contextmenu", menu); document.documentElement.removeAttribute("data-hold"); };
  }, [on]);
  return hit ? <Menu key={hit.href} hit={hit} onClose={() => setHit(null)} /> : null;
}

function Menu({ hit, onClose }: { hit: Hit; onClose: () => void }) {
  const t = useTranslations("HoldMenu"), locale = useLocale(), router = useRouter(), { user } = useAuth(), dlg = useRef<HTMLDialogElement>(null);
  const kind = hit.ref.startsWith("/shop/") ? "piece" : hit.ref.startsWith("/journal/") ? "article" : /^\/tarot\/\d+$/.test(hit.ref) ? "card" : null, last = decodeURIComponent(hit.ref.split("/").pop()!);
  const art = useKept("article"), card = useKept("card"), notesOn = useFeature("privateNotes"), savedOn = useFeature("savedAll"), notes = useNotes(), at = noteRef(hit.ref), note = notes.of(at);
  const [info, setInfo] = useState<Info | null | undefined>(undefined), [piece, setPiece] = useState<{ id: string; on: boolean } | null>(null), [write, setWrite] = useState(false), [said, setSaid] = useState("");
  useEffect(() => { const d = dlg.current; if (d && !d.open) d.showModal(); }, []);
  useEffect(() => { let live = true; void book(locale).then((b) => { if (live) setInfo(b.get(hit.ref) ?? null); }); return () => { live = false; }; }, [locale, hit.ref]);
  useEffect(() => {
    if (kind !== "piece" || !user) return; let live = true; const sb = supabaseBrowser();
    void (async () => { const { data } = await sb.from("products").select("id").eq("slug", last).maybeSingle(); if (!data) return; const { data: w } = await sb.from("wishlist").select("product_id").eq("product_id", data.id).eq("user_id", user.id).maybeSingle(); if (live) setPiece({ id: data.id, on: !!w }); })();
    return () => { live = false; };
  }, [kind, user, last]);
  const title = info?.title || hit.title || t("thing"), image = info?.image || hit.img, kept = kind === "piece" ? !!piece?.on : kind === "article" ? art.has(last) : card.has(last);
  const save = async () => {
    if (kind === "article") return void art.toggle(last, {}); if (kind === "card") return void card.toggle(last, {});
    if (!user) return router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
    if (!piece) return; const sb = supabaseBrowser(), was = piece.on; setPiece({ ...piece, on: !was });
    const { error } = was ? await sb.from("wishlist").delete().eq("product_id", piece.id).eq("user_id", user.id) : await sb.from("wishlist").insert({ product_id: piece.id, user_id: user.id }); if (error) setPiece({ ...piece, on: was });
  };
  const send = async () => { const url = `${location.origin}/${locale}${hit.ref}`; try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); setSaid(t("copied")); } } catch { /* closed by her */ } };
  const row = (icon: IconName | null, text: string, run: () => void, on?: boolean) => <button type="button" aria-pressed={on} onClick={run} className="flex min-h-15 w-full items-center gap-4 border-t border-white/12 text-left text-[17.5px] transition-colors active:bg-white/[0.06]"><span className={cn("grid w-6 shrink-0 place-items-center", on ? "text-[#E3C98F]" : "text-[#C9A46A]")}>{icon ? <Icon name={icon} className="h-5 w-5" /> : <Ribbon on={on} />}</span>{text}</button>;
  return (
    <dialog ref={dlg} onClose={onClose} onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }} aria-label={title} className="m-0 mx-auto mt-auto w-full max-w-[520px] animate-[hov-sheet-up_.28s_cubic-bezier(.2,.8,.2,1)] rounded-t-[26px] border border-b-0 border-white/15 bg-[#17101A] p-0 text-[#F5EEE1] backdrop:bg-black/60 motion-reduce:animate-none">
      <div className="max-h-[86dvh] overflow-y-auto overscroll-contain p-6 pb-[calc(1.2rem+env(safe-area-inset-bottom))]">
        <div className="flex gap-4.5">
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="h-32 w-24 shrink-0 rounded-[12px] object-cover object-top" />)}
          <div className="min-w-0 flex-1 pt-1"><p className="font-display text-[25px] leading-[1.08] break-words">{title}</p>{info?.sub && <p className="mt-2 text-[15.5px] opacity-70">{info.sub}</p>}</div>
        </div>
        {info?.text && info.text !== info.sub && <p className="mt-5 text-[16.5px] leading-relaxed opacity-90">{info.text}</p>}
        <div className="mt-5">
          {row("arrow", t("open"), () => { dlg.current?.close(); router.push(hit.href); })}
          {kind && savedOn && row(kind === "piece" ? "heart" : null, t(kept ? "saved" : "save"), () => void save(), kept)}
          {row("external", said || t("send"), () => void send())}
          {notesOn && at && (write ? <div className="border-t border-white/12 pt-5 pb-3"><NoteForm at={at} title={title} start={note?.data.x} dark onDone={() => setWrite(false)} /></div> : <>{row("edit", t(note ? "noteEdit" : "note"), () => setWrite(true), !!note)}{note && <p className="pb-4 pl-10 text-[16px] leading-relaxed whitespace-pre-wrap opacity-80 [overflow-wrap:anywhere]">{note.data.x}</p>}</>)}
          {row("close", t("close"), () => dlg.current?.close())}
        </div>
      </div>
    </dialog>
  );
}

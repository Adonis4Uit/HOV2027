"use client";
/** H42 (N102): the pieces, the texts and the documents of a member, for the search inside her account. The rest (readings, notes, numbers) comes from lib/my-found.ts. Only her own rows. */
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { type PieceI18n, pieceText } from "@/lib/piece-i18n";
import type { IconName } from "@/components/icons/Icon";

export type MineKind = "bought" | "wish" | "closet" | "order" | "reading" | "report";
export type Mine = { key: string; k: MineKind; title: string; more: string; href: string; image?: string | null; at: string };
export const MINE_ICON: Record<MineKind, IconName> = { bought: "bag", wish: "heart", closet: "shop", order: "orders", reading: "reading", report: "journal" };
type Any = Record<string, unknown>;
const s = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").join(" ") : typeof v === "string" || typeof v === "number" ? String(v) : "");
const text = (v: unknown) => s(v).replace(/^@(img|c|k|t) .*$/gm, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/[#*_>|]+/g, " ").replace(/\s+/g, " ").trim();
/** A piece keeps its words in the three languages: she may look for it in any of them. */
const words = (v: unknown): string => (v && typeof v === "object" ? Object.values(v as Any).map((x) => (x && typeof x === "object" ? words(x) : s(x))).join(" ") : s(v));

export function useMine(uid: string | null, locale: string) {
  const [list, setList] = useState<Mine[] | null>(null);
  useEffect(() => {
    if (!uid) return setList([]);
    let off = false;
    const any = (t: string) => supabaseBrowser().from(t as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>, rows = (r: { data: unknown }) => (r.data as Any[] | null) ?? [];
    const name = (p: Any | null | undefined, or: unknown) => (p ? pieceText("title", s(p.title), p.i18n as PieceI18n | null, locale as "it") : "") || s(or);
    void Promise.all([
      any("orders").select("id, number, status, created_at, order_items(id, slug, title, image, products(title, i18n, category, fabric, color))").eq("user_id", uid).order("created_at", { ascending: false }).limit(200),
      any("wishlist").select("created_at, products(slug, title, i18n, category, fabric, color, images)").eq("user_id", uid).limit(300),
      any("closet_items").select("id, name, type, fabric, colors, thumb, created_at").eq("user_id", uid).limit(500),
      any("readings").select("id, number, kind, status, body, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(60),
      any("gen_orders").select("id, title, body, created_at").eq("user_id", uid).eq("status", "ready").order("created_at", { ascending: false }).limit(60),
    ]).then(([o, w, c, r, g]) => {
      if (off) return;
      setList([
        ...rows(o).flatMap((x): Mine[] => { const items = (x.order_items as Any[] | null) ?? [], paid = ["paid", "shipped", "delivered"].includes(s(x.status)); return [
          { key: `o:${s(x.id)}`, k: "order", title: `#${s(x.number)}`, more: items.map((i) => name(i.products as Any, i.title)).join(", "), href: `/account/orders#o-${s(x.number)}`, at: s(x.created_at) },
          ...(paid ? items.map((i): Mine => { const p = i.products as Any | null; return { key: `i:${s(i.id)}`, k: "bought", title: name(p, i.title), more: `${s(p?.fabric)} ${s(p?.color)} ${words(p?.i18n)}`, href: i.slug ? `/shop/${s(i.slug)}` : `/account/orders#o-${s(x.number)}`, image: s(i.image) || null, at: s(x.created_at) }; }) : [])]; }),
        ...rows(w).flatMap((x): Mine[] => { const p = x.products as Any | null; return p ? [{ key: `w:${s(p.slug)}`, k: "wish", title: name(p, p.title), more: `${s(p.fabric)} ${s(p.color)} ${words(p.i18n)}`, href: `/shop/${s(p.slug)}`, image: ((p.images as string[] | null) ?? [])[0] ?? null, at: s(x.created_at) }] : []; }),
        ...rows(c).map((x): Mine => ({ key: `c:${s(x.id)}`, k: "closet", title: s(x.name), more: `${s(x.type)} ${s(x.fabric)}`, href: "/account/closet", image: s(x.thumb) || null, at: s(x.created_at) })),
        ...rows(g).map((x): Mine => ({ key: `g:${s(x.id)}`, k: "report", title: s(x.title), more: text(x.body), href: `/account/reports/${s(x.id)}`, at: s(x.created_at) })),
        ...rows(r).map((x): Mine => ({ key: `r:${s(x.id)}`, k: "reading", title: s(x.kind), more: `#${s(x.number)} ${text(x.body)}`, href: s(x.status) === "paid" ? `/readings/view/${s(x.id)}` : "/account/readings", at: s(x.created_at) })),
      ]);
    }).catch(() => { if (!off) setList([]); });
    return () => { off = true; };
  }, [uid, locale]);
  return list;
}

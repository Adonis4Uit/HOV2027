"use client";
// Everything of one year of a member, for the pictures of the year (idea 33) and for the book of the year (idea 35). Only her own rows; a visitor has what
// she kept on this device.
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import type { Seen } from "@/components/mine/NumberDiary";
import type { Reading } from "@/components/mine/KeepReading";
import type { Laid } from "@/components/mine/kit";
import { type Item, useItems } from "@/lib/my-items";
import { productImage } from "@/lib/media";
import { SEASON_PALETTE, type Season } from "@/lib/season";
import { supabaseBrowser } from "@/lib/supabase/client";

export type YearPiece = { slug: string; title: string; img: string | null; bought?: boolean };
export type YearNote = { day: string; card: number; mood: number | null; note: string | null };
type Rows = { daily: { day: string; card: number }[]; notes: YearNote[]; paid: { kind: string; at: string }[]; reports: { title: string; at: string }[]; pieces: YearPiece[]; scan: { name: string; colours: string[] } | null };
export type MyYear = Rows & { readings: Item<Reading>[]; spreads: Item<{ cards: Laid[]; note?: string }>[]; numbers: Item<Seen>[]; /** The card met most often, with how many times, and the two after it. */ top: { n: number; times: number }[]; number: { n: string; times: number } | null; empty: boolean };
const NONE: Rows = { daily: [], notes: [], paid: [], reports: [], pieces: [], scan: null };
const src = (v: ReturnType<typeof productImage>) => (typeof v === "string" ? v : (v?.src ?? null));

async function read(uid: string, y: number): Promise<Rows> {
  const sb = supabaseBrowser(), a = `${y}-01-01`, b = `${y + 1}-01-01`;
  const [daily, notes, paid, reports, orders, wish, scan] = await Promise.all([
    sb.from("app_daily_cards").select("day, card").eq("user_id", uid).gte("day", a).lt("day", b).order("day").limit(400),
    sb.from("card_diary").select("day, card, mood, note").eq("user_id", uid).gte("day", a).lt("day", b).order("day").limit(400),
    sb.from("readings").select("kind, created_at").eq("user_id", uid).eq("status", "paid").gte("created_at", a).lt("created_at", b).order("created_at").limit(100),
    sb.from("gen_orders").select("title, created_at").eq("user_id", uid).eq("status", "ready").gte("created_at", a).lt("created_at", b).order("created_at").limit(100),
    sb.from("orders").select("order_items(slug, title, image)").eq("user_id", uid).in("status", ["paid", "shipped", "delivered"]).gte("created_at", a).lt("created_at", b).order("created_at", { ascending: false }).limit(50),
    sb.from("wishlist").select("products(slug, title, images)").gte("created_at", a).lt("created_at", b).order("created_at", { ascending: false }).limit(30),
    sb.from("app_saves").select("title, data").eq("user_id", uid).eq("kind", "selfscan").gte("created_at", a).lt("created_at", b).order("created_at", { ascending: false }).limit(1),
  ]);
  const got = new Map<string, YearPiece>();
  for (const o of (orders.data ?? []) as unknown as { order_items: { slug: string | null; title: string; image: string | null }[] }[]) for (const i of o.order_items) if (i.slug) got.set(i.slug, { slug: i.slug, title: i.title, img: src(productImage({ slug: i.slug, images: i.image ? [i.image] : undefined })), bought: true });
  for (const w of (wish.data ?? []) as unknown as { products: { slug: string; title: string; images: string[] | null } | null }[]) if (w.products && !got.has(w.products.slug)) got.set(w.products.slug, { slug: w.products.slug, title: w.products.title, img: src(productImage({ slug: w.products.slug, images: w.products.images ?? undefined })) });
  const s = (scan.data as unknown as { title: string; data: { season?: Season } }[] | null)?.[0], pal = s?.data?.season ? SEASON_PALETTE[s.data.season]?.colors : undefined;
  return {
    daily: (daily.data ?? []) as Rows["daily"], notes: (notes.data ?? []) as Rows["notes"], pieces: [...got.values()],
    paid: ((paid.data ?? []) as { kind: string; created_at: string }[]).map((r) => ({ kind: r.kind, at: r.created_at })), reports: ((reports.data ?? []) as { title: string | null; created_at: string }[]).map((r) => ({ title: r.title ?? "", at: r.created_at })),
    scan: s && pal ? { name: s.title, colours: pal.filter((c) => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 6) } : null,
  };
}

export function useMyYear(year: number): MyYear | null {
  const { user, loading } = useAuth(), uid = user?.id ?? null, reading = useItems<Reading>("reading"), season = useItems<{ cards: Laid[]; note?: string }>("season"), number = useItems<Seen>("number");
  const [got, setGot] = useState<{ id: string; r: Rows } | null>(null), id = `${uid}|${year}`;
  useEffect(() => {
    if (loading) return;
    if (!uid) return setGot({ id, r: NONE });
    let live = true;
    void read(uid, year).catch(() => NONE).then((r) => { if (live) setGot({ id, r }); });
    return () => { live = false; };
  }, [uid, loading, year, id]);
  return useMemo(() => {
    if (!got || got.id !== id || !reading.items || !season.items || !number.items) return null;
    const of = <T,>(l: Item<T>[]) => l.filter((x) => x.at.startsWith(String(year))).reverse(), readings = of(reading.items), numbers = of(number.items), spreads = season.items.filter((x) => x.ref.startsWith(`${year}-`)).sort((a, b) => a.ref.localeCompare(b.ref));
    const m = new Map<number, number>(), add = (n: number) => { if (n > 0) m.set(n, (m.get(n) ?? 0) + 1); }, days = new Map<string, number>();
    got.r.daily.forEach((d) => days.set(d.day, d.card)); got.r.notes.forEach((d) => days.set(d.day, d.card)); days.forEach(add);
    readings.forEach((r) => r.data.cards.forEach((c) => add(c.n))); spreads.forEach((r) => r.data.cards.forEach((c) => add(c.n)));
    const nm = new Map<string, number>(); numbers.forEach((x) => nm.set(x.data.n, (nm.get(x.data.n) ?? 0) + 1));
    const top = [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 3).map(([n, times]) => ({ n, times })), best = [...nm].sort((a, b) => b[1] - a[1])[0];
    return { ...got.r, readings, spreads, numbers, top, number: best ? { n: best[0], times: best[1] } : null, empty: !m.size && !numbers.length && !got.r.pieces.length && !got.r.paid.length && !got.r.reports.length };
  }, [got, id, year, reading.items, season.items, number.items]);
}

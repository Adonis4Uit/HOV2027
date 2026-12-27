"use client";
// G45 (switch «cardPhotos»): one photograph of hers for a card. The file lives in the private bucket `memories` (`<user>/<card>-<time>.webp`): only its owner
// can read it, through a link that lasts an hour. The row (member_items, kind «cardphoto», ref = number of the card) keeps where it is, a line and the day.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useItems } from "@/lib/my-items";
import { shrinkImage } from "@/lib/shrink-image";
import { supabaseBrowser } from "@/lib/supabase/client";

export type CardPhoto = { p: string; x?: string; d?: string };
const HOUR = 3_600_000, links = new Map<string, { u: string; till: number }>(), box = () => supabaseBrowser().storage.from("memories");

export function useCardPhotos() {
  const { user } = useAuth(), { items, put, drop, signed } = useItems<CardPhoto>("cardphoto"), [, turn] = useState(0);
  const mine = useMemo(() => new Map((items ?? []).map((i) => [Number(i.ref), i.data] as const).filter(([n, d]) => n >= 1 && n <= 78 && typeof d.p === "string")), [items]);
  useEffect(() => {
    const want = [...mine.values()].map((d) => d.p).filter((p) => !(links.get(p)?.till! > Date.now())); if (!signed || !want.length) return;
    let on = true;
    void box().createSignedUrls(want, 3600).then(({ data }) => { for (const r of data ?? []) if (r.path && r.signedUrl) links.set(r.path, { u: r.signedUrl, till: Date.now() + HOUR * 0.9 }); if (on) turn((x) => x + 1); }, () => {});
    return () => { on = false; };
  }, [mine, signed]);
  const add = useCallback(async (n: number, f: File, x: string, d: string) => {
    if (!user) return false;
    const small = await shrinkImage(f, 1600, 0.86); if (small.size > 3_900_000 || !/^image\/(webp|jpeg|png)$/.test(small.type)) return false;
    const p = `${user.id}/${n}-${Date.now()}.${small.type === "image/png" ? "png" : small.type === "image/jpeg" ? "jpg" : "webp"}`, old = mine.get(n)?.p;
    const { error } = await box().upload(p, small, { contentType: small.type, cacheControl: "3600" }); if (error) return false;
    links.set(p, { u: URL.createObjectURL(small), till: Date.now() + HOUR });
    const ok = await put(String(n), { p, ...(x.trim() ? { x: x.trim().slice(0, 240) } : {}), ...(d ? { d } : {}) }, new Date().toISOString());
    void box().remove([ok ? old : p].filter((v): v is string => !!v)); return ok;
  }, [user, mine, put]);
  const write = useCallback((n: number, x: string, d: string) => { const c = mine.get(n); return c ? put(String(n), { p: c.p, ...(x.trim() ? { x: x.trim().slice(0, 240) } : {}), ...(d ? { d } : {}) }) : Promise.resolve(false); }, [mine, put]);
  const remove = useCallback(async (n: number) => { const c = mine.get(n); if (!c) return; await drop(String(n)); void box().remove([c.p]); }, [mine, drop]);
  return { ready: items !== null, signed, mine, src: (n: number) => { const p = mine.get(n)?.p; return p ? links.get(p)?.u : undefined; }, add, write, remove };
}
/** Everything goes (privacy centre, account closed). */
export async function dropCardPhotos(uid: string) {
  const { data } = await box().list(uid, { limit: 500 }); if (data?.length) await box().remove(data.map((f) => `${uid}/${f.name}`));
}

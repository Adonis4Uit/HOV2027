"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "./supabase/client";

/** G10 (N96): the sentences this reader writes most often at the live table, counted by the database; `thanks` = times a client said «clear». */
export type Often = { id: number; body: string; lang: string | null; uses: number; thanks: number; pinned: boolean; hidden: boolean };
export async function oftenList(all = false): Promise<Often[]> {
  const q = supabaseBrowser().from("reader_phrases" as never).select("id, body, lang, uses, thanks, pinned, hidden").order("pinned", { ascending: false }).order("thanks", { ascending: false }).order("uses", { ascending: false }).limit(all ? 200 : 60);
  const { data } = await (all ? q : q.eq("hidden", false).or("uses.gte.2,thanks.gte.1,pinned.eq.true"));
  return (data as unknown as Often[] | null) ?? [];
}
export function useOften(on = true) { const [x, set] = useState<Often[]>([]); useEffect(() => { if (!on) return; let off = false; void oftenList().then((r) => { if (!off) set(r); }); return () => { off = true; }; }, [on]); return x; }

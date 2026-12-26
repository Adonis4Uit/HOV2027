"use client";
/**
 * Photos read by an AI that sees images (Supabase Edge Function `hov-vision`, NanoGPT behind it).
 * The photo is reduced to ~1024 px, sent once and never stored; if the AI is off, over its daily limit
 * or slow, the callers keep the reading made on the phone. Settings: Admin › HOV APP › AI vision.
 */
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

export type VisionGarment = {
  is_garment: boolean;
  type?: string;
  category?: string;
  colors?: { hex: string; name: string; share: number }[];
  pattern?: string;
  material?: string;
  style?: string;
  era?: string;
  fit?: string;
  details?: string[];
  pairs_with?: string[];
  care?: string;
  summary?: string;
};
export type VisionFace = {
  face_found: boolean;
  photo_ok?: boolean;
  issues?: string[];
  skin_hex?: string | null;
  hair_hex?: string | null;
  eyes_hex?: string | null;
  undertone?: "warm" | "cool" | "neutral";
  contrast?: "low" | "medium" | "high";
  season?: "spring" | "summer" | "autumn" | "winter";
  nuance?: "light" | "true" | "bright" | "soft" | "deep";
  face_shape?: "oval" | "round" | "square" | "oblong" | "heart" | "diamond";
  confidence?: number;
  notes?: string;
};
export type VisionAnswer<T> = { ok: true; model: string; minConf: number; data: T; ms?: number; tokensIn?: number | null; tokensOut?: number | null; cost?: number | null; raw?: string } | { ok: false; error: string; tried?: string[] };

/** A JPEG data URL of the image or canvas, longest side at most `max` px. */
export function toDataUrl(src: HTMLImageElement | HTMLCanvasElement, max = 1024): string {
  const w = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
  const h = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  const k = Math.min(1, max / Math.max(w, h, 1));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  c.getContext("2d")?.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

export type VisionVenus = { sign: string; score: number; why?: string };
/** Staff test kinds: a full outfit, one piece and its Venus signs, a free question (text answer). */
export type VisionKind = "garment" | "face" | "outfit" | "venus" | "ask" | "tarot";
export async function askVision<T = VisionGarment | VisionFace>(kind: VisionKind, image: string, lang: string, opts: { use?: "wardrobe" | "site"; timeoutMs?: number; model?: string; question?: string; /** E37: how many cards the spread has, and in which reading room. */ count?: number; room?: string } = {}): Promise<VisionAnswer<T>> {
  const timeoutMs = opts.timeoutMs ?? 95_000;
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const { data } = await supabaseBrowser().auth.getSession().catch(() => ({ data: { session: null } }));
    const tok = data.session?.access_token;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-vision`, {
      method: "POST",
      signal: ctl.signal,
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
      body: JSON.stringify({ kind, image, lang, use: opts.use, model: opts.model, question: opts.question, count: opts.count, room: opts.room, admin: /\/(admin|aistudio)/.test(location.pathname) || undefined, where: location.pathname.includes("/hovapp") ? "app" : "site" }),
    });
    const j = await r.json().catch(() => null);
    if (j?.ok && j.data) return { ok: true, model: String(j.model ?? ""), minConf: Number(j.minConf ?? 0.55), data: j.data as T, ms: j.ms, tokensIn: j.tokensIn, tokensOut: j.tokensOut, cost: j.cost, raw: j.raw };
    return { ok: false, error: String(j?.error ?? `http${r.status}`), tried: Array.isArray(j?.tried) ? j.tried : undefined };
  } catch {
    return { ok: false, error: "net" };
  } finally {
    window.clearTimeout(timer);
  }
}

/** Admin operations of the function: "status" (staff: secrets set, spend) and "models" (catalogue of each provider). */
export async function visionOp<T = Record<string, unknown>>(op: "status" | "models"): Promise<T | null> {
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const tok = data.session?.access_token;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-vision`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
      body: JSON.stringify({ op }),
    });
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

"use client";
/**
 * AI library: photos uploaded in chats and studios (saved next to the generated images, table ai_images kind=upload)
 * and the prompt archive (table ai_prompts, staff only by RLS). Used by AI Venus Mini and AI Venus Studio.
 */
import { supabaseBrowser } from "@/lib/supabase/client";
import { promptPrivOn, vaultExtra } from "@/lib/ai-vault";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import type { AiImg } from "@/lib/ai-client";

export type LibKind = "gen" | "upload" | "edit";
export type LibImg = AiImg & { kind?: LibKind; source?: string | null; tags?: string[]; cost_usd?: number | null; est_usd?: number | null };

async function fn<T>(body: unknown, ms = 60_000): Promise<T | { ok: false; error: string }> {
  const ctl = new AbortController();
  const tm = window.setTimeout(() => ctl.abort(), ms);
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const tok = data.session?.access_token;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-ai`, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify({ ...(body as object), ...vaultExtra(body) }) });
    return ((await r.json().catch(() => null)) ?? { ok: false, error: `http${r.status}` }) as T;
  } catch {
    return { ok: false, error: "net" };
  } finally {
    window.clearTimeout(tm);
  }
}

/** Saves a photo (data URL) in the library. Same photo in the same session is saved once. */
const seen = new Map<string, Promise<LibImg | null>>();
export function libUpload(data: string, o: { source?: string; album?: string; name?: string } = {}): Promise<LibImg | null> {
  const key = `${data.length}:${data.slice(-80)}`;
  const had = seen.get(key);
  if (had) return had;
  const p = fn<{ ok: boolean; url?: string; path?: string; id?: string | null }>({ op: "upload", data, ...o }).then((r) =>
    r.ok && "url" in r && r.url ? ({ id: r.id ?? null, url: r.url, path: r.path ?? "", kind: "upload", source: o.source ?? null } as LibImg) : null,
  );
  seen.set(key, p);
  return p;
}

export const libList = (o: { q?: string; fav?: boolean; album?: string; kind?: LibKind | ""; source?: string; limit?: number } = {}) =>
  fn<{ ok: boolean; images?: LibImg[] }>({ op: "gallery", ...o, kind: o.kind || undefined }, 30_000).then((r) => ("images" in r && r.images ? r.images : []));

export const libUpdate = (id: string, patch: { favorite?: boolean; album?: string; nsfw?: boolean; tags?: string[] }) => fn<{ ok: boolean }>({ op: "imgUpdate", id, ...patch }, 20_000);

/* ---------------- prompt archive ---------------- */

export type PromptKind = "image" | "text" | "video" | "chat" | "vision";
export type PromptRef = { id?: string | null; url: string };
export type PromptVer = { prompt: string; negative?: string; at: string };
export type Prompt = {
  id: string;
  title: string;
  prompt: string;
  negative: string;
  kind: PromptKind;
  model: string;
  params: Record<string, unknown>;
  tags: string[];
  collection: string;
  favorite: boolean;
  private?: boolean;
  rating: number | null;
  notes: string;
  refs: PromptRef[];
  results: PromptRef[];
  versions: PromptVer[];
  uses: number;
  source: string;
  created_at: string;
  updated_at: string;
};
export type PromptIn = Partial<Omit<Prompt, "id" | "created_at" | "updated_at">> & { prompt: string };

const T = "ai_prompts";
const db = () => supabaseBrowser().from(T);

export async function promptList(): Promise<Prompt[]> {
  const { data, error } = await db().select("*").order("updated_at", { ascending: false }).limit(1000);
  if (error) throw new Error(error.message);
  return (data ?? []) as Prompt[];
}

/** Title from the first words of a prompt. */
export const titleOf = (p: string) => p.replace(/\s+/g, " ").trim().split(" ").slice(0, 8).join(" ").slice(0, 70);

export async function promptSave(p: PromptIn & { id?: string }): Promise<Prompt> {
  try {
    return await promptSave0(p);
  } catch (e) {
    // Database without the «private» column yet: save it as before.
    if ("private" in p && /private/i.test(String((e as Error).message))) { const { private: _, ...rest } = p; return promptSave0(rest); }
    throw e;
  }
}
async function promptSave0(p: PromptIn & { id?: string }): Promise<Prompt> {
  const row = { ...p, title: (p.title ?? "").trim() || titleOf(p.prompt), updated_at: new Date().toISOString() };
  if (p.id) {
    const { data, error } = await db().update(row).eq("id", p.id).select("*").single();
    if (error) throw new Error(error.message);
    return data as Prompt;
  }
  const { data, error } = await db().insert(row).select("*").single();
  if (error) throw new Error(error.message);
  return data as Prompt;
}

/** Saves a new text as a version: the old text goes into `versions`. */
export async function promptEdit(old: Prompt, patch: Partial<Prompt>): Promise<Prompt> {
  const changed = (patch.prompt !== undefined && patch.prompt !== old.prompt) || (patch.negative !== undefined && patch.negative !== old.negative);
  const versions = changed ? [{ prompt: old.prompt, negative: old.negative, at: old.updated_at }, ...(old.versions ?? [])].slice(0, 30) : old.versions;
  return promptSave({ ...old, ...patch, versions, id: old.id });
}

export async function promptDelete(id: string) {
  const { error } = await db().delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Marks a use; links a new result image to the prompt (max 40). */
export async function promptUsed(p: Prompt, result?: PromptRef) {
  const results = result ? [result, ...(p.results ?? []).filter((r) => r.url !== result.url)].slice(0, 40) : p.results;
  await db().update({ uses: (p.uses ?? 0) + 1, results }).eq("id", p.id);
}

/** Quick save from anywhere (chat, studios, lab). Same text of the same kind is updated, not doubled. */
export async function promptQuick(p0: PromptIn): Promise<Prompt> {
  // «Private» or «Prompt» switch on (next to «Create»): the prompt goes to the private prompt vault.
  const p: PromptIn = promptPrivOn() && p0.private === undefined ? { ...p0, private: true } : p0;
  const { data } = await db().select("*").eq("prompt", p.prompt).eq("kind", p.kind ?? "image").limit(1);
  const old = (data?.[0] as Prompt | undefined) ?? null;
  if (old) {
    const refs = [...(old.refs ?? []), ...(p.refs ?? [])].filter((r, i, a) => a.findIndex((x) => x.url === r.url) === i).slice(0, 12);
    const results = [...(p.results ?? []), ...(old.results ?? [])].filter((r, i, a) => a.findIndex((x) => x.url === r.url) === i).slice(0, 40);
    return promptSave({ ...old, refs, results, model: p.model || old.model, params: { ...old.params, ...(p.params ?? {}) }, id: old.id, ...(p.private ? { private: true } : {}) });
  }
  return promptSave(p);
}

/* ---------------- open the picker / the vault from anywhere ---------------- */

export type PickOpts = { max?: number; title?: string; source?: string };
export const PICK_EVENT = "hov:pick-media";
export function pickMedia(o: PickOpts = {}): Promise<LibImg[]> {
  return new Promise((resolve) => window.dispatchEvent(new CustomEvent(PICK_EVENT, { detail: { ...o, resolve } })));
}
export const PROMPT_EVENT = "hov:pick-prompt";
export function pickPrompt(kind?: PromptKind): Promise<Prompt | null> {
  return new Promise((resolve) => window.dispatchEvent(new CustomEvent(PROMPT_EVENT, { detail: { kind, resolve } })));
}

"use client";
/** Calls to the text AI of the dashboard (Supabase Edge Function `hov-ai`, staff only). */
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import type { AiTask } from "@/lib/ai-settings";

export type AiMsg = { role: "user" | "assistant"; content: string };
export type AiReply = { ok: true; reply: string; model: string; real?: string; steps: { tool: string; args: unknown; ok: boolean }[]; ms: number; tokensIn: number; tokensOut: number; tried?: string[] } | { ok: false; error: string; tried?: string[] };

async function call<T>(body: unknown, timeoutMs = 150_000): Promise<T | { ok: false; error: string }> {
  const ctl = new AbortController();
  const timer = window.setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const tok = data.session?.access_token;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-ai`, {
      method: "POST",
      signal: ctl.signal,
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
      body: JSON.stringify(body),
    });
    return ((await r.json().catch(() => null)) ?? { ok: false, error: `http${r.status}` }) as T;
  } catch {
    return { ok: false, error: "net" };
  } finally {
    window.clearTimeout(timer);
  }
}

export const askAi = (task: AiTask, messages: AiMsg[], lang: string, model?: string) => call<AiReply>({ task, messages, lang, model });
export const aiProviders = () => call<{ ok: boolean; providers?: Record<string, { ready: boolean; nokey: boolean; secret: string }> }>({ op: "providers" }, 20_000);
export const aiModels = (provider: string) => call<{ ok: boolean; models?: string[]; error?: string }>({ op: "models", provider }, 30_000);

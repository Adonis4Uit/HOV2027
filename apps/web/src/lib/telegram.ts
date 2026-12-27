"use client";
// The notices for the team on Telegram (N95): the link between a person and her chat, and the state of the bot. The token lives only in the secrets of the function hov-telegram.
import { supabaseBrowser } from "./supabase/client";

export type TgCfg = { on: boolean; /** Also the name and the question of a client: off unless House of Venus chooses it. */ detail: boolean };
export type TgBot = { on: boolean; ready: boolean; bot: string | null; hooked: boolean; /** There is a token, but Telegram does not know it. */ wrong?: boolean };
export type TgMe = { linked: boolean; name?: string; active?: boolean };

export async function tgBot(): Promise<TgBot | null> {
  const { data, error } = await supabaseBrowser().functions.invoke("hov-telegram", { method: "GET" });
  return error ? null : (data as TgBot);
}
export async function tgMe(): Promise<TgMe> {
  const { data } = await supabaseBrowser().rpc("tg_me" as never);
  return (data as unknown as TgMe | null) ?? { linked: false };
}
/** The address that opens the bot with a code of one use, good for a quarter of an hour. */
export async function tgLink(bot: string, lang: string): Promise<string | null> {
  const { data, error } = await supabaseBrowser().rpc("tg_code" as never, { p_lang: lang } as never);
  return error || !data ? null : `https://t.me/${bot}?start=${String(data)}`;
}
/** true / false = on or paused; null = forget the chat. */
export async function tgSet(on: boolean | null): Promise<TgMe | null> {
  const { data, error } = await supabaseBrowser().rpc("tg_set" as never, { p_on: on } as never);
  return error ? null : (data as unknown as TgMe);
}
export async function tgDo(op: "setup" | "test"): Promise<"ok" | "wait" | "token" | "err"> {
  const { data, error } = await supabaseBrowser().functions.invoke("hov-telegram", { body: { op } });
  if (error) return (error as { context?: { status?: number } }).context?.status === 429 ? "wait" : "err";
  const r = data as { ok?: boolean; error?: string } | null;
  return r?.ok ? "ok" : r?.error === "token" ? "token" : "err";
}

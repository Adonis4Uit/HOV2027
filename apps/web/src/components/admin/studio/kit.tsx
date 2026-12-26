"use client";
import { useLocale } from "next-intl";
import { cn } from "@/lib/cn";
import type { Lang } from "@/lib/tarot";

export type L3 = Record<Lang, string>;
export const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it }), LANGS: Lang[] = ["pl", "en", "it"], LANG_NAME: Record<Lang, L3> = { pl: l("Polski", "Polish", "Polacco"), en: l("Angielski", "English", "Inglese"), it: l("Włoski", "Italian", "Italiano") };
export const useL = () => { const x = useLocale(); return (["pl", "en", "it"].includes(x) ? x : "en") as Lang; };
export const pill = (on: boolean) => cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] leading-tight", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15");
export const field = "mb-1.5 block text-[15px] font-medium";
export const soft = "text-[15px] leading-relaxed text-black/65 dark:text-white/65";
export async function studio<T extends object>(body: Record<string, unknown> | FormData): Promise<({ ok: true } & T) | { ok: false; error: string }> {
  try {
    const r = await fetch("/api/admin/workshop", body instanceof FormData ? { method: "POST", body } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await r.json()) as ({ ok: true } & T) | { ok: false; error: string };
  } catch { return { ok: false, error: "net" }; }
}

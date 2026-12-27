"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useOracle } from "@/components/matrix/OracleProvider";
import { isClassic } from "@/lib/decks";
import { minorClassic, RANKS, SUITS } from "@/lib/minor";
import type { Arcanum, Lang } from "@/lib/tarot";

/** Name, picture, three words, style, shadow, 1 when the picture is the house's own (see /api/minor). */
type Minor = [string, string, string[], string, string, 0 | 1];
const memo: Partial<Record<Lang, Minor[]>> = {}, asking: Partial<Record<Lang, Promise<Minor[] | null>>> = {};
/** One question to the server however many cards ask at the same time. */
const ask = (lang: Lang) => (asking[lang] ??= fetch(`/api/minor?l=${lang}`).then(async (r) => (r.ok ? (memo[lang] = (await r.json()) as Minor[]) : null)).catch(() => null).finally(() => { delete asking[lang]; }));

/** The whole deck: 1–22 the major arcana of the chosen deck, 23–78 the minor ones, read only when somebody asks for them. */
export function useFullDeck(lang: Lang) {
  const { arcanum: major, deck } = useOracle(), old = isClassic(deck);
  const [minor, setMinor] = useState<Minor[] | null>(memo[lang] ?? null);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const load = useCallback(async () => {
    if (memo[lang]) { setMinor(memo[lang]!); return true; }
    const m = await ask(lang);
    if (m && live.current) setMinor(m);
    return !!m;
  }, [lang]);
  const arcanum = (n: number): Arcanum => {
    if (n <= 22) return major(n);
    const i = n - 23, m = minor?.[i], pic = m && old ? minorClassic(SUITS[Math.floor(i / 14)]!, RANKS[i % 14]!, true) : m?.[1] ?? "", same = (x: string) => ({ pl: x, en: x, it: x });
    return { n, numeral: "", image: pic, name: same(m?.[0] ?? "…"), title: same(m?.[0] ?? "…"), full: same(m?.[0] ?? "…"), style: same(m?.[3] ?? ""), shadow: same(m?.[4] ?? ""), keywords: { pl: m?.[2] ?? [], en: m?.[2] ?? [], it: m?.[2] ?? [] } } as unknown as Arcanum;
  };
  /** A 1909 picture: shown whole, it is narrower than the house's cards. */
  const classic = (n: number) => n > 22 && (old || !minor?.[n - 23]?.[5]);
  return { arcanum, classic, load };
}

/** `count` different cards out of `size`, one in four reversed. */
export function drawCards(size: number, count: number): { n: number; rev: boolean }[] {
  const pool = Array.from({ length: size }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j]!, pool[i]!]; }
  return pool.slice(0, count).map((n) => ({ n, rev: Math.random() < 0.25 }));
}

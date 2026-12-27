"use client";
// G50 (switch «monthNew»): on the first of the month three new things, chosen on what she uses, each with «show me». The choice stays the same for the whole month.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { GOLD_BTN, lineOf } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import type { Fresh } from "@/lib/month-new";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";
import { readTrail } from "@/lib/trail";

type Kept = { ids: string[]; seen: string[] };
const ICON: Record<string, IconName> = { tarot: "tarot", numbers: "numerology", matrix: "matrix", venus: "venus", sky: "moon", shop: "shop", read: "journal", house: "star" };
/** The part of the site a counted use belongs to (names of lib/usage-names.ts). */
const USED: [string, RegExp][] = [["tarot", /^(room|spread|fool|yearcards|court|present|season|notebook|memory|live|tarot|buyornot|steps)\b/], ["numbers", /^(n[a-z]+|numbers?|daywhen|address)\b/], ["matrix", /^(m(days|deep|wear|proj|three)|matrix|arcp|plain|side)/], ["venus", /^(mystyle|colour|agenda)/], ["sky", /^(skyline|transit|together|evening|months|monday)/], ["read", /^(level|saved|note)/]];
export const partOf = (k: string) => USED.find(([, r]) => r.test(k))?.[0];

function choose(all: Fresh[], love: Record<string, number>, gone: Set<string>, seed: number): string[] {
  const free = all.filter((x) => !gone.has(x.page)), pool = free.length >= 3 ? free : all, rnd = (i: number) => { const v = Math.sin(seed * 91.7 + i * 47.3) * 43758.5453; return v - Math.floor(v); };
  const ranked = pool.map((x, i) => ({ x, v: Math.min(4, Math.log2(1 + (love[x.topic] ?? 0))) + rnd(i) * 1.6 - i / 90 })).sort((a, b) => b.v - a.v), out: Fresh[] = [];
  // Two of what she likes, the third from another part: a novelty should also open a door.
  for (const { x } of ranked) { if (out.length === 2 && out.every((o) => o.topic === x.topic)) continue; out.push(x); if (out.length === 3) break; }
  return out.map((x) => x.id);
}

export function MonthNew({ all, app }: { all: Fresh[]; app?: boolean }) {
  const t = useTranslations("MonthNew"), fmt = useFormatter(), locale = useLocale(), { user, loading } = useAuth(), { items, put } = useItems<Kept>("monthnew"), line = lineOf(app), [ref, setRef] = useState(""), [pics, setPics] = useState<Map<string, string>>(new Map()), key = app ? `${ref}-app` : ref;
  useEffect(() => { const d = new Date(); setRef(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); }, []);
  useEffect(() => { let on = true; void fetch(`/api/search-index?locale=${locale}`).then((r) => r.json()).then((j: { items?: { href: string; image?: string }[] }) => { if (on) setPics(new Map((j.items ?? []).filter((i) => i.image).map((i) => [i.href, i.image!]))); }).catch(() => {}); return () => { on = false; }; }, [locale]);
  const had = items?.find((i) => i.ref === key)?.data;
  useEffect(() => {
    if (!ref || !items || loading || had) return; let on = true;
    void (async () => {
      const trail = readTrail().map((s) => s.h.split("?")[0]!), love: Record<string, number> = {}, gone = new Set(trail);
      const { data } = user ? await (supabaseBrowser().rpc("my_used" as never) as unknown as Promise<{ data: Record<string, number> | null }>) : { data: null };
      for (const [k, n] of Object.entries(data ?? {})) { const p = partOf(k); if (p) love[p] = (love[p] ?? 0) + Number(n); }
      for (const p of trail) { const x = all.find((a) => a.page === p); if (x) love[x.topic] = (love[x.topic] ?? 0) + 2; }
      if (on) void put(key, { ids: choose(all, love, gone, Number(ref.replace("-", "")) + (user?.id.charCodeAt(0) ?? 0)), seen: [] });
    })();
    return () => { on = false; };
  }, [ref, key, items, loading, had, user, all, put]);
  const three = useMemo(() => (had?.ids ?? []).map((id) => all.find((x) => x.id === id)).filter((x): x is Fresh => !!x), [had, all]), seen = three.filter((x) => had?.seen.includes(x.id)).length;
  const open = (id: string) => { track("month.show"); if (had && !had.seen.includes(id)) void put(key, { ...had, seen: [...had.seen, id] }); };
  return (
    <div>
      <header className="max-w-3xl"><p className="min-h-7 text-[17px] text-gold">{ref && fmt.dateTime(new Date(`${ref}-15T12:00:00`), { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase())}</p><h1 className="mt-2 font-display text-[clamp(2.6rem,8vw,4.8rem)] leading-[0.97] text-balance">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed opacity-85">{t("lead")}</p></header>
      {!three.length ? <div aria-busy={!had} className="mt-12 min-h-64">{had && <p className="text-[17px]">{t("none")}</p>}</div> : <ol className="mt-12 space-y-14 md:mt-16 md:space-y-20">{three.map((x, i) => { const pic = (pics.get(x.page) ?? pics.get(x.site)), ok = had!.seen.includes(x.id); return (
        <li key={x.id} className={cn("grid items-center gap-x-14 gap-y-7 border-t pt-9 md:grid-cols-2 md:border-t-0 md:pt-0", line)}>
          <Link href={x.page} onClick={() => open(x.id)} tabIndex={-1} aria-hidden className={cn("group relative block overflow-hidden rounded-[22px] bg-[radial-gradient(100%_100%_at_70%_10%,#4b2440,#170b14)]", pic || !pics.size ? "aspect-[5/4]" : "aspect-[5/2] md:aspect-[5/4]", i % 2 === 1 && "md:order-2")}>{pic ? <img src={pic} alt="" loading={i ? "lazy" : undefined} className="h-full w-full object-cover transition-transform duration-[1200ms] group-hover:scale-[1.04] motion-reduce:transition-none" /> : <Icon name={ICON[x.topic] ?? "star"} className="absolute inset-0 m-auto h-16 w-16 md:h-24 md:w-24 text-[#E3C98F]" />}</Link>
          <div className="min-w-0"><h2 className="font-display text-[clamp(1.9rem,5vw,3rem)] leading-[1.04] text-balance">{x.t}</h2><p className="mt-4 text-[17.5px] leading-relaxed">{x.x}</p><div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3"><Link href={x.page} onClick={() => open(x.id)} className={GOLD_BTN}>{t("show")}<Icon name="arrow" className="h-4 w-4" /></Link>{ok && <span className="inline-flex items-center gap-2 text-[16px] opacity-75"><Icon name="check" className="h-4 w-4 text-gold" />{t("seen")}</span>}</div></div>
        </li>); })}</ol>}
      {three.length > 0 && <p className={cn("mt-16 max-w-2xl border-t pt-7 text-[17px] leading-relaxed", line)}>{t(seen === three.length ? "all" : "next")}{!app && <> <Link href="/whats-new" className="text-gold underline underline-offset-[6px]">{t("list")}</Link></>}</p>}
    </div>
  );
}

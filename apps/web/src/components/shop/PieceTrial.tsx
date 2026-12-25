"use client";
/** Two versions of a piece (C47): the words or the photo of version B for half of the visitors who said yes to «Statistics». Everyone else sees A. */
import Image from "next/image";
import { useLocale } from "next-intl";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useSiteUi } from "@/components/ui/SiteUi";
import { useConsent } from "@/lib/consent";
import { sayL3 } from "@/lib/l3";
import { supabaseBrowser } from "@/lib/supabase/client";
import { versionOf } from "@/lib/trials";

const none = () => () => undefined;
const bucket = () => { const m = document.cookie.match(/(?:^|;\s*)hov_ab=(\d{1,2})(?:;|$)/); return m ? Number(m[1]) : -1; };
function useTrial(slug: string) {
  const list = useSiteUi().trials, ok = useConsent("analytics"), n = useSyncExternalStore(none, bucket, () => -1), t = list?.find((x) => x.slug === slug);
  return t && ok && n >= 0 ? { t, v: versionOf(t.id, n) } : null;
}
// Each version is counted once per page load for every piece: seen in the window, then opened.
const done = new Set<string>();
const hit = (id: string, v: "a" | "b", goal: boolean) => {
  const k = `${id}${v}${goal}`;
  if (done.has(k) || (goal && !done.has(`${id}${v}false`)) || navigator.webdriver) return;
  done.add(k);
  void supabaseBrowser().rpc("trial_hit" as never, { p_trial: id, p_variant: v, p_goal: goal } as never).then(() => undefined, () => undefined);
};

/** The title of the piece. `count` = in a card: it measures who sees it and who opens it. */
export function TrialTitle({ slug, title, count }: { slug: string; title: string; count?: boolean }) {
  const x = useTrial(slug), locale = useLocale(), box = useRef<HTMLSpanElement>(null), id = x?.t.id, v = x?.v;
  useEffect(() => {
    const el = box.current, card = el?.closest("a");
    if (!count || !id || !v || !el || !card) return;
    const io = new IntersectionObserver((e) => { if (e.some((y) => y.isIntersecting)) { hit(id, v, false); io.disconnect(); } }, { threshold: 0.6 });
    const on = () => { hit(id, v, false); hit(id, v, true); };
    io.observe(card); card.addEventListener("click", on);
    return () => { io.disconnect(); card.removeEventListener("click", on); };
  }, [count, id, v]);
  return <span ref={box}>{x && v === "b" && x.t.kind === "title" ? sayL3(x.t.title, locale) || title : title}</span>;
}
/** The photo of version B, over the one of the card. */
export function TrialPhoto({ slug, className }: { slug: string; className?: string }) {
  const x = useTrial(slug);
  return x && x.v === "b" && x.t.kind === "photo" ? <Image src={x.t.photo} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className={className} /> : null;
}

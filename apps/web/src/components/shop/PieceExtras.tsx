"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBag } from "@/components/bag/BagProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { useRouter } from "@/i18n/navigation";
import type { PieceStory } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { viewerId } from "@/lib/extras";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

type Pulse = { watchers?: number; held?: boolean; mine?: boolean; until?: string | null; reserved?: boolean };
const hm = (iso: string, locale: string) => new Date(iso).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
const left = (iso: string) => Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 1000));

/**
 * Keeps unique pieces aside while they sit in the basket (Admin › Features › "Basket hold"):
 * each piece in the bag is held for some minutes for this browser and released when removed.
 */
export function BagHolds() {
  const on = useFeature("cartHold");
  const { items } = useBag();
  const held = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!on) return;
    const sb = supabaseBrowser();
    const v = viewerId();
    const ids = items.map((i) => i.id).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
    for (const id of ids) if (!held.current.has(id)) void sb.rpc("cart_hold", { p_product: id, p_viewer: v });
    for (const id of held.current) if (!ids.includes(id)) void sb.rpc("cart_release", { p_product: id, p_viewer: v });
    held.current = new Set(ids);
    // Renew every 4 minutes while the bag is open in some tab.
    const t = setInterval(() => ids.forEach((id) => void sb.rpc("cart_hold", { p_product: id, p_viewer: v })), 240_000);
    return () => clearInterval(t);
  }, [on, items]);
  return null;
}

/** "Two people are looking at it", "in someone's basket until 18:40", "kept for you 14:59". */
export function PiecePulse({ productId, from = 1 }: { productId: string; from?: number }) {
  const on = useFeature("cartHold");
  const t = useTranslations("Extras.pulse");
  const locale = useLocale();
  const { has } = useBag();
  const [p, setP] = useState<Pulse>({});
  const [, tick] = useState(0);
  const inBag = has(productId);
  useEffect(() => {
    if (!on) return;
    const sb = supabaseBrowser();
    const v = viewerId();
    const go = () => sb.rpc("piece_pulse", { p_product: productId, p_viewer: v }).then(({ data }) => data && setP(data as Pulse));
    void go();
    const id = setInterval(go, 30_000);
    return () => clearInterval(id);
  }, [on, productId, inBag]);
  useEffect(() => {
    if (!p.mine || !p.until) return;
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [p.mine, p.until]);
  if (!on) return null;
  const line = (icon: "eye" | "bag" | "lock", text: string, strong?: boolean) => (
    <p className={cn("mt-4 flex items-center gap-2.5 rounded-full border px-4 py-2 text-[12px] leading-snug", strong ? "border-plum/40 bg-plum/[0.06] text-plum dark:border-gold/40 dark:text-gold" : "border-hairline text-muted")}>
      <Icon name={icon} className="h-4 w-4 shrink-0" />
      <span className="min-w-0">{text}</span>
    </p>
  );
  if (p.mine && p.until && inBag) {
    const s = left(p.until);
    return line("bag", t("mine", { time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` }), true);
  }
  if (p.held && p.until) return line("lock", t("held", { time: hm(p.until, locale) }), true);
  if ((p.watchers ?? 0) >= from) return line("eye", t("watchers", { n: p.watchers ?? 0 }));
  return null;
}

/** On a sold piece: "tell me when something similar arrives" (same category, same size). */
export function SimilarAlert({ productId, category, size }: { productId: string; category: string; size: string }) {
  const on = useFeature("similarAlert");
  const t = useTranslations("Extras.similar");
  const { user } = useAuth();
  const router = useRouter();
  const [set, setSet] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!user || !on) return;
    supabaseBrowser().from("similar_alerts").select("id").eq("product_id", productId).is("notified_at", null).maybeSingle().then(({ data }) => setSet(!!data));
  }, [user, on, productId]);
  if (!on) return null;
  return (
    <div className="mt-6 rounded-2xl border border-gold/50 bg-gold/[0.06] p-5">
      <p className="flex items-center gap-2 text-[11px] tracking-[0.24em] text-gold uppercase"><Icon name="star" className="h-4 w-4" /> {t("kicker")}</p>
      <p className="mt-2 text-sm leading-relaxed">{set ? t("on") : t("text")}</p>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (!user) return router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
          setBusy(true);
          const sb = supabaseBrowser();
          if (set) await sb.from("similar_alerts").delete().eq("product_id", productId).eq("user_id", user.id);
          else {
            await sb.from("similar_alerts").upsert({ user_id: user.id, product_id: productId, category, size: size || null, notified_at: null }, { onConflict: "user_id,product_id" });
            track("similarAlert");
          }
          setSet(!set);
          setBusy(false);
        }}
        className={cn("mt-4 inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-center text-[10px] leading-snug tracking-[0.2em] uppercase transition-colors", set ? "border border-hairline hover:border-ink" : "bg-ink text-bg hover:bg-plum")}
      >
        <Icon name={set ? "check" : "mail"} className="h-4 w-4 shrink-0" /> {set ? t("off") : t("button")}
      </button>
    </div>
  );
}

/** Before / after: drag the line to compare. */
function BeforeAfter({ before, after, labels }: { before: string; after: string; labels: [string, string] }) {
  const [x, setX] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const move = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (r) setX(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <div
      ref={box}
      className="relative aspect-[4/5] touch-none overflow-hidden select-none"
      onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); move(e.clientX); }}
      onPointerMove={(e) => e.buttons && move(e.clientX)}
    >
      <Image src={after} alt="" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }}>
        <Image src={before} alt="" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
      </div>
      <div className="absolute inset-y-0 w-px bg-white shadow-[0_0_12px_rgba(0,0,0,.5)]" style={{ left: `${x}%` }}>
        <span className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#0C0B0D] shadow-lg">⇆</span>
      </div>
      <span className="absolute top-3 left-3 bg-black/60 px-2 py-1 text-[10px] tracking-[0.2em] text-white uppercase">{labels[0]}</span>
      <span className="absolute top-3 right-3 bg-black/60 px-2 py-1 text-[10px] tracking-[0.2em] text-white uppercase">{labels[1]}</span>
      <NumInput type="range" min={0} max={100} value={Math.round(x)} onChange={(e) => setX(Number(e.target.value))} aria-label={`${labels[0]} / ${labels[1]}`} className="absolute inset-x-0 bottom-0 h-1 w-full opacity-0" />
    </div>
  );
}

/** Story of the piece: provenance, timeline, restorations, before and after. */
export function PieceStoryBlock({ story, title }: { story: PieceStory; title: string }) {
  const on = useFeature("pieceStory");
  const t = useTranslations("Extras.story");
  if (!on) return null;
  const tl = (story.timeline ?? []).filter((x) => x.text?.trim());
  return (
    <section className="mx-auto max-w-[1440px] hov-x pt-24">
      <div className="grid grid-cols-12 gap-x-6 gap-y-10">
        <div className="col-span-12 lg:col-span-5">
          <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("kicker")}</p>
          <h2 className="mt-4 font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-[0.95]">{t("title", { title })}</h2>
          {story.intro?.trim() && <p className="mt-6 text-[15px] leading-relaxed whitespace-pre-line text-muted">{story.intro}</p>}
          {story.restorations?.trim() && (
            <div className="mt-8 border-l border-gold pl-5">
              <p className="text-[11px] tracking-[0.24em] text-muted uppercase">{t("restorations")}</p>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">{story.restorations}</p>
            </div>
          )}
        </div>
        <div className="col-span-12 lg:col-span-6 lg:col-start-7">
          {tl.length > 0 && (
            <ol className="relative space-y-6 border-l border-hairline pl-6">
              {tl.map((x, i) => (
                <li key={i} className="relative" data-reveal="rise">
                  <span className="absolute top-1.5 -left-[29px] h-2.5 w-2.5 rounded-full border border-gold bg-bg" />
                  {x.year && <p className="font-mono text-[11px] tracking-[0.2em] text-gold">{x.year}</p>}
                  <p className="mt-1 text-[15px] leading-relaxed">{x.text}</p>
                </li>
              ))}
            </ol>
          )}
          {story.before && story.after ? (
            <div className={cn(tl.length > 0 && "mt-10")}>
              <BeforeAfter before={story.before} after={story.after} labels={[t("before"), t("after")]} />
              <p className="mt-2 text-xs text-muted">{t("drag")}</p>
            </div>
          ) : (story.before || story.after) ? (
            <div className={cn("relative aspect-[4/5] overflow-hidden", tl.length > 0 && "mt-10")}>
              <Image src={(story.before || story.after)!} alt="" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** 30 seconds from the atelier: a small round player. */
export function VoiceNote({ src }: { src: string }) {
  const on = useFeature("voiceStory");
  const t = useTranslations("Extras.voice");
  const a = useRef<HTMLAudioElement>(null);
  const [play, setPlay] = useState(false);
  const [pct, setPct] = useState(0);
  if (!on) return null;
  return (
    <div className="mt-6 flex items-center gap-4 rounded-full border border-hairline py-2 pr-5 pl-2">
      <button
        type="button"
        aria-label={play ? t("pause") : t("play")}
        onClick={() => {
          const el = a.current;
          if (!el) return;
          if (el.paused) { void el.play(); track("voiceStory"); } else el.pause();
        }}
        className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-bg"
        style={{ background: `conic-gradient(var(--color-gold, #C9A46A) ${pct}%, transparent 0) border-box` }}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink">
          {play ? <span className="flex gap-1"><i className="h-3.5 w-1 bg-bg" /><i className="h-3.5 w-1 bg-bg" /></span> : <span className="ml-0.5 h-0 w-0 border-y-[7px] border-l-[11px] border-y-transparent border-l-bg" />}
        </span>
      </button>
      <div className="min-w-0">
        <p className="text-[11px] tracking-[0.22em] uppercase">{t("title")}</p>
        <p className="text-xs text-muted">{t("text")}</p>
      </div>
      <audio ref={a} src={src} preload="none" onPlay={() => setPlay(true)} onPause={() => setPlay(false)} onEnded={() => { setPlay(false); setPct(0); }} onTimeUpdate={(e) => { const el = e.currentTarget; setPct(el.duration ? (el.currentTime / el.duration) * 100 : 0); }} />
    </div>
  );
}

/** In the bag: a gentle warning when other people are looking at the same piece now, or someone else holds it. */
export function BagPulse({ productId }: { productId: string }) {
  const on = useFeature("cartHold");
  const t = useTranslations("Extras.pulse");
  const tb = useTranslations("Bag");
  const locale = useLocale();
  const [p, setP] = useState<Pulse>({});
  useEffect(() => {
    if (!on || !/^[0-9a-f-]{36}$/i.test(productId)) return;
    const sb = supabaseBrowser();
    const v = viewerId();
    const go = () => sb.rpc("piece_pulse", { p_product: productId, p_viewer: v }).then(({ data }) => data && setP(data as Pulse));
    void go();
    const id = setInterval(go, 45_000);
    return () => clearInterval(id);
  }, [on, productId]);
  if (!on) return null;
  if (p.held && !p.mine && p.until) return <p className="mt-1 flex items-center gap-1.5 text-[11px] text-plum dark:text-gold"><Icon name="lock" className="h-3.5 w-3.5" /> {t("held", { time: hm(p.until, locale) })}</p>;
  if ((p.watchers ?? 0) >= 1) return <p className="mt-1 flex items-center gap-1.5 text-[11px] text-plum dark:text-gold"><Icon name="eye" className="h-3.5 w-3.5" /> {tb("hurry", { n: p.watchers ?? 0 })}</p>;
  return null;
}

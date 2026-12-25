"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { CardSheet } from "@/components/matrix/ArcanaRibbon";
import { TarotReading } from "@/components/matrix/TarotReading";
import { DateNight } from "@/components/venus/DateNight";
import { VenusCompat } from "@/components/venus/VenusCompat";
import { Link } from "@/i18n/navigation";
import { ARCANA, pickLang } from "@/lib/tarot";
import { useAppAccount } from "./useAppAccount";
import { DeepReading } from "./DeepReading";

/** The gold button every paid door of the app uses: credits, or "join" when there is no account. */
function PayBar({ title, text, cost, next, onPay, onCancel }: { title: string; text: string; cost: number; next: string; onPay: () => Promise<string | null>; onCancel?: () => void }) {
  const t = useTranslations("HovApp.unlock");
  const { user } = useAuth();
  const { account } = useAppAccount();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <div className="animate-[hov-rise_.4s_ease_backwards] rounded-3xl border border-[color:var(--app-gold)]/50 bg-[linear-gradient(140deg,rgb(var(--app-tint)/.45),rgb(var(--app-deep)/.75))] p-6 text-[color:var(--app-ink)]">
      <p className="font-display text-2xl leading-tight">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/70">{text}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {user ? (
          <button type="button" disabled={busy} onClick={async () => { setBusy(true); setMsg(""); const e = await onPay(); setBusy(false); if (e) setMsg(e); }} className="h-11 rounded-full bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-6 text-[11px] font-medium tracking-[0.16em] text-[#1A0410] uppercase disabled:opacity-50">{busy ? "…" : t("open", { cost })}</button>
        ) : (
          <Link href={`/hovapp/login?mode=register&next=${encodeURIComponent(next)}`} className="inline-flex h-11 items-center rounded-full bg-[color:var(--app-ink)] px-6 text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase">{t("join")}</Link>
        )}
        <Link href="/hovapp/me#premium" className="inline-flex h-11 items-center rounded-full border border-white/20 px-6 text-[11px] tracking-[0.16em] uppercase">Premium ✦</Link>
        {onCancel && <button type="button" onClick={onCancel} className="h-11 rounded-full px-4 text-[11px] tracking-[0.16em] text-[color:var(--app-ink)]/60 uppercase">{t("cancel")}</button>}
      </div>
      {msg && <p className="mt-3 text-sm text-[color:var(--app-glow)]">{msg} <Link href="/hovapp/me#premium" className="underline">{t("getCredits")}</Link></p>}
      {account && <p className="mt-3 text-[11px] text-[color:var(--app-ink)]/50">{t("balance", { n: account.credits })}</p>}
    </div>
  );
}

/** The house tarot inside the app: one and three cards are free, the five-card spread costs credits each time (free with Premium). */
export function AppTarot({ signs, cost }: { signs: Record<string, string>; cost: number }) {
  const t = useTranslations("HovApp.unlock");
  const lang = pickLang(useLocale());
  const { premium, tester, unlock } = useAppAccount();
  const [open, setOpen] = useState<number | null>(null);
  const [ask, setAsk] = useState(false);
  const answer = useRef<((ok: boolean) => void) | null>(null);
  const N = ARCANA.length;
  const gate = (spread: "one" | "three" | "five") => {
    if (spread !== "five" || premium || tester || cost <= 0) return Promise.resolve(true);
    setAsk(true);
    return new Promise<boolean>((res) => { answer.current = res; });
  };
  const done = (ok: boolean) => { setAsk(false); answer.current?.(ok); answer.current = null; };
  return (
    <>
      <TarotReading signs={signs} gate={gate} onOpen={(a) => setOpen(Math.max(0, ARCANA.findIndex((x) => x.n === a.n)))} after={({ spread, cards, positions }) => (
        <DeepReading key={cards.map((c) => c.n).join("-")} kind="tarot" subject={cards.map((c) => c.title[lang]).join(" · ")} data={{ spread, cards: cards.map((c, i) => ({ position: positions[i] ?? "", card: c.title.en, numeral: c.numeral, style: c.style.en, shadow: c.shadow.en })) }} className="mt-10 text-left" />
      )} />
      {ask && (
        <div className="mt-4">
          <PayBar title={t("tarotTitle")} text={t("tarotText")} cost={cost} next="/hovapp/oracle" onCancel={() => done(false)} onPay={async () => {
            const r = await unlock("tarot", `five:${Date.now()}`);
            if (r.ok) { done(true); return null; }
            return typeof r.cost === "number" ? t("notEnough", { cost: r.cost, have: r.credits ?? 0 }) : t("error");
          }} />
        </div>
      )}
      {open !== null && <CardSheet n={open} lang={lang} onClose={() => setOpen(null)} onMove={(d) => setOpen((o) => (o === null ? o : (o + d + N) % N))} />}
    </>
  );
}

function CoupleStyle({ a, b, signs, cost }: { a: Sign; b: Sign; signs: Record<string, string>; cost: number }) {
  const t = useTranslations("HovApp.unlock");
  const { account, premium, tester, unlock, unlocked } = useAppAccount();
  const [open, setOpen] = useState<string[]>([]);
  const key = [a, b].sort().join("-");
  useEffect(() => {
    if (account) void unlocked("compat").then(setOpen);
  }, [account, unlocked]);
  if (premium || tester || cost <= 0 || open.includes(key)) return (
    <>
      <DateNight a={a} b={b} signs={signs} />
      <DeepReading key={key} kind="compat" subject={`${signs[a] ?? a} × ${signs[b] ?? b}`} data={{ venusA: a, venusB: b }} className="mt-6" />
    </>
  );
  return (
    <PayBar title={t("compatTitle", { a: signs[a]!, b: signs[b]! })} text={t("compatText")} cost={cost} next="/hovapp/venus" onPay={async () => {
      const r = await unlock("compat", key);
      if (r.ok) { setOpen((o) => [...o, key]); return null; }
      return typeof r.cost === "number" ? t("notEnough", { cost: r.cost, have: r.credits ?? 0 }) : t("error");
    }} />
  );
}

/** Venus with Venus in the app: the free verdict, then the couple styling (two evening looks) opened with credits. */
export function AppCompat({ signs, cover, cost }: { signs: Record<string, string>; cover?: string; cost: number }) {
  return <VenusCompat signs={signs} cover={cover} extra={(a, b) => <CoupleStyle a={a} b={b} signs={signs} cost={cost} />} />;
}

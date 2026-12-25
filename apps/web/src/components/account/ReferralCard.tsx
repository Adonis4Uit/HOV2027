"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { myReferral } from "@/lib/actions/shop";

type Ref = Awaited<ReturnType<typeof myReferral>>;

/** Invite friends: a personal code and link, how many came, and the reward codes earned. */
export function ReferralCard() {
  const t = useTranslations("Account.referral");
  const [r, setR] = useState<Ref>(null);
  const [copied, setCopied] = useState("");
  useEffect(() => {
    void myReferral().then(setR);
  }, []);
  if (!r || !r.enabled || !r.code) return null;
  const link = `${location.origin}/?ref=${r.code}`;
  const copy = async (v: string) => {
    try {
      await navigator.clipboard.writeText(v);
      setCopied(v);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      /* clipboard refused */
    }
  };
  return (
    <section className="relative overflow-hidden rounded-2xl border border-gold/50 bg-[#0C0B0D] p-6 text-[#EDE6DA] md:p-8">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,0.35),transparent_70%)]" />
      <p className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-3xl leading-tight md:text-4xl">{t("title", { friend: r.friend_percent ?? 10, owner: r.owner_percent ?? 10 })}</h2>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#EDE6DA]/70">{t("lead", { friend: r.friend_percent ?? 10, owner: r.owner_percent ?? 10 })}</p>
      <div className="relative mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => copy(r.code!)} className="flex h-12 items-center gap-3 border border-[#C9A46A] px-5 font-mono text-lg tracking-[0.12em] transition-colors hover:bg-[#C9A46A] hover:text-[#0C0B0D]">
          {r.code} <span className="text-[11px] tracking-[0.16em] uppercase opacity-70">{copied === r.code ? t("copied") : t("copy")}</span>
        </button>
        <button type="button" onClick={() => copy(link)} className="flex h-12 items-center gap-2 bg-[#EDE6DA] px-5 text-[11px] tracking-[0.22em] text-[#0C0B0D] uppercase hover:bg-[#C9A46A]">
          <Icon name="external" className="h-4 w-4" /> {copied === link ? t("copied") : t("copyLink")}
        </button>
      </div>
      <p className="mt-5 font-mono text-xs text-[#EDE6DA]/55">{t("friends", { n: r.friends ?? 0 })}</p>
      {!!r.rewards?.length && (
        <div className="mt-5 border-t border-white/10 pt-5">
          <p className="text-[11px] tracking-[0.19em] text-[#C9A46A] uppercase">{t("rewards")}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {r.rewards.map((x) => (
              <li key={x.code}>
                <button type="button" disabled={x.used} onClick={() => copy(x.code)} className="border border-white/15 px-3 py-2 font-mono text-xs disabled:line-through disabled:opacity-40">
                  {x.code} · −{x.value}%
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

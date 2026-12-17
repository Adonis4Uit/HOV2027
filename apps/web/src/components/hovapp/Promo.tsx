"use client";
/**
 * Promotions of the HOV APP (Admin › HOV APP › Promotions).
 * PromoRunner (in the app shell): keeps an invite code from `?ref=CODE`, redeems it once the account exists, and asks
 * for the birthday gift once per session. InviteCard (profile): the member's code and link, and a field to enter
 * a friend's code in the first 14 days.
 */
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { inviteCode } from "@/lib/app-promo";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/Notices";
import { useAppConfig } from "./AppConfig";
import { useAppAccount } from "./useAppAccount";

const REF = "hov.app.ref";
const get = (k: string) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } };
const put = (k: string, v: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* blocked */ } };

export function PromoRunner() {
  const { promo } = useAppConfig();
  const { account, refresh, sim } = useAppAccount();
  const toast = useToast();
  const t = useTranslations("HovApp.promo");
  const q = useSearchParams();
  const ref = q?.get("ref") ?? "";
  useEffect(() => { if (/^[0-9a-f]{10}$/i.test(ref)) put(REF, ref.toUpperCase()); }, [ref]);
  const inviteOn = promo.inviteVp > 0 || promo.friendVp > 0;
  useEffect(() => {
    if (!account || sim) return;
    const sb = supabaseBrowser();
    const code = get(REF);
    if (inviteOn && code && code !== inviteCode(account.id)) {
      put(REF, "");
      void sb.rpc("app_invite_redeem", { p_code: code }).then(({ data }) => {
        const r = data as { ok?: boolean; given?: number } | null;
        if (r?.ok) { if (r.given) toast(t("invited", { n: r.given }), "ok"); void refresh(); }
      });
    }
    if (promo.birthdayVp > 0) {
      let done = false;
      try { done = sessionStorage.getItem("hov.app.bday") === account.id; sessionStorage.setItem("hov.app.bday", account.id); } catch { /* blocked */ }
      if (!done) void sb.rpc("app_birthday_gift").then(({ data }) => {
        const r = data as { ok?: boolean; given?: number } | null;
        if (r?.ok && r.given) { toast(t("birthday", { n: r.given }), "ok"); void refresh(); }
      });
    }
  }, [account?.id, sim?.id, inviteOn, promo.birthdayVp]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export function InviteCard() {
  const { promo } = useAppConfig();
  const { account, refresh, sim } = useAppAccount();
  const t = useTranslations("HovApp.promo");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!account || sim || (promo.inviteVp <= 0 && promo.friendVp <= 0)) return null;
  const mine = inviteCode(account.id);
  const link = typeof window !== "undefined" ? `${window.location.origin}/hovapp?ref=${mine}` : `/hovapp?ref=${mine}`;
  const share = async () => {
    const text = t("shareText", { n: promo.friendVp });
    try {
      if (navigator.share) { await navigator.share({ title: "HOV Venus App", text, url: link }); return; }
    } catch { /* cancelled */ }
    try { await navigator.clipboard.writeText(`${text} ${link}`); setMsg(t("copied")); } catch { setMsg(link); }
  };
  const redeem = async () => {
    setBusy(true);
    setMsg("");
    const { data } = await supabaseBrowser().rpc("app_invite_redeem", { p_code: code });
    setBusy(false);
    const r = data as { ok?: boolean; given?: number; error?: string } | null;
    if (r?.ok) { setMsg(t("invited", { n: r.given ?? 0 })); setCode(""); void refresh(); }
    else setMsg(t(`err.${["code", "used", "late", "off"].includes(r?.error ?? "") ? r!.error : "code"}`));
  };
  return (
    <section className="rounded-2xl border border-[color:var(--app-gold)]/30 bg-white/[0.03] p-5">
      <p className="text-[10px] tracking-[0.26em] text-[color:var(--app-gold)] uppercase">{t("title")}</p>
      <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{t("lead", { me: promo.inviteVp, friend: promo.friendVp })}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 font-mono text-base tracking-[0.2em]">{mine}</span>
        <button type="button" onClick={() => void share()} className="min-h-11 rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-4 text-[10px] tracking-[0.18em] text-[#1A0410] uppercase">{t("share")}</button>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void redeem(); }} className="mt-4 flex flex-wrap items-center gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 10))} placeholder={t("enter")} className="h-11 min-w-0 flex-1 basis-40 rounded-xl border border-white/15 bg-transparent px-3 font-mono text-sm tracking-[0.15em]" />
        <button type="submit" disabled={busy || code.length !== 10} className="min-h-11 rounded-xl border border-white/20 px-4 text-[10px] tracking-[0.18em] uppercase disabled:opacity-40">{busy ? "…" : t("redeem")}</button>
      </form>
      {msg && <p className="mt-2 text-xs break-all text-[color:var(--app-glow)]" aria-live="polite">{msg}</p>}
    </section>
  );
}

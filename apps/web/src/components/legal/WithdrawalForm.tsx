"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { supabaseBrowser } from "@/lib/supabase/client";

const KINDS = ["shop", "reading", "report", "app", "other"] as const;

/**
 * The withdrawal button required since 19 June 2026 (Directive 2023/2673, art. 11a CRD): «Withdraw from the
 * contract here», then the short form and «Confirm withdrawal». The notice is saved (withdrawal_submit) and a
 * confirmation e-mail goes out at once (hov-mail · withdrawal_received).
 */
export function WithdrawalForm({ order, kind: kind0 }: { order?: string; kind?: (typeof KINDS)[number] }) {
  const t = useTranslations("Legal.w");
  const locale = useLocale();
  const { user, profile } = useAuth();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [f, setF] = useState({ kind: kind0 ?? "shop", ref: order ?? "", name: "", email: "", items: "", note: "" });
  const [err, setErr] = useState("");
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setF((x) => ({ ...x, name: x.name || profile?.full_name || "", email: x.email || user?.email || "" }));
  }, [user, profile]);
  // From Account › Orders: /withdrawal?order=HOV-123&items=… opens the form with the order already written.
  useEffect(() => { const q = new URLSearchParams(window.location.search), o = q.get("order"); if (o) { setF((x) => ({ ...x, kind: "shop", ref: o.slice(0, 80), items: (q.get("items") ?? "").slice(0, 1000) })); setStep((x) => x || 1); } }, []);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const ok = f.name.trim().length > 1 && /^\S+@\S+\.\S+$/.test(f.email.trim());
  const field = "mt-1.5 w-full rounded-xl border border-hairline bg-bg px-4 py-3 text-[15px] outline-none transition-colors focus:border-gold";
  const label = "text-[11px] tracking-[0.18em] text-muted uppercase";

  async function send() {
    setBusy(true); setErr("");
    const { data, error } = await supabaseBrowser().rpc("withdrawal_submit", { p_kind: f.kind, p_ref: f.ref, p_name: f.name, p_email: f.email, p_items: f.items, p_note: f.note, p_locale: locale });
    setBusy(false);
    if (error) { setErr(/too_many/.test(error.message) ? t("tooMany") : t("err")); return; }
    setId(`W-${String(data).slice(0, 6).toUpperCase()}`);
    setStep(3);
  }

  if (step === 0)
    return (
      <button type="button" onClick={() => setStep(1)} className="inline-flex min-h-14 items-center gap-3 rounded-full bg-ink px-8 text-[12px] font-medium tracking-[0.2em] text-bg uppercase transition-transform hover:scale-[1.02] active:scale-95">
        <Icon name="arrow" className="h-4 w-4 rotate-180" /> {t("open")}
      </button>
    );
  if (step === 3)
    return (
      <div className="animate-[hov-sheet-up_.5s_both] rounded-3xl border border-gold/50 bg-gold/5 p-6 md:p-8" role="status">
        <p className="flex items-center gap-3 font-display text-2xl"><Icon name="check" className="h-6 w-6 text-gold" /> {t("done")}</p>
        <p className="mt-3 font-mono text-[12px] tracking-[0.18em] text-muted uppercase">{t("doneId", { id })}</p>
      </div>
    );
  return (
    <div className="animate-[hov-sheet-up_.5s_both] rounded-3xl border border-hairline bg-surface p-6 md:p-8">
      <p className="font-display text-2xl md:text-3xl">{t("title")}</p>
      {step === 1 ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className={label}>{t("kind")}</span>
            <select value={f.kind} onChange={set("kind")} className={field}>{KINDS.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}</select>
          </label>
          <label><span className={label}>{t("ref")}</span><input value={f.ref} onChange={set("ref")} placeholder={t("refPh")} className={field} maxLength={80} /></label>
          <label><span className={label}>{t("name")}</span><input value={f.name} onChange={set("name")} autoComplete="name" className={field} maxLength={120} required /></label>
          <label className="sm:col-span-2"><span className={label}>{t("email")}</span><input type="email" value={f.email} onChange={set("email")} autoComplete="email" className={field} maxLength={160} required /></label>
          <label className="sm:col-span-2"><span className={label}>{t("items")}</span><textarea value={f.items} onChange={set("items")} placeholder={t("itemsPh")} rows={2} className={field} maxLength={1000} /></label>
          <label className="sm:col-span-2"><span className={label}>{t("note")}</span><textarea value={f.note} onChange={set("note")} rows={2} className={field} maxLength={1000} /></label>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="button" disabled={!ok} onClick={() => setStep(2)} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-ink px-6 text-center text-[11px] tracking-[0.18em] text-bg uppercase disabled:opacity-40">{t("next")} →</button>
          </div>
        </div>
      ) : (
        <div className="mt-5">
          <p className="text-sm text-muted">{t("review")}</p>
          <dl className="mt-4 divide-y divide-hairline rounded-2xl border border-hairline text-sm">
            {[[t("kind"), t(`kinds.${f.kind}`)], [t("ref"), f.ref || "—"], [t("name"), f.name], [t("email"), f.email], [t("items"), f.items || "—"]].map(([k, v]) => (
              <div key={k} className="flex gap-4 px-4 py-2.5"><dt className="w-40 shrink-0 text-muted">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>
            ))}
          </dl>
          {err && <p className="mt-3 text-sm text-[#b3261e]" role="alert">{err}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => setStep(1)} className="inline-flex min-h-12 items-center justify-center rounded-full border border-hairline px-6 text-[11px] tracking-[0.18em] uppercase">{t("back")}</button>
            <button type="button" disabled={busy} onClick={send} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-gold px-6 text-center text-[11px] font-medium tracking-[0.18em] text-[#0C0B0D] uppercase disabled:opacity-50">{busy ? "…" : t("confirm")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

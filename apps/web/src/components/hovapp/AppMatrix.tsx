"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { MatrixExperience } from "@/components/matrix/MatrixExperience";
import { Link } from "@/i18n/navigation";
import { useAppAccount } from "./useAppAccount";

/** The Destiny Matrix inside the app: Premium opens every point, or credits open them once and for good. */
export function AppMatrix({ cost }: { cost: number }) {
  const t = useTranslations("HovApp.matrixOpen");
  const { user } = useAuth();
  const { account, premium, unlock, unlocked } = useAppAccount();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (premium) return setOpen(true);
    if (account) void unlocked("matrix").then((l) => l.length > 0 && setOpen(true));
  }, [account, premium, unlocked]);
  const pay = async () => {
    setBusy(true);
    setMsg("");
    const r = await unlock("matrix", "all");
    setBusy(false);
    if (r.ok) setOpen(true);
    else setMsg(typeof r.cost === "number" ? t("notEnough", { cost: r.cost, have: r.credits ?? 0 }) : t("error"));
  };
  return (
    <>
      <MatrixExperience unlockAll={open} />
      {!open && (
        <div className="mt-6 rounded-3xl border border-[#C9A46A]/40 bg-[linear-gradient(140deg,rgba(122,30,78,.4),rgba(20,10,26,.7))] p-6 text-[#EDE6DA]">
          <p className="font-display text-2xl leading-tight">{t("title")}</p>
          <p className="mt-2 text-sm leading-relaxed text-[#EDE6DA]/70">{t("text")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {user ? (
              <button type="button" disabled={busy} onClick={() => void pay()} className="h-11 rounded-full bg-[linear-gradient(135deg,#E3C27E,#B98A3E)] px-6 text-[10px] font-medium tracking-[0.2em] text-[#1A0410] uppercase disabled:opacity-50">{busy ? "…" : t("open", { cost })}</button>
            ) : (
              <Link href={`/register?next=${encodeURIComponent("/hovapp/oracle")}`} className="inline-flex h-11 items-center rounded-full bg-[#EDE6DA] px-6 text-[10px] tracking-[0.2em] text-[#0C0B0D] uppercase">{t("join")}</Link>
            )}
            <Link href="/hovapp/me#premium" className="inline-flex h-11 items-center rounded-full border border-white/20 px-6 text-[10px] tracking-[0.2em] uppercase">Premium ✦</Link>
          </div>
          {msg && <p className="mt-3 text-sm text-[#FFE2A8]">{msg}</p>}
        </div>
      )}
    </>
  );
}

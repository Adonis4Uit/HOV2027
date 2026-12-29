"use client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SimCheckout, type SimMethod, type SimOutcome, type SimResult } from "./SimCheckout";

/**
 * Site: for a TEST account (Admin › Settings › Test mode), a pending order or reading can be paid with play money,
 * through the same steps as a real payment. Shows nothing for everybody else.
 */
export function TestPay({ kind, id, title, onPaid, to, className }: { kind: "order" | "reading" | "book" | "live" | "style"; id: string; title: string; onPaid?: () => void; /** Where the thing that has been paid lives: the page opens by itself. */ to?: string; className?: string }) {
  const t = useTranslations("SimPay");
  const [rec, setRec] = useState<{ status: string; total: number; currency: "PLN" | "EUR"; test: boolean } | null>(null);
  const [wallet, setWallet] = useState<{ pln: number; eur: number } | null>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter(), paid = useRef<"" | "wait" | "done">(""), late = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The result stays on screen a moment, then the person is taken to what she has bought (at once if she closes the window).
  const finish = () => { if (paid.current !== "wait") return; paid.current = "done"; clearTimeout(late.current); setOpen(false); if (onPaid) onPaid(); else if (to) router.push(to); else router.refresh(); };
  useEffect(() => () => clearTimeout(late.current), []);

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const r = kind === "order"
      ? await sb.from("orders").select("status, total, currency, is_test").eq("id", id).maybeSingle()
      : await sb.from((kind === "book" ? "book_orders" : kind === "live" ? "live_orders" : kind === "style" ? "style_orders" : "readings") as "readings").select("status, total:price, currency, is_test").eq("id", id).maybeSingle();
    const d = r.data as { status: string; total: number; currency: string; is_test: boolean } | null;
    if (!d) return;
    setRec({ status: d.status, total: Number(d.total), currency: d.currency === "EUR" ? "EUR" : "PLN", test: d.is_test === true });
    if (d.is_test) {
      const { data: w } = await sb.from("test_wallets").select("pln, eur").maybeSingle();
      setWallet(w ? { pln: Number(w.pln), eur: Number(w.eur) } : { pln: 0, eur: 0 });
    }
  }, [kind, id]);
  useEffect(() => {
    // The order row is written a moment before; ask twice so the test flag set by the trigger is seen.
    void load();
    const a = setTimeout(() => void load(), 1200);
    return () => clearTimeout(a);
  }, [load]);

  if (!rec?.test || (rec.status !== "pending" && !open)) return null;
  const pay = async (m: SimMethod, o: SimOutcome): Promise<SimResult> => {
    const { data, error } = await supabaseBrowser().rpc("test_pay", { p_kind: kind, p_id: id, p_method: m, p_outcome: o });
    if (error || !data) return { ok: false, outcome: "error" };
    return data as SimResult;
  };
  return (
    <div className={className}>
      {rec.status === "pending" && <div className="rounded-[18px] border border-emerald-600/40 bg-emerald-600/5 p-5">
        <p className="text-[16px] font-medium text-emerald-700 dark:text-emerald-300">{t("badge")}</p>
        <p className="mt-2 text-[15.5px] leading-relaxed text-muted">{t("testNote")}</p>
        <button type="button" onClick={() => setOpen(true)} className="mt-4 flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-6 text-[16px] text-bg">{t("payTest")}</button>
      </div>}
      {open && (
        <SimCheckout
          tone="site" title={title} amount={rec.total} currency={rec.currency} balance={wallet}
          onPay={pay}
          onDone={(r) => { if (r.ok) { paid.current = "wait"; late.current = setTimeout(finish, 2600); } void load(); }}
          onClose={() => { if (paid.current === "wait") return finish(); setOpen(false); if (!onPaid) router.refresh(); }}
        />
      )}
    </div>
  );
}

"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, Empty, inputClass, labelClass } from "./ui";

export type AdminAppOrder = { id: number; user_id: string; email: string | null; kind: string; credits: number; amount_pln: number; method: string; status: string; created_at: string; paid_at: string | null; is_test?: boolean };
export type AdminAppMember = { id: string; email: string | null; display_name: string | null; locale: string; origin: string; credits: number; premium_until: string | null; sync_site: boolean; venus_sign: string | null; created_at: string };

const L = {
  it: { orders: "Ordini dell'app", members: "Utenti dell'app", none: "Ancora niente.", confirm: "Conferma pagamento", cancel: "Annulla", confirmQ: "Confermi di aver ricevuto il pagamento? Crediti o Premium arrivano subito all'utente.", pending: "in attesa", paid: "pagato", cancelled: "annullato", credits: "crediti", premium: "Premium fino al", free: "gratis", gift: "Regala", giftCredits: "Crediti (+/−)", giftDays: "Giorni di Premium", note: "Nota", send: "Applica", search: "Cerca per email o nome…", stats: { members: "Utenti", premium: "Premium attivi", pending: "Ordini in attesa", revenue: "Incassato (PLN)" }, synced: "collegato al sito", apart: "separato", all: "Tutti", only: "Solo in attesa" },
  en: { orders: "App orders", members: "App members", none: "Nothing yet.", confirm: "Confirm payment", cancel: "Cancel", confirmQ: "Confirm that the payment arrived? Credits or Premium reach the member at once.", pending: "pending", paid: "paid", cancelled: "cancelled", credits: "credits", premium: "Premium until", free: "free", gift: "Gift", giftCredits: "Credits (+/−)", giftDays: "Premium days", note: "Note", send: "Apply", search: "Search by e-mail or name…", stats: { members: "Members", premium: "Premium now", pending: "Orders waiting", revenue: "Received (PLN)" }, synced: "linked to the site", apart: "separate", all: "All", only: "Waiting only" },
  pl: { orders: "Zamówienia w aplikacji", members: "Użytkownicy aplikacji", none: "Jeszcze nic.", confirm: "Potwierdź płatność", cancel: "Anuluj", confirmQ: "Potwierdzasz, że płatność dotarła? Kredyty lub Premium trafiają do użytkownika od razu.", pending: "oczekuje", paid: "opłacone", cancelled: "anulowane", credits: "kredytów", premium: "Premium do", free: "bezpłatnie", gift: "Podaruj", giftCredits: "Kredyty (+/−)", giftDays: "Dni Premium", note: "Notatka", send: "Zastosuj", search: "Szukaj po e-mailu lub imieniu…", stats: { members: "Użytkownicy", premium: "Aktywne Premium", pending: "Oczekujące zamówienia", revenue: "Wpłynęło (PLN)" }, synced: "połączony ze stroną", apart: "osobno", all: "Wszystkie", only: "Tylko oczekujące" },
} as const;

/** Admin › HOV APP › Members & orders: confirm payments, see who uses the app, give credits or Premium. */
export function HovAppData({ orders, members, locale, savedLabel, errorLabel }: { orders: AdminAppOrder[]; members: AdminAppMember[]; locale: string; savedLabel: string; errorLabel: string }) {
  const t = L[locale as keyof typeof L] ?? L.en;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [only, setOnly] = useState(false);
  const [gift, setGift] = useState<string | null>(null);
  const [g, setG] = useState({ credits: 0, days: 0, note: "" });
  const date = (s: string) => new Date(s).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const run = (fn: string, args: Record<string, unknown>, after?: () => void) =>
    start(async () => {
      const { error } = await supabaseBrowser().rpc(fn, args);
      toast(error ? `${errorLabel} (${error.message})` : savedLabel, error ? "error" : "ok");
      if (!error) {
        after?.();
        router.refresh();
      }
    });
  const now = Date.now();
  const isPremium = (m: AdminAppMember) => !!m.premium_until && new Date(m.premium_until).getTime() > now;
  const shownOrders = orders.filter((o) => !only || o.status === "pending");
  const shownMembers = members.filter((m) => !q.trim() || `${m.email ?? ""} ${m.display_name ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));
  const stats = [
    [t.stats.members, members.length],
    [t.stats.premium, members.filter(isPremium).length],
    [t.stats.pending, orders.filter((o) => o.status === "pending").length],
    [t.stats.revenue, orders.filter((o) => o.status === "paid" && !o.is_test).reduce((a, o) => a + Number(o.amount_pln), 0).toFixed(0)],
  ] as const;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([k, v]) => (
          <Card key={k}>
            <p className={labelClass}>{k}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{v}</p>
          </Card>
        ))}
      </div>
      <Card title={t.orders} action={<button type="button" className={btnGhost} onClick={() => setOnly(!only)}>{only ? t.all : t.only}</button>}>
        {shownOrders.length === 0 ? (
          <Empty>{t.none}</Empty>
        ) : (
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {shownOrders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">#{o.id} · {o.kind === "credits" ? `${o.credits} ${t.credits}` : o.kind === "premium_yearly" ? "Premium · 12" : "Premium · 1"} · {Number(o.amount_pln).toFixed(2)} PLN{o.is_test ? " · TEST" : ""}</p>
                  <p className="truncate text-xs text-black/50 dark:text-white/50">{o.email ?? o.user_id.slice(0, 8)} · {o.method} · {date(o.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn("rounded-full px-2.5 py-1 text-[11px]", o.status === "paid" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200" : o.status === "pending" ? "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200" : "bg-black/5 text-black/50 dark:bg-white/10 dark:text-white/50")}>{t[o.status as "pending" | "paid" | "cancelled"] ?? o.status}</span>
                  {o.status === "pending" && (
                    <>
                      <button type="button" disabled={pending} className={btnPrimary} onClick={() => { if (window.confirm(t.confirmQ)) run("app_order_confirm", { p_id: o.id }); }}>{t.confirm}</button>
                      <button type="button" disabled={pending} className={btnGhost} onClick={() => run("app_order_cancel", { p_id: o.id })}>{t.cancel}</button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title={t.members}>
        <input className={cn(inputClass, "mb-3")} placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
        {shownMembers.length === 0 ? (
          <Empty>{t.none}</Empty>
        ) : (
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {shownMembers.map((m) => (
              <li key={m.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{m.display_name || m.email || m.id.slice(0, 8)}</p>
                    <p className="truncate text-xs text-black/50 dark:text-white/50">
                      {m.email} · {m.locale.toUpperCase()} · {m.origin} · {m.sync_site ? t.synced : t.apart}{m.venus_sign ? ` · ♀ ${m.venus_sign}` : ""} · {date(m.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="tabular-nums">{m.credits} {t.credits}</span>
                    <span className={cn("rounded-full px-2.5 py-1 text-[11px]", isPremium(m) ? "bg-[#B08D57]/20" : "bg-black/5 dark:bg-white/10")}>{isPremium(m) ? `${t.premium} ${date(m.premium_until!)}` : t.free}</span>
                    <button type="button" className={btnGhost} onClick={() => { setGift(gift === m.id ? null : m.id); setG({ credits: 0, days: 0, note: "" }); }}>{t.gift}</button>
                  </div>
                </div>
                {gift === m.id && (
                  <div className="mt-3 grid gap-3 rounded-lg bg-black/[0.025] p-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end dark:bg-white/[0.04]">
                    <label><span className={labelClass}>{t.giftCredits}</span><NumInput type="number" className={inputClass} value={g.credits} onChange={(e) => setG({ ...g, credits: Math.round(Number(e.target.value)) })} /></label>
                    <label><span className={labelClass}>{t.giftDays}</span><NumInput type="number" className={inputClass} value={g.days} onChange={(e) => setG({ ...g, days: Math.round(Number(e.target.value)) })} /></label>
                    <label><span className={labelClass}>{t.note}</span><input className={inputClass} value={g.note} onChange={(e) => setG({ ...g, note: e.target.value })} /></label>
                    <button type="button" disabled={pending || (!g.credits && !g.days)} className={btnPrimary} onClick={() => run("app_grant", { p_user: m.id, p_credits: g.credits, p_days: g.days, p_note: g.note }, () => setGift(null))}>{t.send}</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

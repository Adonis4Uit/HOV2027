"use client";
/** D42 · Everything House of Venus knows about a member, group by group: how much, what it is for, download it, delete it. Read and deleted with her own rights (RLS). */
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { dropCardPhotos } from "@/lib/card-photos";
import { rereadAllItems } from "@/lib/my-items";
import { supabaseBrowser } from "@/lib/supabase/client";

/** [table, column that points at the member, may she delete it herself]. */
type T = readonly [string, string, boolean?];
type G = { key: string; icon: IconName; tables: T[]; href?: string; /** The bin keeps a copy for thirty days (table member_trash). */ bin?: boolean };
export const DATA_GROUPS: G[] = [
  { key: "profile", icon: "users", href: "/account/settings", tables: [["profiles", "id"], ["community_profiles", "id"]] },
  { key: "charts", icon: "star", href: "/account/passports", bin: true, tables: [["saved_charts", "user_id", true]] },
  { key: "readings", icon: "reading", href: "/account/saved", bin: true, tables: [["app_deep_readings", "user_id", true], ["card_diary", "user_id", true], ["matrix_notes", "user_id", true], ["member_items", "user_id", true], ["app_saves", "user_id", true]] },
  { key: "closet", icon: "shop", href: "/account/closet", bin: true, tables: [["closet_items", "user_id", true]] },
  { key: "looks", icon: "filter", tables: [["looks", "user_id", true], ["look_votes", "user_id", true], ["boards", "user_id", true]] },
  { key: "wishes", icon: "heart", href: "/account/wishlist", tables: [["wishlist", "user_id", true], ["wishlist_shares", "user_id", true], ["similar_alerts", "user_id", true], ["saved_bags", "user_id", true]] },
  { key: "salon", icon: "venus", href: "/account/community", tables: [["forum_threads", "author_id", true], ["forum_posts", "author_id", true], ["wall_posts", "author_id", true], ["week_answers", "author_id", true], ["reviews", "author_id", true], ["salon_likes", "user_id", true]] },
  { key: "talk", icon: "mail", href: "/account/messages", tables: [["direct_messages", "sender_id", true], ["piece_questions", "user_id", true], ["reader_letters", "user_id", true]] },
  { key: "notices", icon: "moon", href: "/account/reminders", tables: [["notifications", "user_id", true], ["push_devices", "user_id", true], ["member_reminders", "user_id", true]] },
  { key: "bin", icon: "trash", href: "/account/trash", tables: [["member_trash", "user_id", true]] },
  { key: "reports", icon: "journal", href: "/account/reports", tables: [["readings", "user_id"], ["gen_orders", "user_id"], ["book_orders", "user_id"], ["style_orders", "user_id"], ["gen_questions", "user_id"], ["app_daily_cards", "user_id"], ["course_progress", "user_id"]] },
  { key: "orders", icon: "bag", href: "/account/orders", tables: [["orders", "user_id"], ["app_orders", "user_id"], ["app_ledger", "user_id"], ["discount_redemptions", "user_id"], ["withdrawals", "user_id"], ["point_gifts", "from_user"], ["birthday_gifts", "user_id"], ["club_gifts", "user_id"], ["piece_holds", "user_id"], ["piece_hold_log", "user_id"], ["auction_bids", "user_id"], ["challenge_entries", "user_id"]] },
  { key: "asked", icon: "shield", tables: [["house_requests", "user_id"], ["contact_messages", "user_id"], ["privacy_requests", "user_id"], ["consent_log", "user_id"], ["page_feedback", "user_id"], ["gen_reviews", "user_id"]] },
];
const from = (t: string) => supabaseBrowser().from(t as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>;
const LOCAL = /^(hov|venus|birth)/i;
const localKeys = () => { try { return Object.keys(localStorage).filter((k) => LOCAL.test(k)); } catch { return []; } };

export function saveJson(name: string, data: unknown) {
  const a = document.createElement("a"), u = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.href = u; a.download = `house-of-venus-${name}-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}
/** What this device keeps (looks, birth data, recently viewed…). */
export function localData(): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const k of localKeys()) { const v = localStorage.getItem(k) ?? ""; try { o[k] = JSON.parse(v); } catch { o[k] = v; } }
  return o;
}
/** Every row of a group, a thousand at a time. */
export async function groupData(g: G, uid: string): Promise<Record<string, unknown[]>> {
  const o: Record<string, unknown[]> = {};
  for (const [t, col] of g.tables) {
    const all: unknown[] = [];
    for (let i = 0; i < 20; i++) {
      const { data, error } = await from(t).select("*").eq(col, uid).range(i * 1000, i * 1000 + 999);
      if (error || !data?.length) break;
      all.push(...(data as unknown[]));
      if (data.length < 1000) break;
    }
    if (all.length) o[t] = all;
  }
  return o;
}

export function PrivacyCentre({ app = false }: { app?: boolean }) {
  const t = useTranslations("Privacy"), f = useFormatter(), { user } = useAuth(), uid = user?.id;
  const [n, setN] = useState<Record<string, number>>({}), [sure, setSure] = useState(""), [busy, setBusy] = useState(""), [msg, setMsg] = useState<{ k: string; s: string } | null>(null);
  const count = useCallback(async (g: G) => {
    if (!uid) return;
    const c = await Promise.all(g.tables.map(([tb, col]) => from(tb).select(col, { count: "exact", head: true }).eq(col, uid)));
    setN((o) => ({ ...o, [g.key]: c.reduce((s, x) => s + (x.count ?? 0), 0) }));
  }, [uid]);
  useEffect(() => { let off = false; void (async () => { for (const g of DATA_GROUPS) { if (off) return; await count(g); } })(); setN((o) => ({ ...o, device: localKeys().length })); return () => { off = true; }; }, [count]);
  if (!uid) return null;

  const get = async (g: G) => { setBusy(g.key); setMsg(null); saveJson(g.key, await groupData(g, uid)); setBusy(""); setMsg({ k: g.key, s: t("saved") }); };
  const erase = async (g: G) => {
    setBusy(g.key); setMsg(null); setSure("");
    let bad = false;
    for (const [tb, col, own] of g.tables) if (own) { const { error } = await from(tb).delete().eq(col, uid); if (error) bad = true; }
    await count(g);
    if (g.key === "readings") await dropCardPhotos(uid);
    if (g.bin) { rereadAllItems(); void count(DATA_GROUPS.find((x) => x.key === "bin")!); }
    setBusy(""); setMsg({ k: g.key, s: t(bad ? "bad" : g.bin ? "goneBin" : "gone") });
  };
  const eraseDevice = () => { setSure(""); for (const k of localKeys()) { try { localStorage.removeItem(k); } catch { /* private mode */ } } setN((o) => ({ ...o, device: localKeys().length })); setMsg({ k: "device", s: t("gone") }); };
  const btn = "inline-flex min-h-12 flex-auto items-center justify-center rounded-full border border-current/25 px-5 text-center text-[16px] leading-tight transition-colors hover:border-gold disabled:opacity-45 sm:flex-none", red = "border-[#b3402e] text-[#b3402e] hover:border-[#b3402e] dark:border-[#f0a08f] dark:text-[#f0a08f]";
  const card = (key: string, icon: IconName, href: string | undefined, can: boolean, down: () => void, kill: () => void) => {
    const c = n[key];
    return (
      <li key={key} className="p-5 md:p-7">
        <div className="flex items-start gap-4">
          <Icon name={icon} className="mt-1 h-6 w-6 shrink-0 text-gold" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="font-display text-[1.6rem] leading-tight">{t(`g.${key}.n` as "g.profile.n")}</span><span className="text-[15px] tabular-nums opacity-70">{c === undefined ? "…" : c ? t("count", { n: c }) : t("none")}</span></p>
            <p className="mt-1.5 text-[16px] leading-relaxed">{t(`g.${key}.d` as "g.profile.d")}</p>
            <p className="mt-1 text-[15px] leading-relaxed opacity-70">{t(`g.${key}.w` as "g.profile.w")}</p>
          </div>
        </div>
        {!!c && (
          <div className="mt-4 flex flex-wrap gap-2 md:pl-10">
            <button type="button" disabled={!!busy} onClick={down} className={btn}>{busy === key ? t("wait") : t("get")}</button>
            {href && !app && <Link href={href} className={btn}>{t("open")}</Link>}
            {can && (sure === key
              ? <span role="group" aria-label={t("erase")} className="flex w-full flex-wrap items-center gap-2 pt-1"><span className="w-full text-[16px]">{t(key === "bin" || key === "device" || !DATA_GROUPS.find((x) => x.key === key)?.bin ? "sure" : "sureBin", { n: f.number(c) })}</span><button type="button" disabled={!!busy} onClick={kill} className={cn(btn, red)}>{t("yes")}</button><button type="button" onClick={() => setSure("")} className={btn}>{t("no")}</button></span>
              : <button type="button" disabled={!!busy} onClick={() => { setMsg(null); setSure(key); }} className={cn(btn, red)}>{t("erase")}</button>)}
          </div>
        )}
        <p role="status" className={cn("text-[16px] text-gold", msg?.k === key && "mt-3 md:pl-10")}>{msg?.k === key ? msg.s : ""}</p>
      </li>
    );
  };
  return (
    <ul className="divide-y divide-current/12 rounded-[26px] border border-current/15">
      {DATA_GROUPS.map((g) => card(g.key, g.icon, g.href, g.tables.some((x) => x[2]), () => void get(g), () => void erase(g)))}
      {card("device", "lock", undefined, true, () => { saveJson("device", localData()); setMsg({ k: "device", s: t("saved") }); }, eraseDevice)}
    </ul>
  );
}

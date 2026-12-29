"use client";
// H44 (switch «pocket»): what stays with her without a network: the card of the day, the last texts written for her, her passport.
// In the HOV APP the answers of the database are kept on the phone by lib/offline/net.ts: opening this page once is enough; <PocketKeeper/> renews it by itself once a day.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { useBirth } from "@/components/auth/useBirth";
import { OfflineCard } from "@/components/hovapp/extras/OfflineCard";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { MiniCard, useCardName } from "@/components/mine/kit";
import { ReportBody } from "@/components/reports/ReportView";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { dayCard, dayKey } from "@/lib/day-card";
import { isOffline } from "@/lib/offline/net";
import { supabaseBrowser } from "@/lib/supabase/client";
import { pickLang } from "@/lib/tarot";

type Text = { id: string; title: string; body: string; at: string; kind: "report" | "reading" | "deep" };
type Any = Record<string, unknown>;
/** The last three of each kind: the same questions every time, so that the copy of the phone answers them. */
async function texts(uid: string): Promise<Text[]> {
  const q = (t: string, cols: string) => (supabaseBrowser().from(t as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>).select(cols as never).eq("user_id", uid).not("body", "is", null).order("created_at", { ascending: false }).limit(3);
  const [a, b, c] = await Promise.all([q("gen_orders", "id, title, body, created_at").eq("status", "ready"), q("readings", "id, kind, body, created_at").eq("status", "paid"), q("app_deep_readings", "id, title, subject, body, created_at")]), s = (v: unknown) => (typeof v === "string" ? v : ""), rows = (r: { data: unknown }) => (r.data as Any[] | null) ?? [];
  return [...rows(a).map((x): Text => ({ id: s(x.id), title: s(x.title), body: s(x.body), at: s(x.created_at), kind: "report" })), ...rows(b).map((x): Text => ({ id: s(x.id), title: s(x.kind), body: s(x.body), at: s(x.created_at), kind: "reading" })), ...rows(c).map((x): Text => ({ id: s(x.id), title: s(x.title) || s(x.subject), body: s(x.body), at: s(x.created_at), kind: "deep" }))].filter((x) => x.body).sort((m, n) => (m.at < n.at ? 1 : -1)).slice(0, 5);
}
/** On the first screen of the app: once a day, with a network, the copy is renewed without anybody asking. */
export function PocketKeeper() {
  const on = useFeature("pocket"), { user } = useAuth(), uid = user?.id;
  useEffect(() => {
    if (!on || !uid) return;
    const today = dayKey(); try { if (localStorage.getItem("hov.pocket") === `${uid}|${today}`) return; } catch { return; }
    const id = setTimeout(() => { if (!isOffline()) void texts(uid).then(() => { try { localStorage.setItem("hov.pocket", `${uid}|${today}`); } catch { /* storage blocked */ } }).catch(() => undefined); }, 9000);
    return () => clearTimeout(id);
  }, [on, uid]);
  return null;
}
export function Pocket() {
  const t = useTranslations("Pocket"), tk = useTranslations("Readings.kinds"), ts = useTranslations("Signs"), fmt = useFormatter(), lang = pickLang(useLocale()), { user, profile, loading } = useAuth(), birth = useBirth(), { arcanum } = useCardName(), [list, setList] = useState<Text[] | null>(null), [open, setOpen] = useState(""), [now, setNow] = useState<Date | null>(null), uid = user?.id;
  useEffect(() => setNow(new Date()), []);
  useEffect(() => { if (loading) return; if (!uid) return setList([]); let off = false; void texts(uid).then((x) => { if (!off) setList(x); }).catch(() => { if (!off) setList([]); }); return () => { off = true; }; }, [uid, loading]);
  const n = now ? dayCard(dayKey(now), birth.date || "guest") : null, a = n ? arcanum(n) : null, signs = (["sun", "moon", "venus", "ascendant"] as const).map((k) => [k, profile?.[`${k}_sign` as "sun_sign"] as Sign | null | undefined] as const).filter((x) => x[1]), H = "font-display text-[1.7rem] leading-tight";
  return (
    <div className="space-y-12">
      <section>
        <h2 className={H}>{t("card")}</h2>
        {a && n && birth.ready ? <div className="mt-5 grid grid-cols-[112px_minmax(0,1fr)] items-start gap-6"><MiniCard c={{ n }} sizes="112px" alt={false} /><div><p className="font-display text-[1.45rem] leading-tight">{a.full[lang]}</p><p className="mt-2.5 text-[17px] leading-relaxed opacity-85">{a.keywords[lang].join(", ")}</p><Link href="/hovapp/oracle" className="mt-2 inline-flex min-h-11 items-center text-[16px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("cardGo")}</Link></div></div> : <div aria-hidden className="mt-5 h-40 animate-pulse rounded-3xl bg-white/5" />}
      </section>
      <section>
        <h2 className={H}>{t("passport")}</h2>
        {signs.length ? <div className="mt-5 rounded-[26px] border border-[#C9A46A]/50 bg-white/[0.03] p-6"><p className="font-display text-[1.5rem]">{profile?.full_name}</p>{profile?.birth_date && <p className="mt-1 text-[16px] opacity-75">{fmt.dateTime(new Date(`${profile.birth_date}T12:00:00`), { day: "numeric", month: "long", year: "numeric" })}{profile.birth_time ? `, ${String(profile.birth_time).slice(0, 5)}` : ""}</p>}<dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-5">{signs.map(([k, s]) => <div key={k}><dt className="text-[15px] opacity-65">{t(`pos.${k}`)}</dt><dd className="mt-1 flex items-center gap-2.5 font-display text-[1.3rem]"><Icon name={ZODIAC_ICONS[s!]} className="h-5 w-5 text-[#E8CB8F]" />{ts(s!)}</dd></div>)}</dl></div>
          : <p className="mt-4 text-[17px] leading-relaxed opacity-85">{t("passportNo")} <Link href={uid ? "/hovapp/me" : "/hovapp/login?next=/hovapp/pocket"} className="underline decoration-[#C9A46A] underline-offset-[6px]">{t(uid ? "passportGo" : "login")}</Link></p>}
      </section>
      <section>
        <h2 className={H}>{t("texts")}</h2>
        {!list ? <div aria-hidden className="mt-5 h-28 animate-pulse rounded-3xl bg-white/5" /> : !list.length ? <p className="mt-4 text-[17px] leading-relaxed opacity-85">{t(uid ? "textsNo" : "textsLogin")}</p> : (
          <ul className="mt-4 border-b border-white/15">{list.map((x) => { const on = open === x.id; return <li key={x.id} className="border-t border-white/15"><button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : x.id)} className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left"><span className="min-w-0"><span className="block font-display text-[1.3rem] leading-tight [overflow-wrap:anywhere]">{x.kind === "reading" ? tk(`${x.title}.title` as "matrix.title") : x.title}</span><span className="mt-1 block text-[15px] opacity-65">{fmt.dateTime(new Date(x.at), { day: "numeric", month: "long", year: "numeric" })}</span></span><Icon name={on ? "close" : "plus"} className="h-4 w-4 shrink-0 text-[#E8CB8F]" /></button>{on && <div className="pb-8"><ReportBody text={x.body} app /></div>}</li>; })}</ul>
        )}
      </section>
      <OfflineCard />
      <p className="text-[15.5px] leading-relaxed opacity-65">{t("note")}</p>
    </div>
  );
}

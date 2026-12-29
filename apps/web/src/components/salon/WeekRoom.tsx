"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { appSignIn } from "@/components/hovapp/Gate";
import { GOLD_BTN, lineOf } from "@/components/mine/kit";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { emojify } from "@/lib/emoji";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { WeekQ } from "@/lib/week-question";
import type { Sign } from "@hov/astro/zodiac";
import { Avatar } from "./Avatar";
import { Like } from "./Like";
import { RichText } from "./RichText";
import { SalonJoin } from "./SalonJoin";

type Author = { handle: string; display_name: string; avatar_url: string | null; venus_sign: string | null };
type Answer = { id: string; week: string; author_id: string; body: string; hidden: boolean; created_at: string; author: Author | null };
type Me = { id: string; banned: boolean } | null;
const MAX = 600, link = "min-h-11 text-[15.5px] underline decoration-[#C9A46A] underline-offset-[6px]";
const table = () => supabaseBrowser().from("week_answers" as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>;

/** Idea 42 of N48: one question a week for the whole Salon. Everybody reads, a member answers once, a heart for the answers one likes. */
export function WeekRoom({ weeks, app, img, kicker, here: at }: { weeks: WeekQ[]; app?: boolean; img?: string | null; /** Inside another page (the spread of the week, the book club): its own small line, and a second-level title. */ kicker?: string; /** Where to come back after signing in. */ here?: string }) {
  const Title = kicker ? "h2" : "h1";
  const t = useTranslations("WeekQuestion"), { user, profile, loading } = useAuth(), uid = user?.id ?? null, staff = ["admin", "moderator"].includes(String(profile?.role ?? ""));
  const [i, setI] = useState(0), [list, setList] = useState<Answer[] | null>(null), [hearts, setHearts] = useState<{ user_id: string; target_id: string }[]>([]), [me, setMe] = useState<Me | undefined>(undefined), [top, setTop] = useState(false), [bad, setBad] = useState(false);
  const w = weeks[i]!, here = at ?? (app ? "/hovapp/question" : "/salon/question");
  const load = useCallback(async () => {
    const { data, error } = await table().select("*, author:community_profiles(handle, display_name, avatar_url, venus_sign)").eq("week", w.week).order("created_at", { ascending: false }).limit(300);
    if (error) { setBad(true); return setList([]); }
    const rows = (data ?? []) as unknown as Answer[], ids = rows.map((x) => x.id);
    const { data: l } = ids.length ? await supabaseBrowser().from("salon_likes").select("user_id, target_id").in("target_id", ids) : { data: [] };
    setHearts((l ?? []) as typeof hearts); setBad(false); setList(rows);
  }, [w.week]);
  const who = useCallback(async () => {
    if (!uid) return setMe(null);
    const { data } = await supabaseBrowser().from("community_profiles").select("id, banned").eq("id", uid).maybeSingle();
    setMe((data as Me) ?? null);
  }, [uid]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (!loading) void who(); }, [loading, who]);
  const go = (n: number) => { setList(null); setI(n); };
  const n = (id: string) => hearts.filter((h) => h.target_id === id).length;
  const mine = uid ? list?.find((a) => a.author_id === uid) : undefined, others = (list ?? []).filter((a) => a.author_id !== uid).sort((a, b) => (top ? n(b.id) - n(a.id) : 0));
  const one = (a: Answer, own?: boolean) => <AnswerCard key={a.id} a={a} own={own} staff={staff} uid={uid} member={!!me} app={app} hearts={n(a.id)} liked={hearts.some((h) => h.target_id === a.id && h.user_id === uid)} onChange={load} />;
  return (
    <div>
      <section className="relative overflow-hidden rounded-[26px] bg-[#1A0D16] text-[#F3E9DD]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img src={img} alt="" className="absolute inset-y-0 right-0 h-full w-full object-cover opacity-45 [mask-image:linear-gradient(to_left,#000_10%,transparent_85%)] md:w-2/3 md:opacity-60" />}
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_120%_at_0%_0%,rgba(110,35,64,.55),transparent_60%)]" />
        <div className="relative p-6 pt-8 sm:p-10 lg:p-14">
          <p className="text-[16.5px] text-[#E7CB93]">{kicker ?? t("kicker")}, <span className="whitespace-nowrap">{w.dates}</span></p>
          <Title className={cn("mt-4 max-w-4xl font-display leading-[1.02] text-balance", kicker ? "text-[clamp(2rem,5.4vw,3.6rem)]" : "text-[clamp(2.3rem,7.4vw,4.9rem)]")}>{w.q}</Title>
          <div className="mt-8 max-w-2xl">
            {i > 0 && !mine ? <p className="text-[17px] text-white/80">{t("past")}</p>
              : loading || me === undefined || !list ? <p role="status" className="min-h-14 text-[16.5px] text-white/65">{t("wait")}</p>
              : !uid ? <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><Link href={app ? appSignIn(here, "login") : `/login?next=${encodeURIComponent(here)}`} className={GOLD_BTN}>{t("signIn")}</Link><span className="text-[16px] text-white/75">{t("signInX")}</span></div>
              : !me ? <div><p className="mb-5 text-[17px] text-white/80">{t("join")}</p><SalonJoin compact onDone={() => void who()} /></div>
              : me.banned ? <p className="text-[17px] text-white/80">{t("banned")}</p>
              : mine ? <p className="text-[17px] text-white/80">{t("answered")}</p>
              : <Write week={w.week} uid={uid} label={t("yours")} onDone={load} />}
          </div>
        </div>
      </section>
      {weeks.length > 1 && <nav aria-label={t("weeks")} className="mt-5 flex items-center justify-between gap-3">
        <button type="button" disabled={i >= weeks.length - 1} onClick={() => go(i + 1)} className={cn(link, "disabled:invisible")}>{weeks[i + 1]?.dates}</button>
        <button type="button" disabled={i === 0} onClick={() => go(i - 1)} className={cn(link, "disabled:invisible")}>{weeks[i - 1]?.dates}</button>
      </nav>}
      <section className="pt-12 md:pt-16" aria-live="polite">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1.02]">{list?.length ? t("n", { n: list.length }) : t("answers")}</h2>
          {others.length > 3 && <div role="group" aria-label={t("order")} className="flex gap-2.5">{([[false, "new"], [true, "loved"]] as const).map(([v, k]) => <button key={k} type="button" aria-pressed={top === v} onClick={() => setTop(v)} className={cn("min-h-12 rounded-full border px-5 text-[16px]", top === v ? "border-[#C9A46A] bg-[#C9A46A]/20" : lineOf(app))}>{t(k)}</button>)}</div>}
        </div>
        {!list ? <p role="status" className="mt-8 text-[16.5px] opacity-70">{t("wait")}</p> : bad ? <p role="alert" className="mt-8 text-[16.5px]">{t("bad")} <button type="button" onClick={() => void load()} className={link}>{t("again")}</button></p> : !list.length ? <p className="mt-6 max-w-lg text-[17.5px] leading-relaxed opacity-80">{t(i ? "emptyPast" : "empty")}</p>
          : <div className={cn("mt-9 gap-5 sm:columns-2", !app && "xl:columns-3")}>{mine && one(mine, true)}{others.map((a) => one(a))}</div>}
      </section>
    </div>
  );
}

/** Her words: once a week, up to six hundred signs. */
function Write({ week, uid, label, first = "", id, onDone, onCancel, light }: { week: string; uid: string; label: string; first?: string; id?: string; onDone: () => void; onCancel?: () => void; light?: boolean }) {
  const t = useTranslations("WeekQuestion"), [v, setV] = useState(first), [busy, setBusy] = useState(false), [err, setErr] = useState(""), box = useId(), left = MAX - v.length;
  const send = async () => {
    const body = emojify(v.trim());
    if (body.length < 2) return setErr(t("needWords"));
    setBusy(true); setErr("");
    const { error } = id ? await table().update({ body } as never).eq("id", id) : await table().insert({ week, author_id: uid, body } as never);
    setBusy(false);
    if (error && error.code !== "23505") return setErr(t("failed"));
    onDone(); onCancel?.();
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); void send(); }}>
      <label htmlFor={box} className="block text-[17px]">{label}</label>
      <textarea id={box} value={v} rows={3} maxLength={MAX} onChange={(e) => setV(e.target.value)} className={cn("mt-2.5 block w-full rounded-2xl border bg-transparent p-4 text-[17px] leading-relaxed outline-none focus:border-[#C9A46A]", light ? "border-current/25" : "border-white/30 bg-black/25")} />
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" disabled={busy || !v.trim()} className={cn(GOLD_BTN, light && "min-h-12 px-6 text-[16px]")}>{t(id ? "save" : "send")}</button>
        {onCancel && <button type="button" onClick={onCancel} className={link}>{t("cancel")}</button>}
        <span className="text-[15.5px] opacity-75">{left < 120 ? t("left", { n: left }) : id ? "" : t("seen")}</span>
      </div>
      {err && <p role="alert" className="mt-3 text-[16px] text-[#F0A79A]">{err}</p>}
    </form>
  );
}

function AnswerCard({ a, own, staff, uid, member, app, hearts, liked, onChange }: { a: Answer; own?: boolean; staff: boolean; uid: string | null; member: boolean; app?: boolean; hearts: number; liked: boolean; onChange: () => void }) {
  const t = useTranslations("WeekQuestion"), fmt = useFormatter(), [edit, setEdit] = useState(false), [sure, setSure] = useState(false), [told, setTold] = useState(""), who = a.author, short = a.body.length < 110;
  const small = "min-h-11 text-[15px] opacity-75 hover:opacity-100";
  const report = async () => { if (!uid) return; const { error } = await supabaseBrowser().from("reports").insert({ reporter_id: uid, target_type: "answer", target_id: a.id }); setTold(t(error ? "failed" : "reported")); };
  const face = <><Avatar src={who?.avatar_url} name={who?.display_name ?? "?"} size={42} /><span className="min-w-0"><span className="flex items-center gap-1.5 text-[16px]"><span className="truncate">{own ? t("you") : (who?.display_name ?? "—")}</span>{who?.venus_sign && <SignGlyph sign={who.venus_sign as Sign} className="h-4 w-4 shrink-0 text-gold" />}</span><span className="block text-[14px] opacity-65">{fmt.dateTime(new Date(a.created_at), { day: "numeric", month: "long" })}</span></span></>;
  return (
    <article className={cn("mb-5 break-inside-avoid rounded-[22px] border p-5 sm:p-6", own ? "border-[#C9A46A] bg-[#C9A46A]/10" : lineOf(app), a.hidden && "opacity-55")}>
      {edit ? <Write week={a.week} uid={a.author_id} id={a.id} first={a.body} label={t("yours")} light onDone={onChange} onCancel={() => setEdit(false)} /> : <>
        <p className={cn("break-words whitespace-pre-line", short ? "font-display text-[23px] leading-[1.25]" : "text-[17px] leading-relaxed")}><RichText text={a.body} /></p>
        <div className="mt-5 flex items-center justify-between gap-3">
          {who && !app ? <Link href={`/u/${who.handle}`} className="flex min-w-0 items-center gap-3">{face}</Link> : <span className="flex min-w-0 items-center gap-3">{face}</span>}
          <Like type="answer" id={a.id} count={hearts} liked={liked} userId={member ? uid : null} big />
        </div>
        {(own || staff || (uid && !own)) && <div className="mt-3 flex flex-wrap items-center gap-x-5">
          {own && <button type="button" onClick={() => setEdit(true)} className={small}>{t("edit")}</button>}
          {own && <button type="button" onClick={async () => { if (!sure) return setSure(true); await table().delete().eq("id", a.id); onChange(); }} className={small}>{t(sure ? "delSure" : "del")}</button>}
          {staff && !own && <button type="button" onClick={async () => { await table().update({ hidden: !a.hidden } as never).eq("id", a.id); onChange(); }} className={small}>{t(a.hidden ? "show" : "hide")}</button>}
          {uid && !own && !told && <button type="button" onClick={() => void report()} className={small}>{t("report")}</button>}
          {told && <span role="status" className="text-[15px]">{told}</span>}
        </div>}
      </>}
    </article>
  );
}

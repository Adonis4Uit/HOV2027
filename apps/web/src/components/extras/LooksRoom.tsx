"use client";
import { EmptyBox } from "@/components/ui/EmptyBox";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { shrinkImage } from "@/lib/shrink-image";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

type Look = { id: string; image: string; caption: string | null; by: string; votes: number; mine: boolean; voted: boolean };
type Mine = { id: string; image: string; caption: string | null; status: string; week: string };
const BADGES = [1, 3, 6, 12] as const;

/** Look of the week (members post a photo, everyone votes) and the style challenge of the month with badges. */
export function LooksRoom({ week, prev, month, challenge }: { week: string; prev: string; month: string; challenge: string }) {
  const t = useTranslations("Extras.looks");
  const lookOn = useFeature("lookOfWeek");
  const chOn = useFeature("challenges");
  const { user } = useAuth();
  const [looks, setLooks] = useState<Look[] | null>(null);
  const [winner, setWinner] = useState<Look | null>(null);
  const [mine, setMine] = useState<Mine[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [count, setCount] = useState(0);
  const [note, setNote] = useState("");
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const [w, p, c] = await Promise.all([sb.rpc("looks_week", { p_week: week }), sb.rpc("looks_week", { p_week: prev }), sb.rpc("challenge_count", { p_month: month })]);
    setLooks((w.data as Look[]) ?? []);
    setWinner(((p.data as Look[]) ?? [])[0] ?? null);
    setCount(Number(c.data ?? 0));
    if (user) {
      const [m, d] = await Promise.all([
        sb.from("looks").select("id, image, caption, status, week").eq("user_id", user.id).order("created_at", { ascending: false }).limit(12),
        sb.from("challenge_entries").select("month").eq("user_id", user.id),
      ]);
      setMine((m.data as Mine[]) ?? []);
      setDone(((d.data as { month: string }[]) ?? []).map((x) => x.month));
    }
  }, [week, prev, month, user]);
  useEffect(() => void load(), [load]);

  const vote = async (l: Look) => {
    if (!user) return;
    const sb = supabaseBrowser();
    setLooks((xs) => xs?.map((x) => (x.id === l.id ? { ...x, voted: !l.voted, votes: x.votes + (l.voted ? -1 : 1) } : x)) ?? null);
    if (l.voted) await sb.from("look_votes").delete().eq("look_id", l.id).eq("user_id", user.id);
    else {
      await sb.from("look_votes").insert({ look_id: l.id, user_id: user.id });
      track("lookOfWeek");
    }
  };
  const upload = async (f: File) => {
    if (!user) return;
    setBusy("up");
    setErr("");
    try {
      const small = await shrinkImage(f, 1400, 0.86);
      const path = `looks/${user.id}/${Date.now()}.jpg`;
      const sb = supabaseBrowser();
      const up = await sb.storage.from("media").upload(path, small, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const url = sb.storage.from("media").getPublicUrl(path).data.publicUrl;
      const ins = await sb.from("looks").insert({ user_id: user.id, image: url, caption: caption.trim().slice(0, 140) || null });
      if (ins.error) throw ins.error;
      setCaption("");
      track("lookOfWeek");
      await load();
    } catch {
      setErr(t("err"));
    }
    setBusy("");
  };
  const remove = async (id: string) => {
    await supabaseBrowser().from("looks").delete().eq("id", id);
    await load();
  };
  const finish = async () => {
    if (!user) return;
    setBusy("ch");
    const r = await supabaseBrowser().from("challenge_entries").upsert({ user_id: user.id, month, note: note.trim().slice(0, 300) || null }, { onConflict: "user_id,month" });
    if (!r.error) track("challenges");
    setBusy("");
    await load();
  };
  const doneNow = done.includes(month);

  return (
    <div className="mx-auto max-w-[1200px] space-y-14 hov-x">
      {chOn && (
        <section className="overflow-hidden rounded-3xl bg-[#0C0B0D] text-[#EDE6DA]">
          <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_1fr] md:p-8">
            <div>
              <p className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{t("chKicker")}</p>
              <p className="mt-3 font-display text-3xl leading-tight md:text-4xl">{challenge}</p>
              <p className="mt-3 text-sm text-[#EDE6DA]/70">{t("chCount", { n: count })}</p>
            </div>
            <div className="flex flex-col justify-center gap-3">
              {!user ? (
                <Link href="/login?next=/looks" className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#C9A46A] px-5 text-[10px] tracking-[0.2em] text-[#0C0B0D] uppercase"><Icon name="lock" className="h-4 w-4" /> {t("signIn")}</Link>
              ) : doneNow ? (
                <p className="flex items-center gap-2 rounded-2xl border border-[#C9A46A]/50 p-4 text-sm"><Icon name="check" className="h-5 w-5 text-[#C9A46A]" /> {t("chDone")}</p>
              ) : (
                <>
                  <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={t("chNote")} className="h-11 rounded-full border border-white/15 bg-transparent px-5 text-sm placeholder:text-white/40 focus:border-[#C9A46A] focus:outline-none" />
                  <button type="button" disabled={busy === "ch"} onClick={() => void finish()} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#C9A46A] px-5 text-[10px] tracking-[0.2em] text-[#0C0B0D] uppercase disabled:opacity-60"><Icon name="star" className="h-4 w-4" /> {t("chDo")}</button>
                </>
              )}
            </div>
          </div>
          {user && (
            <div className="flex flex-wrap items-center gap-3 border-t border-white/10 px-6 py-4 md:px-8">
              <span className="text-[10px] tracking-[0.24em] text-[#EDE6DA]/60 uppercase">{t("badges")}</span>
              {BADGES.map((b) => (
                <span key={b} title={t(`badge.${b}`)} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[11px]", done.length >= b ? "bg-[#C9A46A] text-[#0C0B0D]" : "border border-white/15 text-white/40")}>
                  <Icon name="star" className="h-3.5 w-3.5" /> {t(`badge.${b}`)}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {lookOn && (
        <>
          {winner && (
            <section className="grid items-center gap-6 rounded-3xl border border-gold/40 p-5 md:grid-cols-[220px_1fr] md:p-6">
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl"><Image src={winner.image} alt={winner.caption ?? t("winner")} fill sizes="220px" className="object-cover" /></div>
              <div>
                <p className="flex items-center gap-2 text-[11px] tracking-[0.28em] text-gold uppercase"><Icon name="star" className="h-4 w-4" /> {t("winner")}</p>
                <p className="mt-3 font-display text-3xl leading-tight">{winner.caption || t("noCaption")}</p>
                <p className="mt-2 text-sm text-muted">{t("by", { name: winner.by || t("someone") })} · {t("votes", { n: winner.votes })}</p>
              </div>
            </section>
          )}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-3xl">{t("weekTitle")}</h2>
              {user && (
                <div className="flex flex-wrap items-center gap-2">
                  <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={140} placeholder={t("caption")} className="h-11 w-56 max-w-full rounded-full border border-hairline bg-transparent px-5 text-sm focus:border-gold focus:outline-none" />
                  <button type="button" disabled={busy === "up"} onClick={() => file.current?.click()} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[10px] tracking-[0.2em] text-bg uppercase disabled:opacity-60"><Icon name="upload" className="h-4 w-4" /> {busy === "up" ? t("sending") : t("post")}</button>
                  <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
                </div>
              )}
            </div>
            {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
            {!user && <p className="mt-3 text-sm text-muted"><Link href="/login?next=/looks" className="underline decoration-gold underline-offset-4">{t("signIn")}</Link></p>}
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {looks === null && Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-ink/5" />)}
              {looks?.length === 0 && <EmptyBox className="col-span-full" icon="heart" title={t("empty")} />}
              {looks?.map((l) => (
                <figure key={l.id} className="group relative overflow-hidden rounded-2xl">
                  <div className="relative aspect-[3/4]"><Image src={l.image} alt={l.caption ?? ""} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" /></div>
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-10 text-white">
                    <p className="line-clamp-2 text-sm">{l.caption}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] opacity-80">{l.by || t("someone")}</span>
                      <button type="button" disabled={!user || l.mine} onClick={() => void vote(l)} className={cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs transition-colors", l.voted ? "bg-[#C9A46A] text-[#0C0B0D]" : "bg-white/15 backdrop-blur")} aria-pressed={l.voted}>
                        <Icon name="heart" className="h-3.5 w-3.5" /> {l.votes}
                      </button>
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
          {mine.length > 0 && (
            <section>
              <h2 className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("mine")}</h2>
              <ul className="mt-4 flex gap-3 overflow-x-auto pb-2">
                {mine.map((m) => (
                  <li key={m.id} className="w-32 shrink-0">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-xl"><Image src={m.image} alt="" fill sizes="128px" className="object-cover" /></div>
                    <p className="mt-1 truncate text-[10px] tracking-[0.14em] uppercase">{t(`status.${m.status}`)} · {m.week}</p>
                    <button type="button" onClick={() => void remove(m.id)} className="text-[11px] text-muted underline underline-offset-2 hover:text-ink">{t("remove")}</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

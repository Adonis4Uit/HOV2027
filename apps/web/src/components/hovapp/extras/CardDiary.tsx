"use client";
import { Speak } from "@/components/ui/Speak";
import { Mood } from "@/components/icons/Mood";
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useOracle } from "@/components/matrix/OracleProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { Gated, appSignIn } from "../Gate";
import { DiaryBook } from "./DiaryBook";
import { Flip3D } from "./Flip3D";

type Entry = { id?: string; day: string; card: number; mood: number | null; note: string | null };
const MOODS = [1, 2, 3, 4, 5];

/** Card diary: one card a day with your mood and a line of notes; statistics for Premium (or credits). */
export function CardDiary() {
  const t = useTranslations("Extras.diary");
  const locale = useLocale();
  const lang = pickLang(locale);
  const on = useFeature("cardDiary");
  const bookOn = useFeature("diaryBook");
  const backOn = useFeature("cardBack");
  const tb = useTranslations("DiaryBook");
  const { user } = useAuth();
  const { arcanum } = useOracle();
  const today = new Date().toISOString().slice(0, 10);
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [daily, setDaily] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return setRows([]);
    const sb = supabaseBrowser();
    const [d, a] = await Promise.all([
      sb.from("card_diary").select("id, day, card, mood, note").eq("user_id", user.id).order("day", { ascending: false }).limit(400),
      sb.from("app_daily_cards").select("day, card").eq("user_id", user.id).order("day", { ascending: false }).limit(60),
    ]);
    setRows((d.data as Entry[]) ?? []);
    setDaily(Object.fromEntries(((a.data as { day: string; card: number }[]) ?? []).map((x) => [x.day, x.card])));
  }, [user]);
  useEffect(() => void load(), [load]);

  const mine = rows?.find((r) => r.day === today) ?? null;
  const drawn = mine?.card ?? daily[today] ?? null;
  useEffect(() => setNote(mine?.note ?? ""), [mine?.note]);

  const save = async (patch: Partial<Entry>) => {
    if (!user) return;
    setBusy(true);
    const card = patch.card ?? drawn ?? 1 + Math.floor(Math.random() * 22);
    const sb = supabaseBrowser();
    const row = { user_id: user.id, day: today, card, deck: "house", mood: patch.mood ?? mine?.mood ?? null, note: (patch.note ?? note).trim().slice(0, 500) || null };
    const id = mine?.id ?? crypto.randomUUID();
    const { error } = mine?.id ? await sb.from("card_diary").update(row).eq("id", id) : await sb.from("card_diary").insert({ id, ...row });
    track("cardDiary");
    setBusy(false);
    if (!error) setRows((l) => [{ id, day: today, card: row.card, mood: row.mood, note: row.note }, ...(l ?? []).filter((r) => r.day !== today)]);
    if (navigator.onLine !== false) await load();
  };

  const stats = useMemo(() => {
    const list = rows ?? [];
    const by = new Map<number, { n: number; mood: number; m: number }>();
    for (const r of list) {
      const x = by.get(r.card) ?? { n: 0, mood: 0, m: 0 };
      x.n++;
      if (r.mood) { x.mood += r.mood; x.m++; }
      by.set(r.card, x);
    }
    const top = [...by.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 5);
    const days = new Set(list.map((r) => r.day));
    let streak = 0;
    for (let d = new Date(); days.has(d.toISOString().slice(0, 10)); d.setDate(d.getDate() - 1)) streak++;
    const moods = list.filter((r) => r.mood);
    const avg = moods.length ? moods.reduce((s, r) => s + (r.mood ?? 0), 0) / moods.length : 0;
    const best = [...by.entries()].filter(([, v]) => v.m >= 2).sort((a, b) => b[1].mood / b[1].m - a[1].mood / a[1].m)[0];
    // The card that came up three times or more in the last thirty days.
    const from = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), month = new Map<number, number>();
    for (const r of list) if (r.day >= from) month.set(r.card, (month.get(r.card) ?? 0) + 1);
    const back = [...month.entries()].filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1])[0];
    return { back, top, streak, avg, total: list.length, best };
  }, [rows]);

  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  if (!user)
    return (
      <div className="rounded-3xl border border-white/10 p-6 text-center">
        <p className="text-sm opacity-80">{t("signIn")}</p>
        <Link href={appSignIn("/hovapp/diary", "login")} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[color:var(--app-gold)] px-6 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase">{t("signInBtn")}</Link>
      </div>
    );
  const a = drawn ? arcanum(drawn) : null, ret = backOn && stats.back ? arcanum(stats.back[0]) : null;
  return (
    <div className="space-y-8">
      {ret && (
        <section className="rounded-3xl border border-[color:var(--app-gold)]/40 bg-[color:var(--app-gold)]/[0.07] p-5">
          <p className="font-display text-2xl leading-tight">{t("back.title")}</p>
          <p className="mt-2 text-[15px] leading-relaxed">{t("back.lead", { title: ret.full[lang], n: stats.back![1] })}</p>
          <dl className="mt-4 space-y-3 text-[15px] leading-relaxed"><div><dt className="text-[color:var(--app-gold)]">{t("back.gift")}</dt><dd>{ret.style[lang]}</dd></div><div><dt className="text-[color:var(--app-gold)]">{t("back.shadow")}</dt><dd>{ret.shadow[lang]}</dd></div></dl>
          <p className="mt-4 text-[15px] leading-relaxed opacity-80">{t("back.ask")}</p>
        </section>
      )}
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("today")}</p>
        <div className="mt-4 grid grid-cols-[120px_1fr] items-start gap-5 sm:grid-cols-[150px_1fr]">
          <Flip3D a={a ?? arcanum(1 + (new Date().getDate() % 22))} lang={lang} open={!!a} label={t("draw")} onTurn={() => void save({ card: 1 + Math.floor(Math.random() * 22) })} />
          <div className="min-w-0">
            {a ? (
              <>
                <p className="font-mono text-[11px] text-[color:var(--app-gold)]">{a.numeral}</p>
                <p className="font-display text-2xl leading-tight"><CardName t={a.full[lang]} /></p>
                <p className="mt-2 text-sm leading-relaxed opacity-75">{a.style[lang]}</p>
              </>
            ) : (
              <p className="text-sm leading-relaxed opacity-75">{t("drawLead")}</p>
            )}
          </div>
        </div>
        {a && (
          <div className="mt-5 space-y-3">
            <p className="text-sm">{t("mood")}</p>
            <div className="flex gap-2">
              {MOODS.map((m, i) => (
                <button key={m} type="button" disabled={busy} onClick={() => void save({ mood: i + 1 })} aria-pressed={mine?.mood === i + 1} aria-label={t(`moods.${i + 1}`)} className={cn("flex h-12 w-12 items-center justify-center rounded-full border text-2xl transition-transform", mine?.mood === i + 1 ? "scale-110 border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/20" : "border-white/15")}><Mood n={m} className="h-7 w-7" /></button>
              ))}
            </div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} placeholder={t("notePh")} className="w-full rounded-2xl border border-white/15 bg-transparent p-4 text-sm focus:border-[color:var(--app-gold)] focus:outline-none" /><Speak value={note} max={500} onText={setNote} />
            <button type="button" disabled={busy} onClick={() => void save({ note })} className="flex min-h-11 w-full items-center justify-center rounded-full bg-[color:var(--app-gold)] px-5 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase disabled:opacity-60">{busy ? "…" : t("save")}</button>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("stats")}</h2>
        <Gated kind="cardStats" className="mt-3">
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl border border-white/10 p-3"><p className="font-display text-3xl">{stats.total}</p><p className="text-[11px] tracking-[0.09em] uppercase opacity-70">{t("total")}</p></div>
            <div className="rounded-2xl border border-white/10 p-3"><p className="font-display text-3xl">{stats.streak}</p><p className="text-[11px] tracking-[0.09em] uppercase opacity-70">{t("streak")}</p></div>
            <div className="rounded-2xl border border-white/10 p-3"><p className="flex h-9 items-center justify-center font-display text-3xl">{stats.avg ? <Mood n={stats.avg} className="h-8 w-8 text-[color:var(--app-gold)]" label={t(`moods.${Math.round(stats.avg)}`)} /> : "–"}</p><p className="text-[11px] tracking-[0.09em] uppercase opacity-70">{t("avgMood")}</p></div>
          </div>
          {stats.top.length > 0 && (
            <ul className="mt-4 space-y-2">
              {stats.top.map(([n, v]) => (
                <li key={n} className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-3 text-sm">
                  <span className="font-mono text-xs text-[color:var(--app-gold)]">{arcanum(n).numeral}</span>
                  <span className="min-w-0">
                    <span className="block truncate"><CardName t={arcanum(n).full[lang]} /></span>
                    <span className="mt-1 block h-1.5 rounded-full bg-white/10"><span className="block h-full rounded-full bg-[color:var(--app-gold)]" style={{ width: `${(v.n / stats.top[0]![1].n) * 100}%` }} /></span>
                  </span>
                  <span className="text-right font-mono text-xs">{v.n}</span>
                </li>
              ))}
            </ul>
          )}
          {stats.best && <p className="mt-4 rounded-2xl border border-[color:var(--app-gold)]/40 p-4 text-sm leading-relaxed">{t("bestCard", { card: arcanum(stats.best[0]).full[lang] })}</p>}
        </Gated>
      </section>

      {bookOn && rows && rows.length > 0 && (
        <DiaryBook
          labels={{ title: tb("title"), open: tb("open"), close: tb("close"), prev: tb("prev"), next: tb("next"), empty: tb("empty"), page: tb.raw("page") as string }}
          pages={rows.slice(0, 120).map((r) => { const c = arcanum(r.card); return { day: r.day, date: new Date(`${r.day}T12:00:00`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }), title: c.full[lang], numeral: c.mark ?? c.numeral, image: typeof c.image === "string" ? c.image : c.image.src, mood: r.mood ? t(`moods.${r.mood}`) : "", note: r.note }; })}
        />
      )}

      {rows && rows.length > 0 && (
        <section>
          <h2 className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("history")}</h2>
          <ul className="mt-3 divide-y divide-white/10">
            {rows.slice(0, 40).map((r) => (
              <li key={r.day} className="flex items-start gap-3 py-3 text-sm">
                <span className="w-16 shrink-0 text-xs opacity-60">{new Date(`${r.day}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short" })}</span>
                <span className="min-w-0 flex-1"><span className="font-display text-base"><CardName t={arcanum(r.card).full[lang]} /></span>{r.note && <span className="mt-0.5 block text-xs leading-relaxed opacity-70">{r.note}</span>}</span>
                {r.mood && <Mood n={r.mood} className="h-6 w-6 shrink-0 text-[color:var(--app-gold)]" label={t(`moods.${r.mood}`)} />}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

"use client";
/**
 * Readings in levels (N68, 25/12/2026). Under a free reading: a deeper one, an even deeper one, and «talk with your cards».
 * Written by the edge function `hov-deep`, paid in Venus Point on the server (prices: Admin › HOV APP › Access › Deep readings),
 * switched on and off per room (Admin › Tarot › Rooms). A failed reading gives the points back by itself.
 */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { appSignIn } from "@/components/hovapp/Gate";
import { useAppAccount } from "@/components/hovapp/useAppAccount";
import { printDeep } from "@/components/hovapp/DeepReading";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { ACCESS_DEFAULT, type Gate } from "@/lib/app-access";
import { cn } from "@/lib/cn";
import { cleanReport } from "@/lib/gen-text";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { type DeepKind, type DeepOut, type DeepOuts, talkPairs } from "@/lib/tarot-log";
import { track } from "@/lib/track";
import { DelicateNote, useDelicate } from "@/components/ui/Delicate";

export type About = "tarot" | "number" | "matrix";
type Out = { title: string; body: string; /** The saved reading, when it can take the stars. */ id?: string };
type Answer = { ok: boolean; rate?: boolean; error?: string; id?: string; title?: string; body?: string; answer?: string; cost?: number; credits?: number };
const ERR = ["cap", "credits", "premium", "limit", "off", "ai", "closed", "auth", "join"];
const BTN = "inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-[#C9A46A] px-7 text-center text-[16.5px] leading-tight text-[#1A0A14] transition-colors hover:bg-[#dcbb83] disabled:opacity-60";

/** Titles and paragraphs, never HTML from outside. */
export function LongText({ text }: { text: string }) {
  return <div className="space-y-4 text-[17.5px] leading-[1.75]">{cleanReport(text).replace(/^(## .+)\n(?!\n)/gm, "$1\n\n").split(/\n{2,}|\n(?=## )/).map((p, i) => { const s = p.trim(); return !s ? null : s.startsWith("## ") ? <h4 key={i} className="pt-5 font-display text-[1.7rem] leading-tight text-balance">{s.slice(3)}</h4> : <p key={i} className="whitespace-pre-line">{s.replace(/\*\*/g, "")}</p>; })}</div>;
}

/** One to five stars under a finished reading (E12): they stay with the reading, the dashboard sees only the averages. */
function Stars({ id, line }: { id: string; line: string }) {
  const t = useTranslations("Levels.stars"), on = useFeature("deepStars"), [n, setN] = useState(0), [st, setSt] = useState<"" | "ok" | "bad">("");
  if (!on) return null;
  const give = async (v: number) => { setN(v); const { error } = await supabaseBrowser().rpc("deep_stars", { p_id: id, p_stars: v }); setSt(error ? "bad" : "ok"); };
  return (
    <fieldset className={cn("mt-7 max-w-3xl border-t pt-5", line)}>
      <legend className="sr-only">{t("ask")}</legend>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2"><span className="text-[17px]" aria-hidden>{t("ask")}</span><span className="flex">{[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-pressed={n === v} aria-label={t("n", { n: v })} onClick={() => void give(v)} className={cn("grid h-12 w-12 place-items-center text-[26px] leading-none transition-transform hover:scale-110", v <= n ? "text-[#C9A46A]" : "opacity-40")}>★</button>)}</span></div>
      <p role="status" className="mt-1 min-h-6 text-[16px] opacity-80">{st === "ok" ? t("thanks") : st === "bad" ? t("bad") : ""}</p>
    </fieldset>
  );
}

export function Levels({ about, couture = false, subject, asked = "", data, show, gates, app, dark = true, path, onLeave, onOrder, had, onOut, className }: {
  about: About; /** Read for clothes and style. */ couture?: boolean; subject: string; /** The question written by the member, if there is one. */ asked?: string; /** What the free reading already knows: only this is sent. */ data: Record<string, unknown>;
  show: { deep: boolean; deeper: boolean; talk: boolean }; gates?: Record<string, Gate>; app?: boolean; dark?: boolean; /** Where to come back after signing in. */ path: string; onLeave?: () => void; /** A written level is asked for. */ onOrder?: () => void; /** Texts already paid for this same reading: shown at once, never sold again. */ had?: DeepOuts; /** A text has arrived (or the talk has grown). */ onOut?: (k: DeepKind, o: DeepOut) => void; className?: string;
}) {
  const t = useTranslations("Levels"), locale = useLocale(), on = useFeature("ai"), { account, premium, vip, tester, unlimited, loading, refresh } = useAppAccount(), id = useId();
  const [busy, setBusy] = useState<"" | "deep" | "deeper" | "talk">(""), [err, setErr] = useState(""), [out, setOut] = useState<Partial<Record<"deep" | "deeper", Out>>>({});
  const [ask, setAsk] = useState(""), [chat, setChat] = useState<{ q: string; a: string }[]>([]), conv = useRef<string | null>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!had) return;
    setOut((o) => ({ ...(had.deep ? { deep: { title: had.deep.title, body: had.deep.body } } : {}), ...(had.deeper ? { deeper: { title: had.deeper.title, body: had.deeper.body } } : {}), ...o }));
    if (had.talk) { conv.current ??= had.talk.id ?? null; const p = talkPairs(had.talk.body); setChat((c) => (c.length ? c : p)); }
  }, [had]);
  const dl = useDelicate(asked), dq = useDelicate(ask);
  const levels = (["deep", "deeper"] as const).filter((k) => show[k]);
  // A question that gets the ready words is not sent to the AI, and costs nothing.
  if (!on || dl.ready || (!levels.length && !show.talk)) return null;
  const g = (k: string): Gate => gates?.[`deep.${k}`] ?? ACCESS_DEFAULT[`deep.${k}`] ?? { mode: "credits", cost: 10, per: "use" };
  const free = (x: Gate) => x.mode === "free" || vip || tester || unlimited || (premium && (x.mode === "premium" || x.mode === "either"));
  const kind = (k: "deep" | "deeper") => `${about}${k === "deeper" ? "plus" : ""}`;
  const price = (x: Gate) => (free(x) ? t("free") : t("cost", { n: x.cost }));
  const call = async (body: Record<string, unknown>): Promise<Answer> => {
    try {
      const { data: s } = await supabaseBrowser().auth.getSession(), tok = s.session?.access_token;
      const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-deep`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify({ subject, lang: locale, style: couture, data, ...body }) });
      return (await r.json()) as Answer;
    } catch { return { ok: false, error: "net" }; }
  };
  const fail = (j: Answer, x: Gate) => setErr(t(`err.${ERR.includes(j.error ?? "") ? j.error! : "net"}`, { cost: j.cost ?? x.cost, n: j.credits ?? account?.credits ?? 0 }));
  const write = async (k: "deep" | "deeper") => {
    setBusy(k); setErr(""); track(`level.${k}`); onOrder?.();
    const j = await call({ kind: kind(k) });
    if (j.ok && j.body) { setOut((o) => ({ ...o, [k]: { title: j.title || subject, body: j.body!, ...(j.rate && j.id ? { id: j.id } : {}) } })); onOut?.(k, { id: j.id, title: j.title || subject, body: j.body! }); void refresh(); requestAnimationFrame(() => document.getElementById(`${id}-${k}`)?.scrollIntoView({ behavior: "smooth", block: "start" })); } else fail(j, g(kind(k)));
    setBusy("");
  };
  const talk = async (text: string) => {
    const q = text.trim(); if (q.length < 3 || busy || dq.ready) return;
    setBusy("talk"); setErr(""); setAsk(q); track("level.talk"); onOrder?.();
    const j = await call({ kind: "talk", about, q, ...(conv.current ? { id: conv.current } : {}) });
    if (j.ok && j.answer) { conv.current = j.id ?? conv.current; const all = [...chat, { q, a: j.answer }]; setChat(all); onOut?.("talk", { id: conv.current ?? undefined, title: subject, body: all.map((x) => `## ${x.q}\n\n${x.a}`).join("\n\n") }); setAsk(""); void refresh(); requestAnimationFrame(() => box.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })); } else fail(j, g("talk"));
    setBusy("");
  };
  const line = dark ? "border-white/20" : "border-hairline", gold = dark ? "text-[#E3C98F]" : "text-gold", v = couture ? "style" : "life", tg = g("talk");
  const enter = <Link href={app ? appSignIn(path) : `/login?next=${encodeURIComponent(path)}`} onClick={onLeave} className={BTN}>{t("join")}</Link>;
  return (
    <section className={cn("mt-20", className)} data-levels={about}>
      <h2 className="font-display text-[clamp(1.8rem,4.4vw,2.7rem)] leading-[1.05] text-balance">{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-90">{t("lead")}</p>
      {!account && !loading ? <div className="mt-7">{enter}<p className="mt-3 max-w-xl text-[15.5px] opacity-75">{t("joinText")}</p></div> : account && !vip && !unlimited && <p className="mt-4 text-[16px] opacity-80">{tester ? t("tester") : t("balance", { n: account.credits })}</p>}
      {err && <p role="alert" className={cn("mt-6 max-w-2xl rounded-2xl border px-5 py-4 text-[16.5px]", dark ? "border-[#E7A7A0]/60 text-[#FAD7D2]" : "border-red-700/40 text-red-800")}>{err} {/Venus Point/.test(err) && account && !free(g("tarot")) && <Link href="/hovapp/me#premium" className="underline underline-offset-4">{t("get")}</Link>}</p>}

      {levels.map((k) => {
        const x = g(kind(k)), o = out[k];
        return (
          <article key={k} id={`${id}-${k}`} className={cn("mt-8 scroll-mt-24 border-t pt-7", line)}>
            {o ? <>
              <p className={cn("text-[16px]", gold)}>{t(`${k}.name`)}</p>
              <h3 className="mt-1 font-display text-[clamp(1.9rem,5vw,3rem)] leading-tight text-balance">{o.title}</h3>
              <div className="mt-5 max-w-3xl"><LongText text={o.body} /></div>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="button" onClick={() => printDeep(o.title, o.body, t(`${k}.name`))} className={cn("inline-flex min-h-12 items-center gap-2.5 rounded-full border px-6 text-[16px]", line)}><Icon name="journal" className="h-4 w-4" />{t("pdf")}</button><Link href="/hovapp/me#deep" className="text-[16px] underline underline-offset-4">{t("saved")}</Link></div>
              {o.id && <Stars id={o.id} line={line} />}
            </> : (
              <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-12">
                <div><h3 className="font-display text-[1.75rem] leading-tight">{t(`${k}.name`)}</h3><p className="mt-2 max-w-2xl text-[17px] leading-relaxed opacity-90">{t(`${k}.${about}.${v}`)}</p></div>
                {account && <button type="button" disabled={!!busy || (x.mode === "premium" && !free(x))} onClick={() => void write(k)} className={cn(BTN, "w-full md:w-auto md:min-w-64")}>{busy === k ? t("writing") : `${t("write")} · ${price(x)}`}</button>}
              </div>
            )}
            {busy === k && <div role="status" className="mt-6 max-w-xl"><div className={cn("h-1 overflow-hidden rounded-full", dark ? "bg-white/15" : "bg-black/10")}><div className="h-full w-1/3 animate-[hov-deep_1.6s_ease-in-out_infinite] rounded-full bg-[#C9A46A]" /></div><p className="mt-3 text-[16px] opacity-80">{t(k === "deep" ? "wait" : "waitLong")}</p></div>}
          </article>
        );
      })}

      {show.talk && (
        <article className={cn("mt-8 border-t pt-7", line)}>
          <h3 className="font-display text-[1.75rem] leading-tight">{t(`talk.${about}`)}</h3>
          <p className="mt-2 max-w-2xl text-[17px] leading-relaxed opacity-90">{t("talk.text")} {t("talk.auto")}</p>
          {chat.length > 0 && <div ref={box} aria-live="polite" className="mt-7 max-w-3xl space-y-7">{chat.map((c, i) => <div key={i}><p className={cn("ml-auto w-fit max-w-[88%] rounded-[20px] rounded-br-[6px] px-5 py-3 text-[17px]", dark ? "bg-white/12" : "bg-black/[0.06]")}>{c.q}</p><p className="mt-4 text-[17.5px] leading-[1.75] whitespace-pre-line">{c.a}</p></div>)}</div>}
          {account && <>
            {!chat.length && <ul className="mt-6 flex flex-wrap gap-2.5">{([1, 2, 3] as const).map((i) => { const q = t(`talk.${about}Ask.${v}${i}`); return <li key={i}><button type="button" disabled={!!busy} onClick={() => setAsk(q)} className={cn("min-h-12 rounded-full border px-5 py-2 text-left text-[16px] leading-snug", line)}>{q}</button></li>; })}</ul>}
            <form onSubmit={(e) => { e.preventDefault(); void talk(ask); }} className="mt-6 grid max-w-3xl gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <label htmlFor={`${id}-q`} className="block"><span className="mb-2 block text-[16px] opacity-85">{t("talk.label")}</span><textarea id={`${id}-q`} value={ask} rows={2} maxLength={400} onChange={(e) => setAsk(e.target.value)} className={cn("block w-full resize-none rounded-[18px] border bg-transparent px-5 py-3.5 text-[17px] leading-relaxed", line)} /></label>
              <button type="submit" disabled={!!busy || dq.ready || ask.trim().length < 3 || (tg.mode === "premium" && !free(tg))} className={BTN}>{busy === "talk" ? t("talk.busy") : `${t("talk.send")} · ${price(tg)}`}</button>
            </form>
            {dq.kind && <DelicateNote kind={dq.kind} dark={dark} other={dq.ready} className="mt-5 max-w-3xl" />}
          </>}
        </article>
      )}
    </section>
  );
}

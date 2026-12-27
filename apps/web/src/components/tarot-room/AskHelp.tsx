"use client";
// F18 «Help me ask the question»: what is on your mind → three questions, each with its spread. Without AI; the AI is one more button, only when it is switched on in the dashboard.
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { DelicateNote, useDelicate } from "@/components/ui/Delicate";
import { cn } from "@/lib/cn";
import type { Room, Spread } from "@/lib/spreads";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { ROOM_BTN, SpreadMap } from "./kit";

type Row = { q: string; spread: string };
export function AskHelp({ room, spreads, full, ai, onPick }: { room: Room; spreads: Spread[]; full: boolean; ai: boolean; onPick: (r: Row) => void }) {
  const t = useTranslations("TarotRoom.ask"), lang = pickLang(useLocale()), { user } = useAuth(), [open, setOpen] = useState(false), [text, setText] = useState(""), [rows, setRows] = useState<Row[] | null>(null), [busy, setBusy] = useState(""), [msg, setMsg] = useState(""), dl = useDelicate(text);
  const go = async (byAi: boolean) => {
    if (!text.trim()) return; setBusy(byAi ? "ai" : "go"); setMsg("");
    try {
      const { data } = byAi ? await supabaseBrowser().auth.getSession() : { data: null };
      const r = byAi ? await fetch(`${SUPABASE_URL}/functions/v1/hov-ask`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${data?.session?.access_token ?? ""}` }, body: JSON.stringify({ op: "help", text, room, lang, spreads: spreads.map((s) => ({ id: s.id, name: s.name.en, when: s.when.en })) }) })
        : await fetch("/api/tarot-ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, room, lang, full }) });
      const j = (await r.json()) as { rows?: Row[]; error?: string }, good = (j.rows ?? []).filter((x) => x.q && spreads.some((s) => s.id === x.spread)); if (!good.length) throw new Error(j.error ?? "empty");
      setRows(good); track("ask.help");
    } catch (e) { setMsg(t(String((e as Error).message) === "many" ? "many" : "bad")); } finally { setBusy(""); }
  };
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex min-h-12 items-center text-[17px] underline decoration-[#C9A46A] underline-offset-[7px] hover:text-[#F0D9A4]">{t("open")}</button>;
  return (
    <section aria-label={t("open")} className="hov-rise mt-5 rounded-[20px] border border-[#C9A46A]/45 bg-black/25 p-5 sm:p-6">
      <label htmlFor="ask-help" className="block font-display text-[1.45rem] leading-tight">{t("title")}</label>
      <textarea id="ask-help" autoFocus rows={3} maxLength={500} value={text} onChange={(e) => { setText(e.target.value); setRows(null); }} placeholder={t("ph")} className="mt-3 block w-full resize-none rounded-[14px] border border-white/25 bg-black/25 p-4 text-[17px] leading-relaxed outline-none placeholder:text-white/45 focus:border-[#C9A46A]" />
      <p className="mt-2 text-[15px] leading-relaxed text-white/65">{t(ai && user ? "noteAi" : "note")}</p>
      {dl.kind && <DelicateNote kind={dl.kind} dark other={dl.stop} className="mt-4" />}
      {!dl.stop && !rows && <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2"><button type="button" disabled={!!busy || !text.trim()} onClick={() => void go(false)} className={ROOM_BTN}>{busy === "go" ? t("wait") : t("go")}</button><button type="button" onClick={() => setOpen(false)} className="min-h-12 text-[16px] underline underline-offset-4 opacity-80">{t("close")}</button></div>}
      {rows && !dl.stop && (
        <div aria-live="polite" className="mt-5"><p className="text-[16px] text-[#E3C98F]">{t("three")}</p>
          <ul className="mt-2 divide-y divide-white/15">{rows.map((r) => { const s = spreads.find((x) => x.id === r.spread)!; return (
            <li key={r.q}><button type="button" onClick={() => { onPick(r); setOpen(false); }} className="group grid w-full grid-cols-[64px_minmax(0,1fr)] items-center gap-4 py-4 text-left"><SpreadMap pos={s.pos} figure={s.figure} className="h-12 w-full" /><span className="min-w-0"><span className="block font-display text-[1.3rem] leading-snug group-hover:text-[#F0D9A4]">{r.q}</span><span className="mt-1 block text-[15.5px] leading-snug text-white/70">{s.name[lang]}</span></span></button></li>); })}</ul>
          <div className="mt-2 flex flex-wrap items-center gap-x-6">{ai && user && <button type="button" disabled={!!busy} onClick={() => void go(true)} className="min-h-12 text-[16px] underline decoration-[#C9A46A] underline-offset-[6px]">{busy === "ai" ? t("wait") : t("ai")}</button>}<button type="button" onClick={() => { onPick({ q: text.trim().replace(/\s+/g, " ").slice(0, 240), spread: "" }); setOpen(false); }} className="min-h-12 text-[16px] underline underline-offset-4 opacity-80">{t("mine")}</button></div>
        </div>
      )}
      {msg && <p role="alert" className={cn("mt-3 text-[16px] text-[#F3B8A8]")}>{msg}</p>}
    </section>
  );
}

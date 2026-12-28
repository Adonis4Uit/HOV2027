"use client";
// The team's notices on Telegram (N95): connect one's own chat with a button, try it, pause it, forget it. With `cfg` (Admin › Notifications) also what the administration decides: the bot, on or off, how much is written there.
import { useLocale } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/admin/Toaster";
import { TelegramCommands } from "@/components/admin/TelegramGuide";
import { Icon } from "@/components/icons/Icon";
import { ChatIcon } from "@/components/icons/SocialIcons";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { setSetting } from "@/lib/save-setting";
import { tgBot, tgDo, tgLink, tgMe, tgSet, type TgBot, type TgCfg, type TgMe } from "@/lib/telegram";

const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const T = {
  t: l("Powiadomienia na Telegramie", "Notices on Telegram", "Avvisi su Telegram"),
  d: l("Gdy ktoś czeka przy stole albo dzieje się coś, co zaznaczysz wyżej, bot pisze do Ciebie na Telegramie. Jeden przycisk otwiera właściwą stronę.", "When somebody waits at the table, or something you tick above happens, the bot writes to you on Telegram. One button opens the right page.", "Quando qualcuno aspetta al tavolo, o succede qualcosa che hai spuntato qui sopra, il bot ti scrive su Telegram. Un pulsante apre la pagina giusta."),
  dDesk: l("Gdy ktoś czeka przy stole na żywo, bot pisze do Ciebie na Telegramie, a jeden przycisk otwiera stół.", "When somebody waits at the live table, the bot writes to you on Telegram, and one button opens the table.", "Quando qualcuno aspetta al tavolo dal vivo, il bot ti scrive su Telegram e un pulsante apre il tavolo."),
  link: l("Połącz Telegram", "Connect Telegram", "Collega Telegram"), again: l("Otwórz Telegram", "Open Telegram", "Apri Telegram"),
  now: l("W Telegramie naciśnij START. Ta strona zauważy to sama.", "In Telegram press START. This page notices it by itself.", "In Telegram premi AVVIA (Start). Questa pagina se ne accorge da sola."),
  on: l("Połączono z {n}", "Connected to {n}", "Collegato a {n}"), off: l("Wstrzymane ({n})", "Paused ({n})", "In pausa ({n})"), you: l("Twoim czatem", "your chat", "la tua chat"),
  test: l("Wypróbuj teraz", "Try it now", "Prova adesso"), pause: l("Wstrzymaj", "Pause", "Metti in pausa"), resume: l("Włącz z powrotem", "Switch on again", "Riattiva"), drop: l("Odłącz", "Disconnect", "Scollega"), sure: l("Na pewno odłączyć?", "Disconnect for sure?", "Scollegare davvero?"),
  sent: l("Wysłane. Zajrzyj do Telegrama.", "Sent. Look at Telegram.", "Inviato. Guarda Telegram."), wait: l("Poczekaj dziesięć sekund i spróbuj znowu.", "Wait ten seconds and try again.", "Aspetta dieci secondi e riprova."), bad: l("Nie udało się. Spróbuj za chwilę.", "It did not work. Try again in a moment.", "Non ha funzionato. Riprova fra poco."), saved: l("Zapisane", "Saved", "Salvato"), done: l("Telegram połączony", "Telegram is connected", "Telegram è collegato"),
  bot: l("Bot House of Venus", "The House of Venus bot", "Il bot di House of Venus"),
  s1: l("Nie ma jeszcze bota. Tworzy się go w Telegramie w dwie minuty:", "There is no bot yet. It is made in Telegram in two minutes:", "Il bot non c'è ancora. Si crea in Telegram in due minuti:"),
  s: [
    l("W Telegramie otwórz @BotFather i napisz /newbot.", "In Telegram open @BotFather and write /newbot.", "In Telegram apri @BotFather e scrivi /newbot."),
    l("Podaj nazwę (House of Venus · Zespół) i adres kończący się na «bot».", "Give it a name (House of Venus · Team) and an address that ends in «bot».", "Dagli un nome (House of Venus · Team) e un indirizzo che finisce con «bot»."),
    l("BotFather da Ci token. Wklej go tylko w Supabase, w sekretach funkcji, pod nazwą TELEGRAM_BOT_TOKEN. Nigdy tutaj ani na czacie.", "BotFather gives you a token. Paste it only in Supabase, in the secrets of the functions, with the name TELEGRAM_BOT_TOKEN. Never here, never in a chat.", "BotFather ti dà un token. Incollalo solo in Supabase, nei segreti delle funzioni, con il nome TELEGRAM_BOT_TOKEN. Mai qui e mai in una chat."),
    l("Wróć tutaj i naciśnij «Sprawdź».", "Come back here and press «Check».", "Torna qui e premi «Controlla»."),
  ],
  guide: l("Przewodnik krok po kroku", "Step-by-step guide", "Guida passo per passo"), cmds: l("Co mogę napisać do bota", "What I can write to the bot", "Che cosa posso scrivere al bot"),
  secrets: l("Otwórz sekrety w Supabase", "Open the secrets in Supabase", "Apri i segreti in Supabase"), check: l("Sprawdź", "Check", "Controlla"), prep: l("Przygotuj bota", "Get the bot ready", "Prepara il bot"),
  prepT: l("Bot {n} istnieje. Jedno naciśnięcie i zacznie odpowiadać.", "The bot {n} exists. One press and it starts to answer.", "Il bot {n} c'è. Un tocco e comincia a rispondere."), ready: l("Bot {n} działa", "The bot {n} is working", "Il bot {n} funziona"), readyT: l("Bot gotowy", "The bot is ready", "Bot pronto"),
  wrong: l("Telegram nie rozpoznaje tego tokenu. Skopiuj go jeszcze raz z BotFathera.", "Telegram does not recognise this token. Copy it again from BotFather.", "Telegram non riconosce questo token. Copialo di nuovo da BotFather."), none: l("Usługa jeszcze nie odpowiada. Spróbuj za chwilę.", "The service does not answer yet. Try again in a moment.", "Il servizio non risponde ancora. Riprova fra poco."),
  use: l("Wysyłaj powiadomienia zespołu na Telegram", "Send the team's notices on Telegram", "Manda gli avvisi del team su Telegram"),
  detail: l("Pisz tam też imię i pytanie klientki", "Write there also the client's name and question", "Scrivi lì anche il nome e la domanda della cliente"), detailT: l("Wyłączone: Telegram dowiaduje się tylko, że ktoś czeka. Imię i pytanie widać dopiero w panelu. Jeśli to włączysz, dopisz Telegram do polityki prywatności.", "Off: Telegram only learns that somebody is waiting. The name and the question are seen in the panel. If you switch it on, add Telegram to the privacy policy.", "Spento: Telegram sa solo che qualcuno aspetta. Nome e domanda si vedono nel pannello. Se lo accendi, aggiungi Telegram all'informativa sulla privacy."),
};
const BTN = "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-6 text-center text-[16px] leading-tight transition-opacity disabled:opacity-50", FULL = cn(BTN, "bg-[#1F6F9A] text-white hover:opacity-90"), LINE = cn(BTN, "border border-current/25 hover:border-current/60"), CHECK = "flex min-h-12 cursor-pointer items-start gap-3 py-1.5 text-[16px] leading-snug";
const SECRETS = "https://supabase.com/dashboard/project/kwtphyuywrnlxulanqsd/functions/secrets";

export function TelegramCard({ cfg, className }: { /** Only in the administration. */ cfg?: TgCfg; className?: string }) {
  const L = useLocale() as "pl", t = (x: { pl: string; en: string; it: string }, n = "") => (x[L] ?? x.en).replace("{n}", n), toast = useToast(), [bot, setBot] = useState<TgBot | null | undefined>(), [me, setMe] = useState<TgMe | null>(null), [set, setSet] = useState(cfg), [open, setOpen] = useState<string | null>(null), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), linked = useRef(false);
  const look = useCallback(async () => { const [b, m] = await Promise.all([tgBot(), tgMe()]); setBot(b); setMe(m); linked.current = m.linked; }, []);
  useEffect(() => { void look(); }, [look]);
  // After the button: the page asks by itself whether START has been pressed.
  useEffect(() => {
    if (!open) return;
    let n = 0;
    const ask = async () => { if (++n > 100) return setOpen(null); if (document.visibilityState !== "visible") return; const m = await tgMe(); if (m.linked && !linked.current) { linked.current = true; setMe(m); setOpen(null); toast(t(T.done)); } }, id = window.setInterval(() => void ask(), 3000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const run = async (f: () => Promise<void>) => { setBusy(true); try { await f(); } finally { setBusy(false); } };
  const link = () => run(async () => { const tab = window.open("", "_blank"), url = bot?.bot ? await tgLink(bot.bot, L) : null; if (!url) { tab?.close(); return toast(t(T.bad), "error"); } if (tab) { tab.opener = null; tab.location.href = url; } setOpen(url); });
  const change = (on: boolean | null) => run(async () => { const m = await tgSet(on); if (!m) return toast(t(T.bad), "error"); linked.current = m.linked; setMe(m); setSure(false); });
  const save = async (next: TgCfg) => { const was = set; setSet(next); const r = await setSetting("telegram", next); if (r.ok) toast(t(T.saved)); else { setSet(was); toast(t(T.bad), "error"); } };
  const go = bot?.ready && bot.hooked && (set ? set.on : bot.on), name = bot?.bot ? `@${bot.bot}` : "";
  // At the desk nothing is shown until the bot exists.
  if (bot === undefined || !me || (!cfg && !go && !me.linked)) return null;
  return (
    <section className={cn("rounded-[20px] border border-current/15 px-6 py-6", className)}>
      <h2 className="flex items-center gap-3.5 font-display text-[1.6rem] leading-tight"><span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1F6F9A] text-white"><ChatIcon on="telegram" className="h-5.5 w-5.5" /></span>{t(T.t)}</h2>
      <p className="mt-3 max-w-3xl text-[16px] leading-relaxed opacity-80">{t(cfg ? T.d : T.dDesk)}</p>
      {cfg && <p className="mt-4"><Link href="/admin/guides/telegram" className={LINE}><Icon name="journal" className="h-4.5 w-4.5" />{t(T.guide)}</Link></p>}
      {go && (
        <div className="mt-5">
          {me.linked ? <><p className="flex items-center gap-2.5 text-[16.5px]"><span aria-hidden className={cn("h-3 w-3 shrink-0 rounded-full", me.active ? "bg-emerald-500" : "bg-current/30")} />{t(me.active ? T.on : T.off, me.name || t(T.you))}</p>
            <div className="mt-4 flex flex-wrap gap-2.5">{me.active && <button type="button" disabled={busy} onClick={() => void run(async () => { const r = await tgDo("test"); toast(t(r === "ok" ? T.sent : r === "wait" ? T.wait : T.bad), r === "ok" ? undefined : "error"); if (r === "err") await look(); })} className={FULL}>{t(T.test)}</button>}<button type="button" disabled={busy} onClick={() => void change(!me.active)} className={LINE}>{t(me.active ? T.pause : T.resume)}</button><button type="button" disabled={busy} onClick={() => (sure ? void change(null) : setSure(true))} onBlur={() => setSure(false)} className={LINE}>{t(sure ? T.sure : T.drop)}</button></div></>
          : <><div className="flex flex-wrap items-center gap-3">{open ? <a href={open} target="_blank" rel="noopener noreferrer" className={FULL}><ChatIcon on="telegram" className="h-4.5 w-4.5" />{t(T.again)}</a> : <button type="button" disabled={busy} onClick={() => void link()} className={FULL}><ChatIcon on="telegram" className="h-4.5 w-4.5" />{t(T.link)}</button>}</div>{open && <p role="status" className="hov-two-in mt-3 max-w-xl text-[16px] leading-relaxed">{t(T.now)}</p>}</>}
        </div>
      )}
      {go && me.linked && <details className="group mt-6 border-t border-current/15"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-[16.5px]">{t(T.cmds)}<Icon name="plus" className="h-5 w-5 shrink-0 transition-transform group-open:rotate-45" /></summary><TelegramCommands className="mb-4" /></details>}
      {set && (
        <div className={cn(go && "mt-7 border-t border-current/15 pt-6")}>
          {bot?.ready && bot.hooked ? <p className="flex items-center gap-2.5 text-[16px]"><Icon name="check" className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />{t(T.ready, name)}</p>
          : bot?.ready ? <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3"><p className="text-[16.5px]">{t(T.prepT, name)}</p><button type="button" disabled={busy} onClick={() => void run(async () => { const r = await tgDo("setup"); toast(t(r === "ok" ? T.readyT : r === "token" ? T.wrong : T.bad), r === "ok" ? undefined : "error"); await look(); })} className={FULL}>{t(T.prep)}</button></div>
          : <div className="mt-6 max-w-3xl"><p className="text-[16.5px] leading-relaxed">{bot === null ? t(T.none) : bot.wrong ? t(T.wrong) : t(T.s1)}</p>
            <ol className="mt-4 space-y-3">{T.s.map((x, i) => <li key={i} className="flex gap-3.5 text-[16px] leading-relaxed"><span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-current/30 text-[14.5px] tabular-nums">{i + 1}</span><span className="min-w-0">{t(x)}</span></li>)}</ol>
            <div className="mt-5 flex flex-wrap gap-2.5"><a href={SECRETS} target="_blank" rel="noopener noreferrer" className={LINE}>{t(T.secrets)}</a><button type="button" disabled={busy} onClick={() => void run(look)} className={FULL}>{t(T.check)}</button></div></div>}
          {bot?.ready && bot.hooked && <div className="mt-3 max-w-3xl"><label className={CHECK}><input type="checkbox" checked={set.on} onChange={(e) => void save({ ...set, on: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-[#1F6F9A]" />{t(T.use)}</label><label className={CHECK}><input type="checkbox" checked={set.detail} onChange={(e) => void save({ ...set, detail: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-[#1F6F9A]" /><span>{t(T.detail)}<span className="mt-1 block text-[15px] leading-relaxed opacity-70">{t(T.detailT)}</span></span></label></div>}
        </div>
      )}
    </section>
  );
}

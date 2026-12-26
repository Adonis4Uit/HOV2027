"use client";
// C41 (25/12): help on WhatsApp and Messenger with the real hours of the house. Outside them, or without a number, it takes a message.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChatIcon } from "@/components/icons/SocialIcons";
import { AwayNote } from "@/components/ui/AwayNote";
import { useAuth } from "@/components/auth/AuthProvider";
import { usePathname } from "@/i18n/navigation";
import { chatNext, chatOpen, type ChatHelp } from "@/lib/chat-help";
import { cn } from "@/lib/cn";
import { sayL3 } from "@/lib/l3";
import { supabaseBrowser } from "@/lib/supabase/client";

const FIELD = "mt-2 block w-full rounded-xl border border-hairline bg-transparent px-4 py-3 text-[16px] outline-none focus:border-gold";

export function HelpChat({ cfg, about, className }: { cfg: ChatHelp; /** What the message is about (the title of the piece). */ about?: string; className?: string }) {
  const t = useTranslations("ChatHelp"), locale = useLocale(), path = usePathname(), { user, profile } = useAuth();
  const [on, setOn] = useState(false), [now, setNow] = useState<Date | null>(null), [write, setWrite] = useState(false);
  const [name, setName] = useState(""), [contact, setContact] = useState(""), [body, setBody] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState<"sent" | "many" | "short" | "error" | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(id); }, []);
  useEffect(() => { if (on) box.current?.showModal(); }, [on]);
  useEffect(() => { if (!on) return; setName((x) => x || (profile?.full_name ?? "")); setContact((x) => x || (user?.email ?? "")); }, [on, profile, user]);
  const apps = !!(cfg.whatsapp || cfg.messenger), open = !!now && apps && chatOpen(cfg, now), next = now && !open ? chatNext(cfg, now) : null;
  const dayName = (d: number) => new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + d)));
  const dateName = (d: string) => { const x = new Date(`${d}T12:00:00Z`), f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" }).format(x), w = f({ weekday: "long" }), n = f({ day: "numeric", month: "long" }); return locale === "pl" ? `${n} (${w})` : `${w} ${n}`; };
  const when = next ? (next.days === 0 ? t("today", { at: next.from }) : next.days === 1 ? t("tomorrow", { at: next.from }) : t("onDay", { day: dateName(next.date), at: next.from })) : "";
  const hello = encodeURIComponent(about ? t("helloAbout", { title: about, url: `https://houseofvenus.pl/${locale}${path}` }) : t("hello"));
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (contact.trim().length < 5 || body.trim().length < 3) return setMsg("short");
    setBusy(true); setMsg(null);
    const { error } = await supabaseBrowser().rpc("leave_message" as never, { p_name: name.trim(), p_contact: contact.trim(), p_body: (about ? `[${about}] ` : "") + body.trim(), p_locale: locale, p_page: path } as never);
    setBusy(false); setMsg(error ? (/too_many/.test(error.message) ? "many" : /too_short/.test(error.message) ? "short" : "error") : "sent");
    if (!error) setBody("");
  };
  const link = "flex min-h-14 items-center justify-center gap-3 rounded-full px-6 text-[16px] text-white transition-transform hover:-translate-y-0.5";
  // Days with the same hours stay together: «Monday – Friday 10:00 – 18:00».
  const rows: [number, number, string][] = [];
  cfg.hours.forEach((h, i) => { const x = h ? `${h[0]} – ${h[1]}` : t("closed"), l = rows.at(-1); if (l && l[2] === x) l[1] = i; else rows.push([i, i, x]); });
  return (
    <>
      <button type="button" onClick={() => { setOn(true); setMsg(null); setWrite(false); }} className={cn("inline-flex h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[11px] tracking-[0.2em] uppercase transition-colors hover:border-gold hover:text-gold", className)}>
        <span className={cn("h-2 w-2 rounded-full", open ? "bg-[#3E9B57]" : "bg-gold/60")} aria-hidden /> {t("button")}
      </button>
      {on && createPortal(
        <dialog ref={box} onClose={() => setOn(false)} onClick={(e) => { if (e.target === box.current) box.current.close(); }} aria-label={t("title")} className="m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-md overflow-y-auto rounded-3xl border border-hairline bg-bg p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
          <div className="p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-display text-3xl leading-tight">{t("title")}</h2>
              <button type="button" onClick={() => box.current?.close()} aria-label={t("close")} className="-mt-2 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl leading-none hover:bg-ink/5">×</button>
            </div>
            {apps && <p className="mt-3 flex items-start gap-2.5 text-[15px] leading-relaxed"><span className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", open ? "bg-[#3E9B57]" : "bg-gold")} aria-hidden />{open ? t("openNow") : when ? t("back", { when }) : t("away")}</p>}
            {sayL3(cfg.note, locale) && <p className="mt-3 text-[15px] leading-relaxed text-muted">{sayL3(cfg.note, locale)}</p>}
            {open && (
              <div className="mt-6 grid gap-3">
                {cfg.whatsapp && <a href={`https://wa.me/${cfg.whatsapp}?text=${hello}`} target="_blank" rel="noopener noreferrer" className={cn(link, "bg-[#128C4B]")}><ChatIcon on="whatsapp" className="h-6 w-6" /> WhatsApp</a>}
                {cfg.messenger && <a href={`https://m.me/${cfg.messenger}`} target="_blank" rel="noopener noreferrer" className={cn(link, "bg-[#0A66D8]")}><ChatIcon on="messenger" className="h-6 w-6" /> Messenger</a>}
                {!write && <button type="button" onClick={() => setWrite(true)} className="min-h-12 text-[15px] underline underline-offset-4">{t("orWrite")}</button>}
              </div>
            )}
            {msg === "sent" ? <><p role="status" className="mt-6 rounded-2xl border border-gold/50 bg-gold/10 px-5 py-4 text-[15px] leading-relaxed">{t("sent")}</p><AwayNote place="reply" className="mt-3" /></> : (!open || write) && (
              <form onSubmit={send} className="mt-6 space-y-4 text-[14px]">
                <p className="text-[15px] leading-relaxed">{t("leave")}</p>
                <label className="block">{t("name")}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" className={FIELD} /></label>
                <label className="block">{t("contact")}<input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} required className={FIELD} /></label>
                <label className="block">{t("body")}<textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1300} rows={4} required className={FIELD} /></label>
                {msg && <p role="alert" className="text-plum dark:text-gold">{t(msg)}</p>}
                <button type="submit" disabled={busy} className="min-h-12 w-full rounded-full bg-ink px-7 text-[15px] text-bg disabled:opacity-40">{t("send")}</button>
                <p className="text-[13px] leading-relaxed text-muted">{t("privacy")}</p>
              </form>
            )}
            {apps && <dl className="mt-7 border-t border-hairline pt-5 text-[14px]"><dt className="text-muted">{t("hours")}</dt>{rows.map(([a, b, x]) => <dd key={a} className="mt-1.5 flex justify-between gap-4"><span className="first-letter:uppercase">{a === b ? dayName(a) : `${dayName(a)} – ${dayName(b)}`}</span><span className="font-mono">{x}</span></dd>)}</dl>}
          </div>
        </dialog>, document.body)}
    </>
  );
}

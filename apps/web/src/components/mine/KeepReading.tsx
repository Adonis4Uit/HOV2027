"use client";
// Idea 25 of N48: under a finished reading, «keep it»: in thirty days we ask if it went that way (page /tarot/after, notice from the database).
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { newRef, useItems } from "@/lib/my-items";
import { setQuestion, useQuestion } from "@/lib/my-question";
import { track } from "@/lib/track";
import type { Laid } from "./kit";

/** What is kept of a reading. `answer`, `note` and `told` arrive a month later; `asked` is written by the database when it has sent the notice. */
export type Reading = { q?: string; kind: string; cards: Laid[]; pos: string[]; answer?: "yes" | "part" | "no"; note?: string; told?: string; asked?: string; /** E47: the second look, three months later. */ again?: { at: string; note: string } };
export const WAIT_DAYS = 30;
/** After so many days a kept reading can be read again beside the first time. */
export const AGAIN_DAYS = 80;
export const againOn = (at: string) => new Date(new Date(at).getTime() + AGAIN_DAYS * 86_400_000);
export const dueOn = (at: string) => new Date(new Date(at).getTime() + WAIT_DAYS * 86_400_000);

export function KeepReading({ cards, pos, kind, question, dark, onKept, className }: { onKept?: () => void; cards: Laid[]; pos: string[]; kind: string; /** When the tool already asked for one. */ question?: string; dark?: boolean; className?: string }) {
  const t = useTranslations("AfterReading"), tm = useTranslations("Mine"), fmt = useFormatter(), on = useFeature("cameTrue"), app = usePathname().startsWith("/hovapp"), shared = useQuestion(), id = useId();
  const { items, put } = useItems<Reading>("reading"), key = cards.map((c) => `${c.n}${c.rev ? "r" : ""}`).join("."), [kept, setKept] = useState<{ key: string; at: Date } | null>(null), [bad, setBad] = useState(false), done = kept?.key === key ? kept : null;
  if (!on || !cards.length) return null;
  const q = (question || shared).trim(), night = dark || app, line = night ? "border-white/20" : "border-hairline";
  const keep = async () => { setBad(false); const at = new Date(); if (await put(newRef(), { ...(q ? { q: q.slice(0, 240) } : {}), kind, cards: cards.map((c) => (c.rev ? { n: c.n, rev: true } : { n: c.n })), pos }, at.toISOString())) { setKept({ key, at }); track("reading.keep"); onKept?.(); } else setBad(true); };
  return (
    <div className={cn("mt-12 rounded-[22px] border p-6 text-left sm:p-8", line, className)}>
      {done ? <div role="status"><p className="font-display text-[1.7rem] leading-tight">{t("kept", { date: fmt.dateTime(dueOn(done.at.toISOString()), { day: "numeric", month: "long" }) })}</p><Link href={app ? "/hovapp/after" : "/tarot/after"} className="mt-3 inline-flex min-h-12 items-center gap-2.5 text-[16.5px] underline underline-offset-[6px] hover:text-gold">{t("mine")}<Icon name="arrow" className="h-4 w-4" /></Link></div> : <>
        <h3 className="font-display text-[1.7rem] leading-tight">{t("keep")}</h3>
        <p className="mt-2 max-w-xl text-[16.5px] leading-relaxed opacity-85">{t("keepText")}</p>
        {!question && <div className="mt-5 max-w-xl"><label htmlFor={id} className="block text-[15px] opacity-75">{t("q")}</label><input id={id} value={shared} maxLength={240} onChange={(e) => setQuestion(e.target.value)} className={cn("mt-1 h-13 w-full border-b bg-transparent text-[18px] outline-none focus:border-[#C9A46A]", night ? "border-white/35" : "border-ink/35")} /></div>}
        <button type="button" disabled={!items} onClick={() => void keep()} className="mt-6 inline-flex min-h-13 items-center gap-3 rounded-full bg-[#C9A46A] px-7 text-[16.5px] text-[#1A0A14] transition-colors hover:bg-[#d8b67e] disabled:opacity-60"><Icon name="journal" className="h-4 w-4" />{t("btn")}</button>
        {bad && <p role="alert" className="mt-3 text-[16px]">{tm("failed")}</p>}
      </>}
    </div>
  );
}

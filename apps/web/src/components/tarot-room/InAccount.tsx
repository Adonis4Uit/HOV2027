"use client";
/** N91: under a finished reading, where it is kept. A member: it keeps itself. Somebody without an account: a button, and it goes into the account at the first sign-in. */
import { useTranslations } from "next-intl";
import { useState } from "react";
import { appSignIn } from "@/components/hovapp/Gate";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { ROOM_BTN, ROOM_GHOST } from "./kit";

export function InAccount({ kept, auto, signed, app, onKeep, onLeave, path }: { kept: boolean; auto: boolean; signed: boolean; app?: boolean; onKeep: () => Promise<boolean>; onLeave: () => void; path: string }) {
  const t = useTranslations("TarotRoom.home"), [bad, setBad] = useState(false), list = app ? "/hovapp/tarot" : "/account/tarot";
  return (
    <section className="mt-16 flex flex-wrap items-center justify-between gap-x-10 gap-y-5 border-y border-white/20 py-7">
      <div className="flex min-w-0 flex-1 basis-72 items-start gap-5"><Icon name={kept ? "check" : "journal"} className="mt-1.5 h-6 w-6 shrink-0 text-[#C9A46A]" /><div><h2 className="font-display text-[clamp(1.5rem,4vw,2rem)] leading-tight">{t(kept ? "kept" : "ask")}</h2><p role="status" className="mt-1.5 max-w-2xl text-[16.5px] leading-relaxed text-white/80">{bad ? t("bad") : t(kept ? (signed ? "keptText" : "keptHere") : signed && !auto ? "askOff" : "askText")}</p></div></div>
      <div className="flex w-full flex-wrap gap-3 sm:w-auto">
        {!kept && <button type="button" onClick={async () => setBad(!(await onKeep()))} className={cn(ROOM_BTN, "w-full sm:w-auto")}>{t("keep")}</button>}
        {kept && signed && <Link href={list} onClick={onLeave} className={cn(ROOM_GHOST, "w-full sm:w-auto")}>{t("open")}</Link>}
        {kept && !signed && <Link href={app ? appSignIn(path) : `/login?next=${encodeURIComponent(path)}`} onClick={onLeave} className={cn(ROOM_GHOST, "w-full sm:w-auto")}>{t("join")}</Link>}
      </div>
    </section>
  );
}

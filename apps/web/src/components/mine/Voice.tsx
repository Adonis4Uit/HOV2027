"use client";
// Idea 36 of N48 (switch «myVoice»): gentle, direct or ironic. The horoscope, the sky of the day and the card of the day in the tone she likes.
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useMyLook, wearVoice } from "@/components/layout/MyLook";
import { useFeature } from "@/components/ui/SiteUi";
import { setMyLook } from "@/lib/actions/account";
import { cn } from "@/lib/cn";
import { VOICES, type Voice } from "@/lib/my-look";

export function useVoice(): Voice | undefined { const on = useFeature("myVoice"), { voice } = useMyLook(); return on ? voice : undefined; }

/** A sentence of the house (`children`) or the same thing in the voice she chose. `k`: `horo.newTxt`, `day.trine`. */
export function Say({ k, children }: { k: string; children: React.ReactNode }) {
  const v = useVoice(), t = useTranslations("Voice"), id = `${k}.${v}` as "horo.newTxt.soft";
  return <>{v && t.has(id) ? t(id) : children}</>;
}
/** One more line under the card of the day; nothing with the voice of the house. */
export function CardVoice({ n, className }: { n: number; className?: string }) {
  const v = useVoice(), t = useTranslations("Voice");
  return v && n >= 1 && n <= 22 ? <p className={className}>{t(`card.${n}.${v}` as "card.1.soft")}</p> : null;
}

function useChoose() {
  const { user } = useAuth(), look = useMyLook(), [msg, setMsg] = useState<"" | "saved" | "error" | "device">("");
  const pick = async (v?: Voice) => {
    const before = look.voice; wearVoice(v); setMsg("");
    if (!user) return setMsg("device");
    const r = await setMyLook({ ...look, voice: v }).catch(() => ({ ok: false }));
    if (!r.ok) wearVoice(before);
    setMsg(r.ok ? "saved" : "error");
  };
  return { pick, msg, now: look.voice };
}
const ALL = [undefined, ...VOICES] as const;

/** Small: four words in a row, over the text they change. */
export function VoiceSwitch({ app, className }: { app?: boolean; className?: string }) {
  const on = useFeature("myVoice"), t = useTranslations("Voice"), { pick, msg, now } = useChoose();
  if (!on) return null;
  return (
    <div className={className}>
      <p id="hov-voice" className="text-[16px]">{t("ask")}</p>
      <div role="group" aria-labelledby="hov-voice" className="mt-3 flex flex-wrap gap-2">
        {ALL.map((v) => <button key={v ?? "house"} type="button" aria-pressed={now === v} onClick={() => void pick(v)} className={cn("min-h-11 rounded-full border px-5 text-[15px] leading-tight transition-colors", now === v ? (app ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-black" : "border-gold bg-gold text-[#17130c]") : app ? "border-white/20 hover:border-[color:var(--app-gold)]" : "border-hairline hover:border-gold")}>{t(`name.${v ?? "house"}`)}</button>)}
      </div>
      <p role="status" className={cn("mt-3 text-[15px] leading-relaxed", app ? "text-[color:var(--app-muted)]" : "text-muted", !msg && "sr-only")}>{msg && t(msg)}</p>
    </div>
  );
}

/** In the settings of the account and in the app: every voice with a sentence of its own. */
export function VoiceChoice({ app }: { app?: boolean }) {
  const on = useFeature("myVoice"), t = useTranslations("Voice"), { pick, msg, now } = useChoose(), quiet = app ? "text-[color:var(--app-muted)]" : "text-muted";
  if (!on) return null;
  return (
    <div>
      <p className={cn("max-w-2xl text-[16px] leading-relaxed", quiet)}>{t("lead")}</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {ALL.map((v) => { const k = v ?? "house", active = now === v; return (
          <li key={k}><button type="button" aria-pressed={active} onClick={() => void pick(v)} className={cn("relative flex h-full w-full flex-col gap-2 border p-5 pr-12 text-left transition-[border-color,transform] duration-300 active:scale-[.985]", app ? "rounded-2xl" : "rounded-xl", active ? (app ? "border-[color:var(--app-gold)] bg-white/[0.05]" : "border-gold bg-gold/5") : app ? "border-white/15 hover:border-[color:var(--app-gold)]" : "border-hairline hover:border-gold")}>
            {active && <span className={cn("absolute top-4 right-4 grid h-6 w-6 place-items-center rounded-full", app ? "bg-[color:var(--app-gold)] text-black" : "bg-gold text-[#17130c]")}><Icon name="check" className="h-3.5 w-3.5" /></span>}
            <span className="text-[17px] leading-snug">{t(`name.${k}`)}</span>
            <span className={cn("font-display text-[1.3rem] leading-snug", active ? "" : quiet)}>{t(`sample.${k}`)}</span>
          </button></li>); })}
      </ul>
      <p role="status" className={cn("mt-4 min-h-6 text-[15px]", quiet)}>{msg && t(msg)}</p>
    </div>
  );
}

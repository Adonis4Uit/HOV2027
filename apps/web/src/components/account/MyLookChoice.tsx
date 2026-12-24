"use client";
// Idea 40: the member picks a theme and a pair of typefaces for herself. A tap wears it at once and saves it in the profile.
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useMyLook, wearLook } from "@/components/layout/MyLook";
import { useFeature } from "@/components/ui/SiteUi";
import { setMyLook } from "@/lib/actions/account";
import { cn } from "@/lib/cn";
import { type MemberLook, MY_FONTS, type MyLook } from "@/lib/my-look";
import { SKINS } from "@/lib/site-themes";

type L = "pl" | "en" | "it";
/** `app`: inside the HOV APP only the typefaces are chosen here (its colours have their own list just above). */
export function MyLookChoice({ allowed, house, app }: { allowed: MemberLook; /** The skin of the house, already worn by everybody. */ house?: string; app?: boolean }) {
  const t = useTranslations("MyLook"), lang = useLocale() as L, on = useFeature("personalLook"), { user } = useAuth(), look = useMyLook(), [msg, setMsg] = useState("");
  if (!on || !user) return null;
  const skins = app ? [] : SKINS.filter((s) => s.id !== house && (!allowed.skins || allowed.skins.includes(s.id)));
  const fonts = MY_FONTS.filter((f) => !allowed.fonts || allowed.fonts.includes(f.id));
  if (!skins.length && !fonts.length) return null;
  const pick = async (n: MyLook) => {
    const before = look; wearLook(n); setMsg("");
    const r = await setMyLook(n).catch(() => ({ ok: false }));
    if (!r.ok) wearLook(before);
    setMsg(r.ok ? t("saved") : t("error"));
  };
  const card = (active: boolean) => cn("relative w-full overflow-hidden border text-left transition-[border-color,transform] duration-300 active:scale-[.985]", app ? "rounded-2xl" : "rounded-xl", active ? (app ? "border-[color:var(--app-gold)]" : "border-gold") : app ? "border-white/15" : "border-hairline hover:border-gold");
  const tick = <span className={cn("absolute top-2.5 right-2.5 grid h-6 w-6 place-items-center rounded-full", app ? "bg-[color:var(--app-gold)] text-black" : "bg-gold text-white")}><Icon name="check" className="h-3.5 w-3.5" /></span>;
  const quiet = app ? "text-[color:var(--app-muted)]" : "text-muted", face = (d: string) => ({ fontFamily: `${d}, serif` });
  return (
    <div className="space-y-8">
      <p className={cn("max-w-2xl text-[16px] leading-relaxed", quiet)}>{t(app ? "leadApp" : "lead")}</p>
      {!!skins.length && (
        <div role="group" aria-label={t("theme")}>
          <p className="text-[17px]">{t("theme")}</p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <li><button type="button" aria-pressed={!look.skin} onClick={() => void pick({ ...look, skin: undefined })} className={cn(card(!look.skin), "flex h-full min-h-36 flex-col justify-between p-4")}>
              {!look.skin && tick}<span className="font-display text-4xl leading-none text-gold">♀</span><span className="text-[15px] leading-snug">{t("house")}</span></button></li>
            {skins.map((s) => (
              <li key={s.id}><button type="button" aria-pressed={look.skin === s.id} onClick={() => void pick({ ...look, skin: s.id })} className={cn(card(look.skin === s.id), "flex h-full flex-col")}>
                {look.skin === s.id && tick}
                <span aria-hidden className="grid min-h-24 w-full grow grid-cols-2">
                  {[s.light, s.dark].map((p, i) => (
                    <span key={i} className="flex flex-col justify-between p-3" style={{ background: p.bg, color: p.ink }}>
                      <span className="font-display text-2xl leading-none">Aa</span>
                      <span className="flex gap-1.5">{[p.gold, p.plum, p.celeste].map((c, n) => <i key={n} className="h-3 w-3 rounded-full" style={{ background: c }} />)}</span>
                    </span>
                  ))}
                </span>
                <span className="block w-full border-t border-hairline px-3.5 py-3 text-[15px] leading-snug">{s.name[lang] ?? s.name.en}</span>
              </button></li>
            ))}
          </ul>
        </div>
      )}
      {!!fonts.length && (
        <div role="group" aria-label={t("font")}>
          <p className="text-[17px]">{t("font")}</p>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <li><button type="button" aria-pressed={!look.font} onClick={() => void pick({ ...look, font: undefined })} className={cn(card(!look.font), "flex h-full min-h-32 flex-col justify-between gap-3 p-4")}>
              {!look.font && tick}<span className="font-display text-4xl leading-none">♀</span><span className="text-[15px] leading-snug">{t("houseFont")}</span></button></li>
            {fonts.map((f) => (
              <li key={f.id}><button type="button" aria-pressed={look.font === f.id} onClick={() => void pick({ ...look, font: f.id })} className={cn(card(look.font === f.id), "flex h-full min-h-32 flex-col justify-between gap-3 p-4")}>
                {look.font === f.id && tick}
                <span className="text-[30px] leading-none" style={{ ...face(f.display), fontSizeAdjust: f.adjust }}>Venus</span>
                <span><span className="block text-[15px] leading-snug" style={face(f.body)}>{f.name[lang] ?? f.name.en}</span><span className={cn("mt-1 block text-[13px] leading-snug", quiet)}>{f.faces.split(" · ").filter((x, i, a) => a.indexOf(x) === i).join(" · ")}</span></span>
              </button></li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {(app ? look.font : look.skin || look.font) && <button type="button" onClick={() => void pick(app ? { ...look, font: undefined } : { voice: look.voice })} className={cn("min-h-11 border-b border-current text-[15px]", app ? "text-[color:var(--app-glow)]" : "text-gold")}>{t("reset")}</button>}
        <p role="status" className={cn("text-[15px]", quiet)}>{msg}</p>
      </div>
    </div>
  );
}

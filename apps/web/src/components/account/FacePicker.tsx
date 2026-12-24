"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { EmblemFace, faceFill } from "@/components/ui/Face";
import { useNotice } from "@/components/ui/Notices";
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { FACE_BG, faceValue, parseFace, safeFace, type FaceBg } from "@/lib/face";
import { supabaseBrowser } from "@/lib/supabase/client";
import { track } from "@/lib/track";

/** Twelve medallions and five colours; the choice goes up at once with `onPick`. Used in the account, in the HOV APP and in the Salon profile. */
export function EmblemChoice({ value, venus, onPick }: { value: string | null; venus?: string | null; onPick: (v: string) => void }) {
  const t = useTranslations("Face");
  const ts = useTranslations("Signs");
  const now = parseFace(value);
  const mine = SIGNS.find((s) => s === venus);
  const signs = mine ? [mine, ...SIGNS.filter((s) => s !== mine)] : [...SIGNS];
  const bg: FaceBg = now?.bg ?? "night";
  const sign: Sign = now?.sign ?? mine ?? "taurus";
  return (
    <div>
      <div role="group" aria-label={t("signs")} className="grid grid-cols-4 gap-x-3 gap-y-4 min-[480px]:grid-cols-6 lg:grid-cols-12 lg:gap-x-2">
        {signs.map((s) => {
          const on = now?.sign === s;
          return (
            <button key={s} type="button" aria-pressed={on} onClick={() => onPick(faceValue(s, bg))} className="group min-w-0 text-center">
              <span className={cn("mx-auto block aspect-square w-full max-w-[72px] rounded-full p-[3px] ring-1 transition duration-300 group-hover:-translate-y-0.5 motion-reduce:transform-none", on ? "ring-2 ring-gold" : "ring-current/15 group-hover:ring-gold")}>
                <EmblemFace sign={s} bg={bg} sizes="80px" />
              </span>
              <span className={cn("mt-1.5 block truncate text-[12px] leading-tight", on ? "text-gold" : "opacity-70")}>{ts(s)}</span>
              {s === mine && <span className="mt-0.5 block text-[11px] leading-tight text-gold">{t("yours")}</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-6 mb-2.5 text-[13px] opacity-70">{t("colour")}</p>
      <div role="group" aria-label={t("colour")} className="flex flex-wrap gap-2">
        {FACE_BG.map((b) => (
          <button key={b} type="button" aria-pressed={!!now && bg === b} onClick={() => onPick(faceValue(sign, b))} className={cn("inline-flex min-h-11 items-center gap-2.5 rounded-full border py-1.5 pr-4 pl-1.5 text-[14px] transition", now && bg === b ? "border-gold text-gold" : "border-current/20 hover:border-gold")}>
            <span aria-hidden className="h-8 w-8 shrink-0 rounded-full ring-1 ring-current/15" style={{ background: faceFill(sign, b) }} />{t(`bg.${b}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The picture of the account: an emblem, a photo, or the initial of the name. Shows in the header, in the menu, in the HOV APP and, with one tick, in the Salon. */
export function FacePicker({ salon = false, app = false }: { /** This member has a Salon profile. */ salon?: boolean; app?: boolean }) {
  const t = useTranslations("Face");
  const { user, profile } = useAuth();
  const notice = useNotice();
  const emblems = useFeature("signFace");
  const saved = safeFace((user?.user_metadata as { avatar?: unknown } | undefined)?.avatar);
  const [draft, setDraft] = useState<string | null | undefined>(undefined);
  const [also, setAlso] = useState(true);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(false);
  if (!user) return null;
  const v = draft === undefined ? saved : draft;
  const e = parseFace(v);
  const name = profile?.full_name || user.email || "";
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setBad(false);
    const sb = supabaseBrowser();
    const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${user.id}/avatar-${Date.now().toString(36)}.${ext}`;
    const { error } = await sb.storage.from("avatars").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    setBusy(false);
    if (error) return setBad(true);
    setDraft(sb.storage.from("avatars").getPublicUrl(path).data.publicUrl);
  };
  const save = async () => {
    setBusy(true); setBad(false);
    const sb = supabaseBrowser();
    const { error } = await sb.auth.updateUser({ data: { avatar: v ?? null } });
    if (!error && salon && also) await sb.from("community_profiles").update({ avatar_url: v ?? null }).eq("id", user.id);
    setBusy(false);
    if (error) return setBad(true);
    setDraft(undefined);
    if (e) track("signFace");
    notice("settings_saved");
  };
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
        <span className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full p-1.5 ring-1 ring-gold">
          {e ? <EmblemFace {...e} sizes="140px" /> : v ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v} alt="" className="h-full w-full rounded-full object-cover" />
          ) : <span className="flex h-full w-full items-center justify-center rounded-full bg-current/[0.06] font-display text-5xl text-gold">{(name.trim()[0] ?? "♀").toUpperCase()}</span>}
        </span>
        <div className="min-w-0 flex-1 basis-60">
          <p className="max-w-prose text-[15px] leading-relaxed opacity-80">{t(emblems ? "lead" : "leadPhoto")}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <PhotoButtons disabled={busy} selfie onFiles={(x) => void upload(x[0])} />
            {v && <button type="button" disabled={busy} onClick={() => setDraft(null)} className="inline-flex min-h-11 items-center rounded-full px-3 text-[15px] underline decoration-gold underline-offset-4">{t("initial")}</button>}
          </div>
        </div>
      </div>
      {emblems && <div className="mt-8"><EmblemChoice value={v} venus={profile?.venus_sign} onPick={setDraft} /></div>}
      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" disabled={busy || draft === undefined || v === saved} onClick={() => void save()} className={cn("inline-flex min-h-12 items-center justify-center rounded-full px-8 text-[15px] transition disabled:opacity-40", app ? "bg-[color:var(--app-ink)] text-[#0C0B0D]" : "bg-ink text-bg hover:bg-plum")}>{busy ? "…" : t("save")}</button>
        {salon && <label className="flex min-h-11 items-center gap-2.5 text-[15px]"><input type="checkbox" checked={also} onChange={(x) => setAlso(x.target.checked)} /> {t("salon")}</label>}
        {bad && <p role="alert" className="text-[15px] text-gold">{t("fail")}</p>}
      </div>
    </div>
  );
}

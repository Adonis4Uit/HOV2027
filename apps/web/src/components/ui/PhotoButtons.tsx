"use client";
// Uploading a picture (owner's rule, 24/12/2026): ALWAYS two buttons, «Take a photo» (opens the camera) and «Choose a photo» (gallery or files), never one for
// both. On a computer only «Choose a photo»: the camera one shows on touch devices only. Used everywhere: site, account, HOV APP, dashboard, studios.
import { useLocale } from "next-intl";
import { useRef } from "react";
import { cn } from "@/lib/cn";

type L = "pl" | "en" | "it";
const T = {
  take: { pl: "Zrób zdjęcie", en: "Take a photo", it: "Scatta una foto" },
  selfie: { pl: "Zrób selfie", en: "Take a selfie", it: "Scatta un selfie" },
  choose: { pl: "Wybierz zdjęcie", en: "Choose a photo", it: "Scegli una foto" },
  many: { pl: "Wybierz zdjęcia", en: "Choose photos", it: "Scegli le foto" },
};
export const photoWords = (l: string) => { const k: L = l === "en" || l === "it" ? l : "pl"; return { take: T.take[k], selfie: T.selfie[k], choose: T.choose[k], many: T.many[k] }; };
const svg = "h-[18px] w-[18px] shrink-0";
const Cam = () => <svg viewBox="0 0 24 24" aria-hidden className={svg} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M4 8h3.2l1.6-2.5h6.4L16.8 8H20a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13.2" r="3.6" /></svg>;
const Pic = () => <svg viewBox="0 0 24 24" aria-hidden className={svg} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="1.5" /><circle cx="8.5" cy="9.5" r="1.6" /><path d="m3.5 17 5-4.5 3.5 3 3-2.5 5.5 4.5" /></svg>;
const base = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-[15px] leading-tight transition disabled:opacity-50";

type One = { onFiles: (f: File[]) => void; disabled?: boolean; /** Classes of the button (else a quiet pill). */ cls?: string; /** Only the drawing, for toolbars. */ icon?: boolean; label?: string };

/** The camera. Shows only where the finger is the main pointer (phone, tablet). */
export function TakePhoto({ onFiles, disabled, cls, icon, label, selfie }: One & { selfie?: boolean }) {
  const ref = useRef<HTMLInputElement>(null), w = photoWords(useLocale()), name = label ?? (selfie ? w.selfie : w.take);
  return (
    <span className="hidden pointer-coarse:contents">
      <input ref={ref} type="file" accept="image/*" capture={selfie ? "user" : "environment"} hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) onFiles(f); }} />
      <button type="button" disabled={disabled} onClick={() => ref.current?.click()} aria-label={icon ? name : undefined} title={icon ? name : undefined} className={cls ?? cn(base, "border-current/25 hover:border-gold")}><Cam />{!icon && name}</button>
    </span>
  );
}

/** The gallery of the phone or the files of the computer. */
export function ChoosePhoto({ onFiles, disabled, cls, icon, label, multiple, accept = "image/*" }: One & { multiple?: boolean; accept?: string }) {
  const ref = useRef<HTMLInputElement>(null), w = photoWords(useLocale()), name = label ?? (multiple ? w.many : w.choose);
  return (
    <>
      <input ref={ref} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) onFiles(f); }} />
      <button type="button" disabled={disabled} onClick={() => ref.current?.click()} aria-label={icon ? name : undefined} title={icon ? name : undefined} className={cls ?? cn(base, "border-current/25 hover:border-gold")}><Pic />{!icon && name}</button>
    </>
  );
}

/** The two together. */
export function PhotoButtons({ className, busy, ...p }: One & { className?: string; multiple?: boolean; accept?: string; selfie?: boolean; /** Text shown instead of the buttons while the picture goes up. */ busy?: string | false }) {
  if (busy) return <p role="status" className={cn("flex min-h-11 animate-pulse items-center text-[15px]", className)}>{busy}</p>;
  return <div className={cn("flex flex-wrap gap-2", className)}><TakePhoto {...p} /><ChoosePhoto {...p} /></div>;
}

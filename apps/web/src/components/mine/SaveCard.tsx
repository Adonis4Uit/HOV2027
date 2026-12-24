"use client";
import { useTranslations } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useKept } from "@/lib/my-saved";
import { track } from "@/lib/track";

export const Ribbon = ({ on, className }: { on?: boolean; className?: string }) => <svg viewBox="0 0 24 24" className={cn("h-5 w-5", className)} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M6 3h12v18l-6-4-6 4z" /></svg>;
/** Keeps a card of the deck among her saved things (idea 41, switch «savedAll»). */
export function SaveCard({ n, app, className }: { n: number; app?: boolean; className?: string }) {
  const t = useTranslations("Saved"), on = useFeature("savedAll"), { has, toggle, items } = useKept("card"), ref = String(n), yes = has(ref);
  if (!on) return null;
  return (
    <p className={cn("flex flex-wrap items-center gap-x-5 gap-y-1", className)}>
      <button type="button" aria-pressed={yes} disabled={!items} onClick={() => { if (!yes) track("saved.card"); void toggle(ref, {}); }} className={cn("inline-flex min-h-12 items-center gap-2.5 rounded-full border px-5 text-[15.5px] transition-colors", yes ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-white/25 hover:border-[#C9A46A]")}><Ribbon on={yes} className="text-[#E3C98F]" />{t(yes ? "cardOn" : "cardOff")}</button>
      {yes && <Link href={app ? "/hovapp/saved" : "/account/saved"} className="inline-flex min-h-11 items-center text-[15.5px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("see")}</Link>}
    </p>
  );
}

"use client";
// D57 (switch «manifestoPage»): why pre-loved clothes and Venus belong together. Seven sentences to read slowly, each one can be sent on its own.
// All the words are in Admin › Texts (group «Manifest»): the owner corrects them there.
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN } from "@/components/mine/kit";
import { ShareButton } from "@/components/ui/ShareButton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export const POINTS = ["a", "b", "c", "d", "e", "f", "g"] as const;

export function ManifestoPage() {
  const t = useTranslations("Manifest");
  return (
    <article>
      <div className="relative overflow-hidden print:bg-none print:text-black! bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_62%)] text-[#F3E9DD]">
        <svg viewBox="-110 -110 220 220" aria-hidden className="hov-spin-slow pointer-events-none absolute top-1/2 -right-[45vmin] h-[130vmin] w-[130vmin] -translate-y-1/2 print:hidden text-[#C9A46A] opacity-25">
          <circle r="104" fill="none" stroke="currentColor" strokeWidth=".35" /><circle r="94" fill="none" stroke="currentColor" strokeWidth=".25" strokeDasharray=".6 2.4" />
          {Array.from({ length: 36 }, (_, k) => { const a = (k * 10 * Math.PI) / 180, r = k % 3 ? 100 : 88; return <line key={k} x1={(Math.cos(a) * r).toFixed(2)} y1={(Math.sin(a) * r).toFixed(2)} x2={(Math.cos(a) * 104).toFixed(2)} y2={(Math.sin(a) * 104).toFixed(2)} stroke="currentColor" strokeWidth=".3" />; })}
        </svg>
        <div className="relative mx-auto flex min-h-[78svh] max-w-[1200px] flex-col justify-end hov-x pt-24 pb-14 md:pb-24 print:block! print:min-h-0! print:p-0!">
          <h1 className="max-w-[15ch] font-display text-[clamp(3rem,10.5vw,7.6rem)] leading-[0.92] text-balance print:max-w-none! print:text-[30pt]!">{t("title")}</h1>
          <p className="mt-8 max-w-[34rem] text-[clamp(1.12rem,2.2vw,1.35rem)] leading-relaxed text-white/82 print:mt-3! print:max-w-none! print:text-[11pt]! print:text-black!">{t("lead")}</p>
        </div>
      </div>
      <ol className="mx-auto max-w-[1200px] hov-x print:mt-4! print:p-0! print:text-black!">
        {POINTS.map((k, i) => (
          <li key={k} className="grid gap-6 border-b border-hairline py-16 md:py-28 lg:grid-cols-12 lg:gap-10 print:block! print:break-inside-avoid print:py-[3.6mm]!" data-reveal>
            <h2 className={cn("font-display text-[clamp(2.1rem,6.2vw,4.3rem)] leading-[1.02] text-balance lg:col-span-8 print:text-[17pt]! print:text-black!", i % 2 === 1 && "text-plum italic dark:text-gold")}>{t(`${k}.t`)}</h2>
            <div className="lg:col-span-4 lg:pt-3 print:pt-1.5!">
              <p className="max-w-[36rem] text-[17.5px] leading-[1.7] print:max-w-none! print:text-[10.5pt]! print:leading-[1.5]!">{t(`${k}.x`)}</p>
              <ShareButton title={t(`${k}.t`)} text={t(`${k}.t`)} className="mt-6 print:hidden" />
            </div>
          </li>
        ))}
      </ol>
      <div className="mx-auto max-w-[1200px] hov-x py-20 text-center md:py-32 print:px-0! print:py-6! print:text-black!">
        <Icon name="venus" className="mx-auto h-9 w-9 text-gold" />
        <p className="mx-auto mt-8 max-w-[22ch] font-display text-[clamp(2rem,5.4vw,3.8rem)] leading-[1.08] text-balance print:mt-3! print:max-w-none! print:text-[18pt]!">{t("end")}</p>
        <p className="mt-7 text-[17px] text-muted print:mt-2! print:text-[10.5pt]!">{t("sign")}</p>
        <div className="mt-11 flex flex-wrap items-center justify-center gap-4 print:hidden">
          <Link href="/shop" className={GOLD_BTN}>{t("shop")}</Link>
          <Link href="/calculator" className="inline-flex min-h-13 items-center rounded-full border border-current/30 px-7 text-[17px] transition-colors hover:border-gold">{t("venus")}</Link>
          <button type="button" onClick={() => window.print()} className="inline-flex min-h-13 items-center px-4 text-[17px] underline underline-offset-[6px] hover:text-gold">{t("print")}</button>
        </div>
      </div>
    </article>
  );
}

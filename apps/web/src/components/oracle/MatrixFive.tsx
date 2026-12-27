"use client";
// C28 (switch «matrixFive»): the matrix of destiny in five sentences: who, gift, love, money, this year. Kept as a picture for the Stories.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { GOLD_BTN, Night, useBorn } from "@/components/cycles/kit";
import { savePicture, serifOf } from "@/components/cycles/save";
import { storyPicture } from "@/components/cycles/story";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { MiniCard } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { matrixPro, yearOf } from "@/lib/matrix-pro";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";

const K = ["who", "gift", "love", "money", "year"] as const;

export function MatrixFive({ app, full }: { app?: boolean; /** Where the whole matrix is, when its page is open. */ full?: string }) {
  const t = useTranslations("MatrixFive"), lang = pickLang(useLocale()), b = useBorn(), { arcanum } = useOracle(), box = useRef<HTMLOListElement>(null), [ok, setOk] = useState(false), [year, setYear] = useState(0);
  useEffect(() => setYear(new Date().getFullYear()), []);
  const m = b.born && year ? matrixPro(b.born.date) : null, n = m && b.born ? { who: m.A, gift: m.B, love: m.love, money: m.money, year: yearOf(b.born.date, year) } : null;
  const label = (k: (typeof K)[number]) => t(`l.${k}`, { year }), say = (k: (typeof K)[number]) => t(`c.${n![k]}.${k}` as "c.1.who");
  const picture = async () => { if (!n) return; track("matrixfive.picture"); await savePicture(await storyPicture({ serif: serifOf(box.current?.querySelector("p.font-display") ?? null), kicker: t("title"), rows: K.map((k) => ({ label: label(k), text: say(k) })), glow: "#4a1c30" }), `hov-five-${year}`, "jpg"); };
  const copy = async () => { try { await navigator.clipboard.writeText(K.map((k) => `${label(k)}: ${say(k)}`).join("\n")); setOk(true); window.setTimeout(() => setOk(false), 1800); } catch { /* blocked */ } };
  const plain = "inline-flex min-h-12 items-center gap-2 text-[16.5px] underline underline-offset-[6px]";
  return (
    <Night pic="five" b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#4a1c30">
      {n && <>
        <ol ref={box} aria-label={t("whose")} className="mt-7 max-w-4xl border-b border-white/15">{K.map((k) => (
          <li key={k} className="grid grid-cols-[3.6rem_minmax(0,1fr)] items-center gap-x-5 border-t border-white/15 py-5 sm:grid-cols-[4.6rem_minmax(0,1fr)] sm:gap-x-8 sm:py-6">
            {app ? <MiniCard c={{ n: n[k] }} sizes="80px" /> : <Link href={`/tarot/${n[k]}`} aria-label={t("card", { n: n[k], name: arcanum(n[k]).title[lang] })} className="rounded-[8px] outline-offset-4"><MiniCard c={{ n: n[k] }} sizes="80px" alt={false} /></Link>}
            <div className="min-w-0"><h2 className="text-[16px] text-[#E8CB8F]">{label(k)}</h2><p className="mt-1.5 font-display text-[clamp(1.5rem,4.4vw,2.45rem)] leading-[1.14] text-balance">{say(k)}</p></div>
          </li>))}</ol>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2"><button type="button" onClick={() => void picture()} className={GOLD_BTN}>{t("save")}</button><button type="button" onClick={() => void copy()} className={cn(plain, "text-[#E8CB8F]")}>{t(ok ? "copied" : "copy")}{ok && <Icon name="check" className="h-4 w-4" />}</button>{full && <Link href={full} className={plain}>{t("full")}</Link>}</div>
        <p className="mt-3 text-[15px] text-white/65">{t("size")}</p>
      </>}
    </Night>
  );
}

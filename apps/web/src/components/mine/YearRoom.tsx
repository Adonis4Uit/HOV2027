"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { CardsYear } from "@/components/tarot/CardsYear";
import { cn } from "@/lib/cn";
import { useMyYear } from "@/lib/my-year";
import { lineOf } from "./kit";
import { YearBook } from "./YearBook";
import { YearStories } from "./YearStories";

/** The year of a member: the pictures for the stories and the book. `year` = the one chosen on the page of the site; in the app it is chosen here. */
export function YearRoom({ year, app }: { year?: number; app?: boolean }) {
  const t = useTranslations("YearStories"), fmt = useFormatter(), { user } = useAuth(), [now, setNow] = useState(0), [pick, setPick] = useState(0);
  useEffect(() => setNow(new Date().getFullYear()), []);
  const y = year ?? (pick || now), data = useMyYear(y || 2026), first = Math.max(2026, new Date(user?.created_at ?? Date.now()).getFullYear());
  if (!y) return <p role="status" className="text-[16px] opacity-70">{t("wait")}</p>;
  return (
    <div className="space-y-20 md:space-y-28">
      <div>
        {!year && now > first && <div role="group" aria-label={t("which")} className="mb-9 flex flex-wrap gap-2.5">{Array.from({ length: now - first + 1 }, (_, i) => now - i).map((v) => <button key={v} type="button" aria-pressed={v === y} onClick={() => setPick(v)} className={cn("min-h-12 rounded-full border px-6 text-[16px] tabular-nums", v === y ? "border-[#C9A46A] bg-[#C9A46A]/20" : lineOf(app))}>{fmt.dateTime(new Date(v, 5, 1), { year: "numeric" })}</button>)}</div>}
        <YearStories key={`s${y}`} year={y} data={data} app={app} />
      </div>
      <CardsYear key={`c${y}`} year={y} app={app} />
      <YearBook key={`b${y}`} year={y} data={data} app={app} />
    </div>
  );
}

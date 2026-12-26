"use client";
// N89 (switch «matrixDeep»): the Destiny Matrix to the bottom. One date of birth, ten chapters: E59 the story, E61 now, E62 money love purpose, E63 work,
// E64 arcana that quarrel, E65 the knot, E68 light or shadow, E73 ask your Matrix, E70 two people through the years, E79 a sheet to colour.
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Night, useBorn } from "@/components/cycles/kit";
import { MiniCard } from "@/components/mine/kit";
import { useFeature } from "@/components/ui/SiteUi";
import type { DeepTexts } from "@/lib/brain/matrix-deep";
import { matrixPro } from "@/lib/matrix-pro";
import { track } from "@/lib/track";
import { AskPart } from "./AskPart";
import { Chapters, useArc } from "./bits";
import { CouplePart } from "./CouplePart";
import { ClashPart, KnotPart, LightPart, NowPart, RoadsPart, StoryPart, WorkPart } from "./parts";
import { RobePart } from "./RobePart";
import { SheetPart } from "./SheetPart";
import { TwoRoadsPart } from "./TwoRoadsPart";

const ALL = ["story", "now", "roads", "work", "clash", "knot", "light", "two", "robe", "ask", "couple", "sheet"] as const;
export type Part = (typeof ALL)[number];

export function MatrixDeep({ texts, app }: { texts: DeepTexts; app?: boolean }) {
  const t = useTranslations("MatrixDeep"), b = useBorn(), { name } = useArc(), box = useRef<HTMLDivElement>(null), [part, setPart] = useState<Part>("story"), [now, setNow] = useState<Date | null>(null);
  const on = { ask: useFeature("matrixAsk"), two: useFeature("matrixTwoRoads"), robe: useFeature("matrixRobe"), couple: useFeature("matrixCoupleYears"), sheet: useFeature("matrixColour") } as Partial<Record<Part, boolean>>, list = ALL.filter((k) => on[k] !== false);
  // The day is read in the browser: the page itself is the same for everybody. The chapter can be in the address (?part=now).
  useEffect(() => { setNow(new Date()); const p = new URLSearchParams(location.search).get("part"); if (p && (ALL as readonly string[]).includes(p)) setPart(p as Part); }, []);
  const m = useMemo(() => (b.born ? matrixPro(b.born.date) : null), [b.born]), cur = list.includes(part) ? part : list[0]!;
  const go = (k: Part) => { setPart(k); track(k === "two" ? "mdeep.choice" : `mdeep.${k}`); const u = new URL(location.href); u.searchParams.set("part", k); history.replaceState(history.state, "", u); const y = box.current?.getBoundingClientRect().top ?? 0; if (y < 0) box.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const p = m && b.born && now ? { x: texts, m, date: b.born.date, now, app } : null;
  return (
    <div className="space-y-12 md:space-y-16">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#1d2a52"
        art={<div aria-hidden={!m} className="relative mx-auto flex w-full max-w-[420px] items-center justify-center pt-3 pb-9">{(m ? [m.A, m.E, m.D] : [2, 21, 9]).map((n, i) => <span key={i} className="block w-[38%] first:-mr-[7%] last:-ml-[7%] odd:translate-y-5 odd:opacity-90 even:z-[1]" style={{ transform: `rotate(${(i - 1) * 9}deg)${i !== 1 ? " translateY(18px)" : ""}` }}><MiniCard c={{ n }} sizes="180px" alt={false} /></span>)}</div>}>
        {m ? <><p className="mt-4 font-display text-[clamp(2.1rem,6vw,3.6rem)] leading-[1] text-balance">{[...new Set([m.A, m.E, m.D])].map(name).join(", ")}</p><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("threeX")}</p></> : undefined}
      </Night>
      {p && <div ref={box} className="grid scroll-mt-24 grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-[210px_minmax(0,1fr)]">
        <Chapters list={list.map((k) => ({ k, name: t(`tab.${k}`) }))} now={cur} go={go} label={t("chapters")} app={app} />
        <div key={`${cur}${p.date}`} className="hov-two-in min-w-0">
          {cur === "story" ? <StoryPart {...p} /> : cur === "now" ? <NowPart {...p} /> : cur === "roads" ? <RoadsPart {...p} /> : cur === "work" ? <WorkPart {...p} /> : cur === "clash" ? <ClashPart {...p} /> : cur === "knot" ? <KnotPart {...p} /> : cur === "light" ? <LightPart {...p} /> : cur === "two" ? <TwoRoadsPart {...p} /> : cur === "robe" ? <RobePart {...p} /> : cur === "ask" ? <AskPart {...p} /> : cur === "couple" ? <CouplePart {...p} /> : <SheetPart {...p} />}
        </div>
      </div>}
    </div>
  );
}

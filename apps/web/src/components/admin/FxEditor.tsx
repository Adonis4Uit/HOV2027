"use client";
import { useLocale } from "next-intl";
import { useRef, useState, type ReactNode } from "react";
import { FX_GROUP, FX_LISTS, FX_NAMES, type CursorFx, type EnterFx, type FxGroup, type L3, type NavFx, type PointerFx, type ScrollFx, type SkyFx, type TapFx } from "@/lib/page-fx";
import { EnterLayer, NavCover, runEnter, type CoverLook, type CoverState } from "@/components/layout/PageFx";
import { pointerSvg } from "@/components/layout/SiteFxExtra";
import { SiteSky } from "@/components/layout/SiteSky";
import { CardSparkles, playTap } from "@/components/layout/TouchFx";
import { cn } from "@/lib/cn";

const l = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
const T = {
  hint: l("Dotknij, aby wybrać: efekt pokaże się od razu tutaj. Na stronie zmieni się po zapisaniu.", "Tap to choose: the effect plays at once here. The site changes when you save.", "Tocca per scegliere: l'effetto parte subito qui. Sul sito cambia quando salvi."),
  def: l("domyślne", "default", "predefinito"),
  back: l("Przywróć domyślne", "Back to the default", "Torna al predefinito"),
  again: l("Pokaż jeszcze raz", "Play again", "Rivedi"),
  close: l("Dotknij, aby zamknąć", "Tap to close", "Tocca per chiudere"),
};
type Values = Partial<Record<FxGroup, string>>;
const SCROLL_FROM: Record<ScrollFx, Keyframe | null> = { rise: { opacity: 0, transform: "translateY(28px)" }, fade: { opacity: 0 }, zoom: { opacity: 0, transform: "scale(.86)" }, side: { opacity: 0, transform: "translateX(-40px)" }, tilt: { opacity: 0, transform: "perspective(900px) rotateX(24deg) translateY(26px)" }, none: null };

/** The effects of the site or of the app: one box for each kind, every choice with its own trial, every box with its own way back. */
export function FxEditor({ groups, value, defaults, onChange, look, moon = 180, extra }: { groups: FxGroup[]; value: Values; defaults: Values; onChange: (v: Values) => void; look?: CoverLook; moon?: number; /** Something more under a box (the colours of the curtain). */ extra?: Partial<Record<FxGroup, ReactNode>> }) {
  const loc = useLocale(), say = (x: L3) => x[loc as "it"] ?? x.en;
  const root = useRef<HTMLDivElement>(null), marks = useRef<HTMLDivElement>(null), busy = useRef<number[]>([]);
  const [nav, setNav] = useState<{ kind: NavFx; s: CoverState }>({ kind: "none", s: "" }), [enter, setEnter] = useState<{ kind: EnterFx; n: number }>({ kind: "none", n: 0 }), [sky, setSky] = useState<SkyFx>("off");
  const wait = (f: () => void, ms: number) => busy.current.push(window.setTimeout(f, ms));
  const play = (g: FxGroup, k: string, at?: HTMLElement) => {
    busy.current.forEach(clearTimeout); busy.current = [];
    const b = at?.getBoundingClientRect(), x = b ? b.left + b.width / 2 : innerWidth / 2, y = b ? b.top + b.height / 2 : innerHeight / 2;
    if (g === "nav") { setNav({ kind: k as NavFx, s: k === "none" ? "" : "in" }); wait(() => setNav((v) => ({ ...v, s: v.s ? "out" : "" })), 1250); wait(() => setNav((v) => ({ ...v, s: "" })), 2050); }
    if (g === "enter") { setEnter((v) => ({ kind: k as EnterFx, n: v.n + 1 })); runEnter(k as EnterFx, false, root.current); }
    if (g === "scroll") { const from = SCROLL_FROM[k as ScrollFx]; if (from) at?.parentElement?.querySelectorAll("button").forEach((el, i) => el.animate([from, { opacity: 1, transform: "none" }], { duration: 900, delay: i * 90, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" })); }
    if (g === "tap" && marks.current) playTap(marks.current, k as TapFx, x, y);
    if (g === "sky") { setSky(k as SkyFx); if (k !== "off") wait(() => setSky("off"), 12000); }
  };
  return (
    <div ref={root}>
      <p className="mb-5 max-w-3xl text-sm text-black/60 dark:text-white/60">{say(T.hint)}</p>
      <div className="space-y-4">
        {groups.map((g) => {
          const cur = value[g] ?? defaults[g] ?? FX_LISTS[g][0], names = FX_NAMES[g] as Record<string, [L3, L3]>, changed = cur !== defaults[g];
          return (
            <section key={g} className="rounded-2xl border border-black/10 p-3 sm:p-4 dark:border-white/10">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0"><h4 className="text-[15px] font-medium">{say(FX_GROUP[g].name)}</h4><p className="mt-0.5 text-[13px] leading-snug text-black/60 dark:text-white/60">{say(FX_GROUP[g].note)}</p></div>
                <div className="flex shrink-0 gap-2">
                  {cur !== "off" && cur !== "none" && g !== "pointer" && g !== "cursor" && <button type="button" onClick={(e) => play(g, cur, (e.currentTarget.closest("section")?.querySelector('[aria-pressed="true"]') as HTMLElement | null) ?? undefined)} className="min-h-9 rounded-full border border-black/15 px-3.5 text-[13px] dark:border-white/20">{say(T.again)}</button>}
                  <button type="button" disabled={!changed} onClick={() => onChange({ [g]: defaults[g] })} className="min-h-9 rounded-full border border-black/15 px-3.5 text-[13px] disabled:opacity-35 dark:border-white/20">{say(T.back)}</button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                {FX_LISTS[g].map((k) => {
                  const on = cur === k;
                  return (
                    <button key={k} type="button" data-card="" aria-pressed={on} onClick={(e) => { onChange({ [g]: k }); play(g, k, e.currentTarget); }} className={cn("min-w-0 rounded-xl border p-3 text-left transition-colors", on ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
                      {g === "pointer" && k !== "default" && k !== "arrow" && <span aria-hidden className="mb-1.5 block h-8 w-8 [&>svg]:h-8 [&>svg]:w-8" dangerouslySetInnerHTML={{ __html: pointerSvg(k as Exclude<PointerFx, "default" | "arrow">) }} />}
                      <span className="block text-sm leading-snug font-medium">{say(names[k]![0])}</span>
                      {k === defaults[g] && <span className="mt-0.5 block text-[11px] text-[#8a6a2c] dark:text-[#d9bd7c]">{say(T.def)}</span>}
                      <span className="mt-1 block text-[13px] leading-snug text-black/60 dark:text-white/60">{say(names[k]![1])}</span>
                    </button>
                  );
                })}
              </div>
              {extra?.[g]}
            </section>
          );
        })}
      </div>
      {groups.includes("cursor") && <CardSparkles kind={(value.cursor ?? "off") as CursorFx} />}
      <div ref={marks} aria-hidden className="hov-sparkles" style={{ zIndex: 320 }} />
      <div style={{ "--fx-z": 300, "--hov-header-h": "0px" } as React.CSSProperties}><EnterLayer kind={enter.n ? enter.kind : "none"} n={enter.n} /><NavCover kind={nav.kind} s={nav.s} look={look} /></div>
      {sky !== "off" && (
        <button type="button" onClick={() => setSky("off")} className="fixed inset-0 z-[300] isolate flex flex-col items-center justify-end gap-2 bg-[#F6F3EC] px-6 pb-16 text-[#141113] dark:bg-[#0F0C13] dark:text-[#EDE6DA]">
          <SiteSky kind={sky} moon={moon} planets={DEMO} />
          <span className="font-display text-3xl">{say((FX_NAMES.sky as Record<string, [L3, L3]>)[sky]![0])}</span><span className="text-[15px] opacity-70">{say(T.close)}</span>
        </button>
      )}
    </div>
  );
}
const DEMO = [["Sun", 272], ["Moon", 60], ["Mercury", 255], ["Venus", 310], ["Mars", 140], ["Jupiter", 118], ["Saturn", 5]].map(([body, lon]) => ({ body: body as string, lon: lon as number }));

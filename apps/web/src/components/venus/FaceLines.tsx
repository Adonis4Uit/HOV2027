"use client";
// H30 (switch «faceLines»): the shape of the face, the neckline, the earrings and the glasses that keep it company. No photo is asked.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { CUT, type Ear, EARS, type Face, FACES, FIT, type Glass, GLASSES, HEAD, type Neck, NECKS } from "@/lib/face-lines";
import type { Lang } from "@/lib/tarot";

const SKIN = ["#F3DAC6", "#E2B892", "#B98058", "#7A4E36"], CLOTH = ["#6E2340", "#2E4A46", "#C08B3E", "#8E9FB5", "#EDE3D2", "#211A22"];
/** Head, neck and shoulders with one neckline, drawn from the lines of lib/face-lines. */
export function Bust({ face, neck, ear, glass, skin = 0, cloth = CLOTH[0]!, className }: { face: Face; neck?: Neck; ear?: Ear; glass?: Glass; skin?: number; cloth?: string; className?: string }) {
  const h = HEAD[face], s = SKIN[skin]!, y = h.lobe, dark = cloth !== "#EDE3D2", lens = { fill: "rgba(255,255,255,.28)", stroke: "#2a1a20", strokeWidth: 2.4 } as const;
  return (
    <svg viewBox="0 0 200 260" aria-hidden className={className}>
      <path d="M100 8C146 8 160 46 157 92C155 126 150 150 140 168L60 168C50 150 45 126 43 92C40 46 54 8 100 8Z" fill="#3b2420" />
      <path d="M10 262C12 212 40 188 84 174L84 122L116 122L116 174C160 188 188 212 190 262Z" fill={s} /><path d="M84 138Q100 152 116 138L116 148Q100 162 84 148Z" fill="rgba(60,25,15,.16)" />
      {neck && <><path d={CUT[neck].d} fill={cloth} className="transition-[d] duration-500" />{CUT[neck].l && <path d={CUT[neck].l} fill="none" stroke={dark ? "rgba(255,255,255,.5)" : "rgba(40,20,26,.45)"} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />}</>}
      <path d={h.d} fill={s} /><path d={`M${100 - h.ear - 2} 60C${100 - h.ear + 8} 34 122 22 ${100 + h.ear} 62C${100 + h.ear + 6} 20 118 8 98 10C66 12 52 34 ${100 - h.ear - 2} 60Z`} fill="#3b2420" />
      <g fill="none" stroke="#3b2420" strokeWidth="2.2" strokeLinecap="round"><path d="M74 67Q82 62 90 66M110 66Q118 62 126 67" /><path d="M76 77Q82 73 89 77M111 77Q118 73 124 77" strokeWidth="2.8" /><path d="M100 80L97 95Q100 98 104 96" stroke="rgba(60,25,15,.4)" strokeWidth="1.6" /></g><path d="M89 109Q95 105 100 107Q105 105 111 109Q100 119 89 109Z" fill="#a8434f" />
      {glass && <g {...lens}>{glass === "round" ? <><circle cx="81" cy="77" r="14" /><circle cx="119" cy="77" r="14" /><path d="M95 75Q100 72 105 75" fill="none" /></> : glass === "square" ? <><rect x="65" y="66" width="30" height="21" rx="4" /><rect x="105" y="66" width="30" height="21" rx="4" /><path d="M95 73L105 73" /></> : glass === "cat" ? <><path d="M62 62Q80 66 96 68Q96 88 81 88Q67 87 62 62Z" /><path d="M138 62Q120 66 104 68Q104 88 119 88Q133 87 138 62Z" /><path d="M96 72L104 72" /></> : <><path d="M66 67L96 67Q97 90 81 92Q66 88 66 67Z" /><path d="M134 67L104 67Q103 90 119 92Q134 88 134 67Z" /><path d="M94 69Q100 65 106 69M95 75L105 75" fill="none" /></>}</g>}
      {ear && [-1, 1].map((k) => { const x = 100 + k * (h.ear + 1); return <g key={k} fill={ear === "hoop" ? "none" : "#D9AE5F"} stroke="#D9AE5F" strokeWidth={ear === "hoop" ? 3 : 1.6}>{ear === "stud" ? <circle cx={x} cy={y} r="4" /> : ear === "hoop" ? <circle cx={x + k * 2} cy={y + 10} r="10" /> : ear === "drop" ? <path d={`M${x} ${y}C${x - 6} ${y + 12} ${x - 6} ${y + 20} ${x} ${y + 21}C${x + 6} ${y + 20} ${x + 6} ${y + 12} ${x} ${y}Z`} /> : <><path d={`M${x} ${y}L${x} ${y + 32}`} /><circle cx={x} cy={y + 35} r="3" /></>}</g>; })}
    </svg>
  );
}

export function FaceLines({ lang, app }: { lang: Lang; app?: boolean }) {
  const t = useTranslations("FaceLines"), line = lineOf(app), [face, setFace] = useState<Face>("oval"), [neck, setNeck] = useState<Neck>("boat"), [ear, setEar] = useState<Ear | "">("drop"), [glass, setGlass] = useState<Glass | "">(""), [skin, setSkin] = useState(1), [cloth, setCloth] = useState(CLOTH[0]!), f = FIT[face];
  useEffect(() => { const q = new URLSearchParams(location.search).get("face"); if (q && (FACES as readonly string[]).includes(q)) { setFace(q as Face); setNeck(FIT[q as Face].best[0]!); } }, []);
  const choose = (x: Face) => { setFace(x); setNeck(FIT[x].best[0]!); setEar(FIT[x].ears[0]!); }, mark = (n: Neck) => (f.best.includes(n) ? "best" : f.less.includes(n) ? "less" : f.also.includes(n) ? "also" : "plain");
  const pill = (on: boolean) => cn("min-h-12 rounded-full border px-5 text-[16.5px] leading-tight transition-colors", on ? "border-gold bg-gold/15" : cn(line, "hover:border-gold/60"));
  return (
    <div className="space-y-16 md:space-y-24">
      <header><h1 className="max-w-4xl font-display text-[clamp(2.7rem,8vw,5.2rem)] leading-[0.98] text-balance">{t("title")}</h1><p className="mt-5 max-w-2xl text-[18px] leading-relaxed opacity-85">{t("lead")}</p></header>
      <section><h2 className={H2}>{t("faceT")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed opacity-80">{t("faceX")}</p>
        <ul className="mt-8 grid grid-cols-3 gap-3 sm:gap-5 lg:grid-cols-6">{FACES.map((x) => <li key={x}><button type="button" aria-pressed={face === x} onClick={() => choose(x)} className={cn("block h-full w-full rounded-[18px] border p-3 text-center transition", face === x ? "border-gold bg-gold/12" : cn(line, "hover:border-gold/60"))}><svg viewBox="30 4 140 146" aria-hidden className="mx-auto w-full max-w-24"><path d={HEAD[x].d} fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M100 28L100 128M62 78L138 78" stroke="#B98A45" strokeWidth="1.4" strokeDasharray="3 5" /></svg><span className="mt-2 block font-display text-[1.2rem] leading-tight">{t(`face.${x}.n`)}</span><span className="mt-1 block text-[15px] leading-snug opacity-75 max-sm:hidden">{t(`face.${x}.x`)}</span></button></li>)}</ul></section>
      <section className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="rounded-[26px] bg-[radial-gradient(90%_70%_at_50%_30%,#F7EBDB,#E4CDB4)] p-6 lg:sticky lg:top-28"><Bust face={face} neck={neck} ear={ear || undefined} glass={glass || undefined} skin={skin} cloth={cloth} className="mx-auto w-full max-w-[380px]" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4"><div role="group" aria-label={t("skin")} className="flex gap-2">{SKIN.map((c, i) => <button key={c} type="button" aria-pressed={skin === i} aria-label={t("tone", { n: i + 1 })} onClick={() => setSkin(i)} className={cn("h-11 w-11 rounded-full ring-1 ring-black/15", skin === i && "ring-[3px] ring-[#8a5a2a]")} style={{ background: c }} />)}</div><div role="group" aria-label={t("cloth")} className="flex flex-wrap gap-1.5 sm:gap-2">{CLOTH.map((c, i) => <button key={c} type="button" aria-pressed={cloth === c} aria-label={t("tone", { n: i + 1 })} onClick={() => setCloth(c)} className={cn("h-11 w-11 rounded-full ring-1 ring-black/15", cloth === c && "ring-[3px] ring-[#8a5a2a]")} style={{ background: c }} />)}</div></div></div>
        <div aria-live="polite"><h2 className={H2}>{t(`face.${face}.n`)}</h2><p className="mt-4 max-w-2xl text-[18px] leading-relaxed">{f.why[lang]}</p>
          <h3 className="mt-9 font-display text-[1.7rem]">{t("neckT")}</h3><div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">{[...NECKS].sort((a, b) => ["best", "also", "plain", "less"].indexOf(mark(a)) - ["best", "also", "plain", "less"].indexOf(mark(b))).map((x) => <button key={x} type="button" aria-pressed={neck === x} onClick={() => setNeck(x)} className={cn("min-h-16 rounded-2xl border px-4 py-2.5 text-left transition-colors", neck === x ? "border-gold bg-gold/15" : cn(line, "hover:border-gold/60"))}><span className="block text-[16.5px] leading-tight">{t(`neck.${x}`)}</span>{mark(x) !== "plain" && <span className={cn("mt-0.5 block text-[14.5px]", mark(x) === "best" ? "text-gold" : "opacity-65")}>{t(`mark.${mark(x) as "best"}`)}</span>}</button>)}</div>
          <h3 className="mt-9 font-display text-[1.7rem]">{t("earT")}</h3><p className="mt-2 max-w-xl text-[17px] leading-relaxed">{f.ear[lang]}</p><div className="mt-4 flex flex-wrap gap-2.5">{EARS.map((x) => <button key={x} type="button" aria-pressed={ear === x} onClick={() => setEar(ear === x ? "" : x)} className={pill(ear === x)}>{t(`ear.${x}`)}</button>)}</div>
          <h3 className="mt-9 font-display text-[1.7rem]">{t("eyeT")}</h3><p className="mt-2 max-w-xl text-[17px] leading-relaxed">{f.eye[lang]}</p><div className="mt-4 flex flex-wrap gap-2.5">{GLASSES.map((x) => <button key={x} type="button" aria-pressed={glass === x} onClick={() => setGlass(glass === x ? "" : x)} className={pill(glass === x)}>{t(`eye.${x}`)}</button>)}</div></div>
      </section>
      <section className={cn("grid gap-5 border-t pt-9 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-14", line)}><h2 className={H2}>{t("noteT")}</h2><div className="max-w-2xl"><p className="text-[18px] leading-relaxed">{t("note")}</p><Link href={app ? "/hovapp/shop" : "/shop"} className="mt-5 inline-flex min-h-12 items-center text-[17px] underline decoration-gold/60 underline-offset-[6px]">{t("shop")}</Link></div></section>
    </div>
  );
}

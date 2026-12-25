"use client";
// The secrets of each Venus (D10, D12–D16, 25/12/2026): scent, jewels and metals, the weather of today, the forbidden colour, after fifty, the wedding.
// One room for each kind; the texts arrive from the server (lib/brain/style-read.ts), one language and one kind at a time.
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { PerfumeBottle } from "@/components/astrology/PerfumeBottle";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { lineOf } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { type Place, placeOf } from "@/lib/born";
import { cn } from "@/lib/cn";
import { GEMS } from "@/lib/gems";
import { FORBIDDEN, SECRET, type SecretKind, type SecretTexts, SKIES, type Sky, type WeatherNow } from "@/lib/secrets";
import { swatchStyle } from "@/lib/venus-traits";
import { type RoomData, RoomTop, usePick } from "./rooms";

type Room = RoomData & { texts: SecretTexts; /** The other secrets that are open. */ open: SecretKind[]; /** The page of make-up and hair is open. */ beauty: boolean };
const BIG = "font-display text-[clamp(1.75rem,4.9vw,2.8rem)] leading-[1.16] text-balance";
const painted = (s: Sign): React.CSSProperties => { const c = FORBIDDEN[s]; return c.how === "check" ? { background: `repeating-conic-gradient(${c.a} 0 25%, ${c.b} 0 50%) 0 0 / 56px 56px` } : c.how === "candy" ? { background: `linear-gradient(120deg, ${c.a}, ${c.b})` } : { background: c.a }; };

/** One line: what it is about on the left, the text on the right. */
function Lines({ rows, app }: { rows: [string, string][]; app?: boolean }) {
  return <dl>{rows.map(([k, v]) => <div key={k} className={cn("grid gap-x-14 gap-y-2 border-t py-6 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:py-8", lineOf(app))}><dt className="font-display text-[clamp(1.35rem,3.6vw,1.8rem)] leading-tight text-gold">{k}</dt><dd className="max-w-2xl text-[17.5px] leading-relaxed md:text-[18.5px]">{v}</dd></div>)}</dl>;
}

export function SecretRoom({ kind, ...d }: Room & { kind: SecretKind }) {
  const t = useTranslations("Secrets"), [s, pick, mine, ready] = usePick();
  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-14 md:space-y-20">
      <RoomTop title={t(`k.${kind}.t`)} lead={t(`k.${kind}.lead`)} d={d} sign={s} pick={pick} mine={mine} label={t("ring")} pic={SECRET[kind].pic} />
      {kind === "scent" ? <Scent d={d} s={s} /> : kind === "jewels" ? <Jewels d={d} s={s} /> : kind === "forbidden" ? <Forbidden d={d} s={s} pick={pick} /> : kind === "weather" ? <Weather d={d} s={s} /> : kind === "fifty" ? <Fifty d={d} s={s} /> : <Wedding d={d} s={s} />}
      <nav aria-label={t("more")}>
        <h2 className={H2}>{t("more")}</h2>
        <ul className={cn("mt-6 border-b", lineOf(d.app))}>{d.open.filter((k) => k !== kind).map((k) => <li key={k}><Door href={`${d.app ? "/hovapp" : "/venus"}/secrets/${k}?sign=${s}`} icon={SECRET[k].icon} title={t(`k.${k}.t`)} text={t(`k.${k}.n`)} app={d.app} /></li>)}{d.beauty && <li><Door href={`${d.app ? "/hovapp" : ""}/venus/${s}/beauty`} icon="edit" title={t("beautyT")} text={t("beautyN")} app={d.app} /></li>}</ul>
      </nav>
    </div>
  );
}
function Door({ href, icon, title, text, app }: { href: string; icon: React.ComponentProps<typeof Icon>["name"]; title: string; text: string; app?: boolean }) {
  return <Link href={href} className={cn("group grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-4 border-t py-5 md:grid-cols-[2rem_minmax(0,5fr)_minmax(0,7fr)_auto] md:gap-x-6", lineOf(app))}><Icon name={icon} className="h-7 w-7 text-gold" /><span className="font-display text-[clamp(1.4rem,3.8vw,1.9rem)] leading-tight group-hover:text-gold">{title}</span><span className="col-start-2 mt-1 text-[16px] leading-snug opacity-75 md:col-start-auto md:mt-0">{text}</span><Icon name="arrow" className="col-start-3 row-start-1 h-5 w-5 text-gold transition-transform group-hover:translate-x-1 md:col-start-4" /></Link>;
}
type One = { d: Room; s: Sign };

function Scent({ d, s }: One) {
  const t = useTranslations("Secrets"), p = useTranslations("Perfume"), x = d.texts[s]!, deep = useFeature("perfume3d");
  // «Top: … Heart: … Base: …» written as the three floors of the perfume.
  const floors = x.notes!.split(/\.\s+/).map((v) => v.replace(/\.$/, "").split(/:\s+/)).filter((v) => v.length === 2), ok = floors.length === 3;
  return (
    <>
      <section className="grid items-center gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        {deep ? <PerfumeBottle sign={s} notes={p(`signs.${s}.notes`).split("·").map((v) => v.trim())} label={p("notes")} className="mx-auto w-full max-w-[380px]" /> : null}
        <div className={cn("min-w-0", !deep && "md:col-span-2")}>
          <h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2>
          {ok ? <ol className="mt-7">{floors.map(([k, v], i) => <li key={k} className={cn("border-t py-5", lineOf(d.app))} style={{ paddingInlineStart: `${(2 - i) * 7}%` }}><span className="text-[16px] text-gold">{k}</span><span className="mt-1 block font-display text-[clamp(1.45rem,4vw,2.1rem)] leading-tight first-letter:uppercase">{v}</span></li>)}</ol> : <p className={cn("mt-6", BIG)}>{x.notes}</p>}
        </div>
      </section>
      <Lines app={d.app} rows={(["how", "evening", "season", "choose", "avoid"] as const).map((k) => [t(`f.scent.${k}`), x[k]!])} />
    </>
  );
}

function Jewels({ d, s }: One) {
  const t = useTranslations("Secrets"), x = d.texts[s]!, g = GEMS[s];
  return (
    <>
      <section className="grid items-center gap-8 sm:grid-cols-[auto_minmax(0,1fr)] md:gap-14">
        <span aria-hidden className="relative mx-auto block h-44 w-44 rounded-full p-[14px] shadow-[0_24px_50px_-20px_rgba(0,0,0,.55)] sm:h-56 sm:w-56" style={{ background: `conic-gradient(from 210deg, ${g.metal}, #fff8ea 12%, ${g.metal} 28%, #5b4a30 44%, ${g.metal} 58%, #fff3d8 72%, ${g.metal})` }}><span className="block h-full w-full rounded-full" style={{ background: `radial-gradient(circle at 34% 28%, #fff 0 4%, ${g.colour} 22%, ${g.deep} 88%)`, boxShadow: "inset 0 -10px 26px rgba(0,0,0,.35)" }} /></span>
        <div className="min-w-0"><h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2><p className={cn("mt-5", BIG)}>{x.metal}</p></div>
      </section>
      <Lines app={d.app} rows={(["where", "market", "mix", "leave"] as const).map((k) => [t(`f.jewels.${k}`), x[k]!])} />
    </>
  );
}

function Forbidden({ d, s, pick }: One & { pick: (s: Sign) => void }) {
  const t = useTranslations("Secrets"), x = d.texts[s]!, c = FORBIDDEN[s], [name, ...rest] = x.colour!.split(/(?<=[.!?])\s+/), mine = d.traits[s].colours.slice(0, 6);
  return (
    <>
      <section>
        <div className="flex min-h-[46svh] items-end overflow-hidden rounded-[26px] border border-current/10 p-5 sm:p-10" style={painted(s)}><div className="max-w-2xl rounded-[18px] p-5 sm:p-7" style={{ background: c.how === "check" ? c.a : "transparent", color: c.ink }}><h2 className="font-display text-[clamp(2rem,6.4vw,4rem)] leading-[1] text-balance">{name!.replace(/\.$/, "")}</h2>{rest.length > 0 && <p className="mt-4 text-[18px] leading-relaxed">{rest.join(" ")}</p>}</div></div>
      </section>
      <Lines app={d.app} rows={(["allowed", "love", "instead"] as const).map((k) => [t(`f.forbidden.${k}`), x[k]!])} />
      <section><h2 className={H2}>{t("yours")}</h2><ul className="mt-7 grid grid-cols-3 gap-4 sm:grid-cols-6">{mine.map((m) => <li key={m.hex}><span aria-hidden className={cn("block aspect-[3/4] rounded-2xl border", lineOf(d.app))} style={swatchStyle(m)} /><span className="mt-2 block text-[15.5px] leading-snug first-letter:uppercase">{m.name}</span></li>)}</ul></section>
      <section><h2 className={H2}>{t("all12")}</h2><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("all12X")}</p><ul className="mt-7 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">{SIGNS.map((k) => <li key={k}><button type="button" aria-pressed={k === s} onClick={() => { pick(k); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }} className="group block w-full text-left"><span aria-hidden className={cn("block h-20 rounded-2xl border transition-transform group-hover:-translate-y-1", k === s ? "border-[#C9A46A] ring-2 ring-[#C9A46A]" : lineOf(d.app))} style={painted(k)} /><span className="mt-2 flex items-center gap-1.5 text-[15.5px]"><SignGlyph sign={k} variant="line" className="h-4 w-4 shrink-0 text-gold" /><span className="truncate">{d.signs[k]}</span></span></button></li>)}</ul></section>
    </>
  );
}

const WARSAW: CityOption & Place = { id: 0, name: "Warszawa", country: "PL", region: "", timeZone: "Europe/Warsaw", latitude: 52.23, longitude: 21.01 };
function Weather({ d, s }: One) {
  const t = useTranslations("Secrets"), tc = useTranslations("Calculator.form"), [city, setCity] = useState<CityOption | null>(WARSAW), [now, setNow] = useState<WeatherNow | null>(null), [bad, setBad] = useState(false), [own, setOwn] = useState<Sky | null>(null);
  useEffect(() => {
    if (!city) return;
    let off = false;
    setBad(false); setNow(null);
    void (async () => {
      const p = city.id === 0 ? WARSAW : await placeOf(city.id), r = p && await fetch(`/api/weather?lat=${p.latitude.toFixed(2)}&lon=${p.longitude.toFixed(2)}`).catch(() => null);
      if (off) return;
      if (r?.ok) { setNow((await r.json()) as WeatherNow); setOwn(null); } else setBad(true);
    })();
    return () => { off = true; };
  }, [city]);
  const el = ELEMENT_OF[s], sky: Sky = own ?? now?.sky ?? "mild", moon = now && d.texts.moon?.[ELEMENT_OF[now.moon]]?.replace("{moon}", d.signsIn[now.moon]);
  return (
    <>
      <section className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14">
        <div className="min-w-0 rounded-[26px] bg-[radial-gradient(120%_90%_at_15%_0%,#23304f_0%,#0f1220_62%)] p-6 text-[#EEF1F8] sm:p-8">
          <CityField label={<span className="text-[15.5px] tracking-normal text-white/75 normal-case">{t("city")}</span>} hint="" placeholder={tc("cityPlaceholder")} emptyText={tc("cityNone")} value={city} onChange={setCity} />
          <p role="status" className="mt-7 min-h-[7.5rem]">{now ? <><span className="block font-display text-[clamp(4rem,15vw,6.4rem)] leading-[0.85] tabular-nums">{now.t}°</span><span className="mt-4 block text-[17px] text-white/85">{t(`sky.${now.sky}`)} · {t("wind", { n: now.wind })}</span></> : <span className="block max-w-xs pt-3 text-[17px] leading-relaxed text-white/80">{bad ? t("noWeather") : city ? t("asking") : t("chooseCity")}</span>}</p>
          <p className="mt-4 text-[14px] text-white/60">{t("source")}</p>
        </div>
        <div className="min-w-0 self-center"><h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2><p aria-live="polite" className={cn("mt-5", BIG)}>{d.texts[el]?.[sky]}</p>{moon && <p className={cn("mt-7 border-t pt-5 text-[17.5px] leading-relaxed", lineOf(d.app))}>{moon}</p>}</div>
      </section>
      <section><h2 className={H2}>{t("allSkies")}</h2><ul className={cn("mt-6 border-b", lineOf(d.app))}>{SKIES.map((k) => <li key={k} className={cn("border-t", lineOf(d.app))}><button type="button" aria-pressed={k === sky} onClick={() => setOwn(k)} className={cn("grid w-full gap-x-14 gap-y-1.5 py-5 text-left md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]", k !== sky && "opacity-75 hover:opacity-100")}><span className={cn("font-display text-[clamp(1.35rem,3.6vw,1.8rem)] leading-tight", k === sky && "text-gold")}>{t(`sky.${k}`)}</span><span className="max-w-2xl text-[17.5px] leading-relaxed">{d.texts[el]?.[k]}</span></button></li>)}</ul></section>
    </>
  );
}

function Fifty({ d, s }: One) {
  const t = useTranslations("Secrets"), x = d.texts[s]!;
  return <section><h2 className={H2}>{t("for", { sign: d.signsIn[s] })}</h2><ol className="mt-8">{(["stays", "change", "worth", "letgo"] as const).map((k) => <li key={k} className={cn("border-t py-8 md:py-11", lineOf(d.app))}><h3 className="text-[17px] text-gold">{t(`f.fifty.${k}`)}</h3><p className={cn("mt-3 max-w-4xl", BIG)}>{x[k]}</p></li>)}</ol></section>;
}

function Wedding({ d, s }: One) {
  const t = useTranslations("Secrets"), x = d.texts[s]!;
  return (
    <>
      <section className="rounded-[26px] bg-[#FBF6EF] p-6 text-[#2A1820] sm:p-12"><h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]">{t("for", { sign: d.signsIn[s] })}</h2><p className={cn("mt-6 max-w-4xl", BIG)}>{x.dress}</p><p className="mt-7 max-w-2xl border-t border-[#2A1820]/15 pt-6 text-[18px] leading-relaxed"><span className="block text-[16px] text-[#8A5A2E]">{t("f.wedding.white")}</span>{x.white}</p></section>
      <Lines app={d.app} rows={(["head", "guest", "after"] as const).map((k) => [t(`f.wedding.${k}`), x[k]!])} />
    </>
  );
}

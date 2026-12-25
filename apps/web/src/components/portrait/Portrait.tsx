"use client";
// The astrological portrait (owner's girlfriend's request, 24/12/2026): Ascendant, Venus and Midheaven in front, each explained, and one complete look made of the three.
// Without the time of birth it stays whole: Venus says her part, and a small game chooses among the Ascendants really possible that day in that city.
import { ELEMENT_OF, type Element, RULER_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { readRough, rememberBirth, rememberRough, useBirth } from "@/components/auth/useBirth";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { Icon, type IconName } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { saveAstroProfile } from "@/lib/actions/account";
import { PairLink } from "@/components/sunrising/Mine";
import { cn } from "@/lib/cn";
import { tensionOf } from "@/lib/lab";
import { lightImg, lightUrl } from "@/lib/light-img";
import { pageOn } from "@/lib/places";
import { PARTS, type Part, type Portrait as Sky, portraitOf, type PortraitData } from "@/lib/portrait";
import { swatchStyle } from "@/lib/venus-traits";
import { Horizon } from "./Horizon";

type Know = "yes" | "part" | "no";
type Form = { date: string; city: CityOption | null; know: Know; time: string; part: Part | "" };
const ELEMENTS: Element[] = ["fire", "earth", "air", "water"];

export function Portrait({ data, app }: { data: PortraitData; app?: boolean }) {
  const t = useTranslations("Portrait"), tr = useTranslations("Rising"), tm = useTranslations("MidSky"), ts = useTranslations("Sheet"), tl = useTranslations("Lab.tension"), tst = useTranslations("Style"), tp = useTranslations("Perfume"), tb = useTranslations("Astrology.bodies"), tc = useTranslations("Calculator");
  const birth = useBirth(), { user, profile, refresh } = useAuth(), ui = useSiteUi(), id = useId(), top = useRef<HTMLDivElement>(null), begun = useRef(false);
  const [f, setF] = useState<Form>({ date: "", city: null, know: "yes", time: "", part: "" }), [sky, setSky] = useState<Sky | null>(null), [guess, setGuess] = useState<Sign | null>(null), [edit, setEdit] = useState(false), [busy, setBusy] = useState(false), [bad, setBad] = useState(""), [room, setRoom] = useState<Element | null>(null);
  const set = (p: Partial<Form>) => { setF((x) => ({ ...x, ...p })); setBad(""); };

  const read = async (q: Form, sign: Sign | null) => {
    setBusy(true); setBad("");
    try {
      const w = q.know === "part" && q.part ? PARTS[q.part] : undefined;
      const s = await portraitOf({ date: q.date, time: q.know === "yes" ? q.time || undefined : undefined, from: w?.[0], to: w?.[1], cityId: q.city?.id });
      setSky(s); setRoom(null); setEdit(false);
      setGuess(sign && !s.exact && s.options.some((o) => o.sign === sign) ? sign : null);
      return s;
    } catch { setBad("net"); return null; } finally { setBusy(false); }
  };
  // What is already known opens by itself, once.
  useEffect(() => {
    if (!birth.ready || begun.current) return;
    begun.current = true;
    if (!birth.date) return;
    const r = readRough(birth.date), q: Form = { date: birth.date, city: birth.city, time: birth.time, know: birth.time ? "yes" : r?.know ?? "no", part: (r?.part as Part | undefined) ?? "" };
    setF(q); void read(q, (r?.sign as Sign | undefined) ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birth.ready]);

  const go = async () => {
    if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(f.date) || f.date > new Date().toISOString().slice(0, 10)) return setBad("date");
    if (f.know === "yes" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time)) return setBad("time");
    if (f.know === "part" && !f.part) return setBad("part");
    const s = await read(f, null); if (!s) return;
    rememberBirth({ date: f.date, time: f.know === "yes" ? f.time : "", city: f.city });
    if (f.know !== "yes") rememberRough({ date: f.date, know: f.know, part: f.part });
    // The member's own date without its time: completed in the account, so nobody asks again.
    if (user && f.know === "yes" && f.city && profile?.birth_date === f.date && !profile.birth_time) { await saveAstroProfile({ date: f.date, time: f.time, cityId: f.city.id }); await refresh(); }
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  const choose = (s: Sign | null) => { setGuess(s); if (s) rememberRough({ date: f.date, know: f.know === "part" ? "part" : "no", part: f.part, sign: s }); else setRoom(null); };

  const line = app ? "border-white/15" : "border-hairline", h2 = "font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]", box = cn("rounded-[22px] border p-5 sm:p-7", line), small = "text-[14px] opacity-70";
  const on = (h: string) => pageOn(h, ui.features ?? {}, ui.placeOff), name = (s: Sign) => data.signs[s] ?? s, inn = (s: Sign) => data.signsIn[s] ?? s;
  const pill = (yes: boolean) => cn("min-h-12 rounded-full border px-5 text-[16px] transition-colors", yes ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]");

  const form = (
    <form className="mt-8 max-w-2xl space-y-7" onSubmit={(e) => { e.preventDefault(); void go(); }}>
      <div className="grid gap-6 sm:grid-cols-2">
        <div><label htmlFor={`${id}d`} className="block text-[15px] text-white/70">{t("form.date")}</label><input id={`${id}d`} type="date" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={f.date} onChange={(e) => set({ date: e.target.value })} aria-invalid={bad === "date"} className="mt-3 h-12 w-full border-b border-[#EDE6DA]/40 bg-transparent text-[18px] [color-scheme:dark] focus:border-[#C9A46A] focus:outline-none" /></div>
        <CityField label={<span className="text-[15px] tracking-normal text-white/70 normal-case">{t("form.city")}</span>} hint="" placeholder={tc("form.cityPlaceholder")} emptyText={tc("form.cityNone")} value={f.city} onChange={(city) => set({ city })} />
      </div>
      <fieldset><legend className="text-[15px] text-white/70">{t("form.when")}</legend>
        <div className="mt-3 flex flex-wrap gap-2.5">{(["yes", "part", "no"] as const).map((k) => <button key={k} type="button" aria-pressed={f.know === k} onClick={() => set({ know: k })} className={pill(f.know === k)}>{t(`form.${k}`)}</button>)}</div>
        {f.know === "yes" && <input type="time" aria-label={t("form.time")} value={f.time} onChange={(e) => set({ time: e.target.value })} aria-invalid={bad === "time"} className="mt-5 block h-14 w-44 rounded-xl border border-white/25 bg-white/[0.04] px-4 text-[20px] [color-scheme:dark] focus:border-[#C9A46A] focus:outline-none" />}
        {f.know === "part" && <div className="mt-5 grid max-w-lg grid-cols-2 gap-2.5 sm:grid-cols-4">{(Object.keys(PARTS) as Part[]).map((k) => <button key={k} type="button" aria-pressed={f.part === k} onClick={() => set({ part: k })} className={cn("min-h-16 rounded-2xl border px-3 text-left text-[16px] leading-tight transition-colors", f.part === k ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-white/20 hover:border-[#C9A46A]")}>{t(`form.parts.${k}`)}<span className="mt-1 block text-[14px] text-white/60">{PARTS[k][0]}–{PARTS[k][1]}</span></button>)}</div>}
        {f.know === "no" && <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/75">{t("form.noMatter")}</p>}
      </fieldset>
      {bad && <p role="alert" className="text-[16px] text-[#F0A79A]">{t(`form.bad.${bad}` as "form.bad.date")}</p>}
      <button type="submit" disabled={busy} className="inline-flex min-h-14 items-center gap-3 rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14] transition-colors hover:bg-[#d8b67e] disabled:opacity-60">{busy ? t("form.busy") : t("form.go")}<Icon name="arrow" className="h-4 w-4" /></button>
    </form>
  );
  const shell = "relative scroll-mt-28 overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-14";
  if (!sky) return (
    <div ref={top} className={shell}>
      <h1 className="max-w-3xl font-display text-[clamp(2.7rem,8.5vw,5.4rem)] leading-[0.93]">{t("title")}</h1>
      <p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
      {busy && !edit && birth.date ? <p aria-live="polite" className="mt-10 animate-pulse text-[17px] text-[#E8CB8F]">{t("form.busy")}</p> : form}
    </div>
  );

  const P = sky.points, v = P.Venus.sign, opt = guess ? sky.options.find((o) => o.sign === guess) : undefined;
  const a = sky.ascendant?.sign ?? guess, mc = sky.midheaven?.sign ?? opt?.mc ?? null, tv = data.traits[v], fab = tv.fabrics.slice(0, 3);
  const say = (s: Sign, k: string) => ts(`signs.${s}.${k}` as "signs.aries.jewels"), cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const look: [IconName, string, string, React.ReactNode][] = [
    ...(a ? [["ascendant", t("rows.line"), t("from.rising"), cap(tr(`${a}.cut`))] as [IconName, string, string, React.ReactNode]] : []),
    ["drops", t("rows.cloth"), t("from.venus"), <span key="c"><span className="flex flex-wrap gap-2">{tv.colours.slice(0, 5).map((c, i) => <span key={i} title={c.name} className={cn("h-11 w-11 rounded-full border", line)} style={swatchStyle(c)} />)}</span><span className="mt-2.5 block">{fab.map((x) => x.name).join(", ")}</span></span>],
    ["star", t("rows.jewel"), t("from.venus"), cap(say(v, "jewels"))],
    ...(a ? [["moon", t("rows.hair"), t("from.rising"), tr(`${a}.hair`)], ["eye", t("rows.face"), t("from.rising"), tr(`${a}.face`)]] as [IconName, string, string, React.ReactNode][] : [["eye", t("rows.face"), t("from.venus"), cap(say(v, "makeup"))]] as [IconName, string, string, React.ReactNode][]),
    ["heart", t("rows.scent"), t("from.venus"), `${tp(`signs.${v}.family` as "signs.aries.family")}: ${tp(`signs.${v}.notes` as "signs.aries.notes")}`],
  ];
  const moments: [string, string, Sign, string, string][] = [
    ...(a ? [["day", t("from.rising"), a, cap(tr(`${a}.day`)), data.pics[a].look] as [string, string, Sign, string, string]] : []),
    ["please", t("from.venus"), v, `${tst(`${v}.signature`)}. ${cap(say(v, "pieces"))}.`, data.pics[v].portrait],
    ...(mc ? [["work", t("from.mc"), mc, cap(tm(`${mc}.work`)), data.pics[mc].portrait] as [string, string, Sign, string, string]] : []),
    ["home", t("from.moon"), P.Moon.sign, t(`moon.${P.Moon.sign}`), data.pics[P.Moon.sign].still],
    ["move", t("from.mars"), P.Mars.sign, t(`mars.${P.Mars.sign}`), data.pics[P.Mars.sign].still],
  ];
  const kind = a ? tensionOf(a, v) : null, unsure = (["Sun", "Moon", "Venus", "Mars"] as const).filter((b) => P[b].turns);
  // One card for each sign, also when it rises twice (just after midnight and before the next one).
  const signsUp = [...new Set(sky.options.map((o) => o.sign))], few = signsUp.length <= 5, cards = few ? signsUp : room ? signsUp.filter((s) => ELEMENT_OF[s] === room) : [];
  const Three = ([["rising", a, sky.ascendant?.degree], ["venus", v, P.Venus.degree], ["mc", mc, sky.midheaven?.degree]] as ["rising" | "venus" | "mc", Sign | null, number | undefined][]);
  const Facts = ({ rows }: { rows: [string, string][] }) => <dl className="mt-6 space-y-5">{rows.map(([k, x]) => <div key={k} className={cn("border-t pt-4", line)}><dt className={small}>{k}</dt><dd className="mt-1 text-[17px] leading-relaxed">{x}</dd></div>)}</dl>;
  const passport = `/calculator?d=${f.date}${f.know === "yes" && f.time ? `&t=${f.time}` : ""}${f.city ? `&c=${f.city.id}` : ""}`;
  const links: [string, IconName, string][] = [
    ...(on(app ? "/hovapp/venus/mine" : "/account/venus") ? [[app ? "/hovapp/venus/mine" : user ? "/account/venus" : `/venus/${v}`, "venus", user || app ? t("links.venus") : t("sameVenus", { sign: inn(v) })] as [string, IconName, string]] : []),
    ...(on(app ? "/hovapp/sheet" : "/venus/style") ? [[app ? "/hovapp/sheet" : `/venus/style?sign=${v}${P.Venus.house ? `&house=${P.Venus.house}` : ""}`, "atelier", t("links.sheet")] as [string, IconName, string]] : []),
    ...(!app && a ? [[`/portrait/rising/${a}`, "ascendant", t("links.rising")] as [string, IconName, string]] : []), ...(!app && mc ? [[`/portrait/midheaven/${mc}`, "star", t("links.mc")] as [string, IconName, string]] : []),
    ...(!app ? [[passport, "calculator", t("links.passport")] as [string, IconName, string]] : []),
  ];

  return (
    <div className="space-y-16 md:space-y-24">
      <div ref={top} className={shell}>
        <div className={cn("grid items-center gap-10", a && "lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]")}>
          <div className="min-w-0">
            <h1 className="text-[17px] text-white/75">{t("title")}</h1>
            <ul className="mt-4">{Three.map(([k, s, deg]) => (
              <li key={k} className="border-t border-white/12 py-4 first:border-0 sm:py-5">
                <p className="text-[15px] text-[#E8CB8F]">{t(`p.${k}.ask`)}</p>
                {s ? <p className="mt-1 flex items-center gap-3 sm:gap-4"><SignGlyph sign={s} variant="line" className="h-8 w-8 shrink-0 text-[#D9B36A] sm:h-10 sm:w-10" /><span className="min-w-0 font-display text-[clamp(1.9rem,7.4vw,3.5rem)] leading-[1]">{t(`p.${k}.name`)} <span className="whitespace-nowrap">{name(s)}</span></span></p>
                  : <a href="#pt-guess" className="mt-1 inline-flex min-h-12 items-center gap-3 font-display text-[clamp(1.9rem,7.4vw,3.5rem)] leading-[1] text-white/55 underline decoration-[#C9A46A]/60 decoration-1 underline-offset-8 hover:text-white">{t(`p.${k}.name`)} {t("unknown")}</a>}
                {s && <p className="mt-1.5 text-[15px] text-white/65">{deg != null ? `${Math.floor(deg)}° · ${t(`p.${k}.dresses`)}` : `${t("chosen")} · ${t(`p.${k}.dresses`)}`}</p>}
              </li>
            ))}</ul>
          </div>
          {a && <Horizon rising={{ sign: a, degree: sky.ascendant?.degree ?? 15 }} mc={sky.midheaven ?? null} dots={(["Sun", "Moon", "Venus", "Mars"] as const).map((b) => ({ body: b, sign: P[b].sign, degree: P[b].degree }))} label={Three.filter((x) => x[1]).map(([k, s]) => `${t(`p.${k}.name`)}: ${name(s!)}`).join(", ")} className="mx-auto max-w-[460px]" />}
        </div>
        {edit ? <div className="mt-8 border-t border-white/12 pt-2">{form}</div> : <button type="button" onClick={() => setEdit(true)} className="mt-6 inline-flex min-h-12 items-center gap-2.5 text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t("form.edit")}</button>}
      </div>

      {!sky.exact && (
        <section id="pt-guess" className="scroll-mt-32">
          {guess && opt ? <div className={cn(box, "sm:flex sm:items-center sm:justify-between sm:gap-8")}><div><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.5rem)] leading-tight">{t("guess.yours", { sign: inn(guess) })}</h2><p className="mt-2 text-[16.5px] opacity-80">{sky.options.filter((o) => o.sign === guess).map((o) => t("guess.hours", { from: o.from, to: o.to })).join("; ")}</p><p className="mt-3 max-w-xl text-[15px] leading-relaxed opacity-70">{t("guess.game")}</p></div><button type="button" onClick={() => choose(null)} className={cn("mt-5 min-h-12 shrink-0 rounded-full border px-6 text-[16px] hover:border-gold sm:mt-0", line)}>{t("guess.again")}</button></div> : <>
            <h2 className={h2}>{t("guess.title")}</h2>
            {!sky.options.length ? <><p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("guess.city")}</p><button type="button" onClick={() => { setEdit(true); top.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }} className="mt-5 inline-flex min-h-12 items-center rounded-full bg-[#7A1E4E] px-7 text-[16px] text-[#FBEFE6] hover:bg-[#8f255c]">{t("form.edit")}</button></> : <>
              <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("guess.lead")}</p>
              <p className="mt-7 font-display text-2xl">{!few && !room ? t("guess.room") : t("guess.like")}</p>
              {!few && !room ? <ul className="mt-4 grid gap-3 sm:grid-cols-2">{ELEMENTS.map((e) => <li key={e}><button type="button" onClick={() => setRoom(e)} className={cn("h-full min-h-20 w-full rounded-[18px] border p-5 text-left text-[17px] leading-relaxed transition-colors hover:border-gold hover:bg-gold/10", line)}>{t(`room.${e}`)}</button></li>)}</ul>
                : <><ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{cards.map((s) => <li key={s}><button type="button" onClick={() => choose(s)} className={cn("h-full min-h-28 w-full rounded-[18px] border p-5 text-left text-[17px] leading-relaxed transition-colors hover:border-gold hover:bg-gold/10", line)}>{tr(`${s}.seen`)}</button></li>)}</ul>{!few && <button type="button" onClick={() => setRoom(null)} className="mt-4 min-h-12 text-[16px] text-gold underline underline-offset-[6px]">{t("guess.back")}</button>}</>}
            </>}
          </>}
        </section>
      )}

      <section>
        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <figure className="relative overflow-hidden rounded-[24px] bg-current/[0.05]"><img {...lightImg(data.pics[a ?? v].look, 828)} alt="" className="aspect-[3/4] w-full object-cover object-top" /><span aria-hidden className="absolute inset-x-0 bottom-0 flex h-3">{tv.colours.slice(0, 5).map((c, i) => <span key={i} className="flex-1" style={swatchStyle(c)} />)}</span></figure>
          <div className="min-w-0"><h2 className={h2}>{t("look")}</h2><p className="mt-3 max-w-xl text-[17px] leading-relaxed opacity-80">{a ? t("lookX") : t("lookNo")}</p>
            <dl className="mt-6">{look.map(([ic, k, who, x]) => <div key={k} className={cn("grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 border-t py-4", line)}><Icon name={ic} className="mt-1 h-5 w-5 text-gold" /><div className="min-w-0"><dt className="flex flex-wrap items-baseline justify-between gap-x-4 text-[15px]"><span className="opacity-75">{k}</span><span className="text-[14px] text-gold">{who}</span></dt><dd className="mt-1.5 text-[17px] leading-relaxed">{x}</dd></div></div>)}</dl>
          </div>
        </div>
        {a && kind && <div className="mt-8 grid gap-6 rounded-[24px] bg-[#7A1E4E] p-6 text-[#FBEFE6] sm:p-9 md:mt-12 md:grid-cols-2 md:gap-12"><div><p className="text-[15px] text-white/75">{t("pair", { a: inn(a), v: inn(v) })}</p><h3 className="mt-2 font-display text-[clamp(2rem,5vw,3rem)] leading-none">{tl(`kind.${kind}.label`)}</h3><p className="mt-4 text-[17px] leading-relaxed text-white/90">{tl(`kind.${kind}.text`)}</p></div><div className="md:border-l md:border-white/20 md:pl-12"><h4 className="text-[15px] text-white/75">{tl("bridge")}</h4><p className="mt-2 font-display text-[22px] leading-snug">{tl(`kind.${kind}.bridge`)}</p></div></div>}
      </section>

      <section>
        <h2 className={h2}>{t("moments")}</h2>
        <ul className="mt-7">{moments.map(([k, who, s, x, pic]) => (
          <li key={k} className={cn("grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-4 border-t py-4 last:border-b sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1.5fr)] sm:gap-8", line)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightUrl(pic, 256)} alt="" loading="lazy" className="aspect-square w-full self-start rounded-2xl object-cover object-[50%_18%]" />
            <div className="min-w-0"><h3 className="font-display text-[clamp(1.4rem,4.4vw,1.9rem)] leading-tight">{t(`when.${k}` as "when.day")}</h3><p className="mt-1 text-[15px] text-gold">{who} · {name(s)}</p><p className="mt-2 text-[16px] leading-relaxed sm:hidden">{x}</p></div>
            <p className="hidden text-[17px] leading-relaxed sm:block">{x}</p>
          </li>
        ))}</ul>
      </section>

      {(a || mc) && <section className={cn("grid gap-12", a && mc && "md:grid-cols-2 md:gap-14")}>
        {a && <div><h2 className={h2}>{t("firstT")}</h2><p className="mt-4 font-display text-[clamp(1.35rem,3.6vw,1.7rem)] leading-snug">{tr(`${a}.seen`)}</p><Facts rows={[[t("wearFirst"), tr(`${a}.first`)], [t("entry"), tr(`${a}.entry`)], [t("trap"), tr(`${a}.trap`)]]} /></div>}
        {mc && <div><h2 className={h2}>{t("pubT")}</h2><p className="mt-4 font-display text-[clamp(1.35rem,3.6vw,1.7rem)] leading-snug">{tm(`${mc}.known`)}</p><Facts rows={[[t("talk"), tm(`${mc}.talk`)], [t("call"), tm(`${mc}.call`)], [t("pubTrap"), tm(`${mc}.trap`)]]} /></div>}
      </section>}

      <section>
        <h2 className={h2}>{t("back")}</h2>
        {a && <PairLink sun={P.Sun.sign} rising={a} app={app} className="mt-6" />}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {a && <div className={box}><h3 className="font-display text-2xl leading-tight">{t("ruler")}</h3><p className="mt-3 text-[17px] leading-relaxed">{t(`rul.${RULER_OF[a]}`)}</p></div>}
          <div className={box}><h3 className="font-display text-2xl leading-tight">{t("element")}</h3><p className="mt-3 text-[17px] leading-relaxed">{t(`el.${sky.element}`)}</p></div>
          {sky.first.length > 0 && <div className={cn(box, "md:col-span-2")}><h3 className="font-display text-2xl leading-tight">{t("firstH")}</h3><ul className="mt-3 space-y-2.5">{sky.first.map((b) => <li key={b} className="text-[17px] leading-relaxed">{t(`inFirst.${b}`)}</li>)}</ul></div>}
          <div className={cn(box, "md:col-span-2")}><h3 className="font-display text-2xl leading-tight">{t("others")}</h3><ul className="mt-4 flex flex-wrap gap-2.5">{(["Sun", "Moon", "Mercury", "Mars", "Jupiter", "Saturn"] as const).map((b) => <li key={b} className={cn("inline-flex min-h-11 items-center gap-2.5 rounded-full border px-4 text-[16px]", line)}><SignGlyph sign={P[b].sign} variant="line" className="h-5 w-5 text-gold" /><span className="opacity-70">{tb(b)}</span>{name(P[b].sign)}</li>)}</ul>
            {unsure.length > 0 && <ul className="mt-4 space-y-1.5 text-[15.5px] leading-relaxed opacity-80">{unsure.map((b) => { const q = { body: tb(b), a: inn(P[b].sign), b: inn(P[b].turns!.to), at: P[b].turns!.at }; return <li key={b}>{P[b].turns!.at ? t("turnsAt", q) : t("turns", q)}</li>; })}</ul>}</div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-[clamp(1.7rem,4.6vw,2.5rem)] leading-tight">{t("moreT")}</h2>
        <ul className={cn("mt-5 border-b", line)}>{links.map(([href, ic, n]) => <li key={href} className={cn("border-t", line)}><Link href={href} className="group flex min-h-14 items-center gap-4 py-3 text-[17px] leading-snug transition-colors hover:text-gold"><Icon name={ic} className="h-5 w-5 shrink-0 text-gold" /><span className="min-w-0 flex-1">{n}</span><Icon name="arrow" className="h-4 w-4 shrink-0 opacity-50 transition-transform group-hover:translate-x-1" /></Link></li>)}</ul>
      </section>
    </div>
  );
}

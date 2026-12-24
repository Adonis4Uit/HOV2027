"use client";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { CityField, type CityOption } from "@/components/calculator/CityField";
import { instantOf, moonShape, type Place, placeOf } from "@/lib/born";
import { cn } from "@/lib/cn";
import { drawSky, SKY_STYLES, skyFacts, type SkyFacts, type SkyStyle } from "@/lib/star-map";
import { GOLD_BTN, H2, INPUT } from "./kit";
import { download, savePicture, serifOf } from "./save";

type Kind = "birth" | "meet" | "wedding" | "other";
const WARSAW: CityOption & Place = { id: 0, name: "Warszawa", country: "PL", region: "", timeZone: "Europe/Warsaw", latitude: 52.23, longitude: 21.01 };
const dms = (v: number, a: string, b: string) => { const x = Math.abs(v), d = Math.floor(x), m = Math.round((x - d) * 60); return `${m === 60 ? d + 1 : d}° ${String(m === 60 ? 0 : m).padStart(2, "0")}′ ${v >= 0 ? a : b}`; };

/** Idea 24: the sky of one night above a city, as a poster. */
export function StarMap({ app }: { app?: boolean }) {
  const t = useTranslations("StarMap"), tm = useTranslations("MoonIn.phases"), tb = useTranslations("Astrology.bodies"), tc = useTranslations("Calculator.form"), fmt = useFormatter(), id = useId(), birth = useBirth();
  const cv = useRef<HTMLCanvasElement>(null), face = useRef<HTMLSpanElement>(null), touched = useRef(false);
  const [kind, setKind] = useState<Kind>("birth"), [date, setDate] = useState(""), [time, setTime] = useState("22:00"), [city, setCity] = useState<CityOption | null>(WARSAW), [place, setPlace] = useState<Place | null>(WARSAW);
  const [text, setText] = useState<string | null>(null), [small, setSmall] = useState(""), [style, setStyle] = useState<SkyStyle>("night"), [show, setShow] = useState({ lines: true, labels: true, milky: true }), [facts, setFacts] = useState<SkyFacts | null>(null), [busy, setBusy] = useState<"" | "png" | "pdf">("");
  useEffect(() => { if (!touched.current) setDate((d) => d || new Date().toISOString().slice(0, 10)); }, []);
  useEffect(() => { if (!birth.ready || !birth.date || touched.current) return; setDate(birth.date); if (birth.time && birth.city) setTime(birth.time); if (birth.city) setCity(birth.city); }, [birth.ready, birth.date, birth.time, birth.city]);
  useEffect(() => { if (!city) return setPlace(null); if (city.id === 0) return setPlace(WARSAW); let off = false; void placeOf(city.id).then((p) => { if (!off) setPlace(p); }); return () => { off = true; }; }, [city]);
  const ok = /^(19|20)\d\d-\d\d-\d\d$/.test(date) && !!place && !!city, title = text ?? t(`words.${kind}`);
  const poster = () => { const when = instantOf(date, time || "22:00", place!.timeZone); return { when, at: place!, style, title, small, lines: [`${city!.name} · ${fmt.dateTime(when, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: place!.timeZone })}`, `${dms(place!.latitude, "N", "S")}   ${dms(place!.longitude, "E", "W")}`], show, names: Object.fromEntries((["Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const).map((b) => [b, tb(b)])), dirs: [t("dirs.n"), t("dirs.e"), t("dirs.s"), t("dirs.w")] as [string, string, string, string], font: serifOf(face.current), house: "HOUSE OF VENUS" }; };
  useEffect(() => {
    if (!ok || !cv.current) return;
    const c = cv.current, id2 = window.setTimeout(() => { const o = poster(); setFacts(skyFacts(o.when, o.at)); void drawSky(c, Math.min(1400, Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)) || 1000), o); }, 180);
    return () => window.clearTimeout(id2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok, date, time, place, title, small, style, show]);
  const save = async (k: "png" | "pdf") => {
    if (!ok) return; setBusy(k);
    try {
      const c = document.createElement("canvas"); await drawSky(c, 2339, poster());
      if (k === "png") await savePicture(c, "house-of-venus-stars");
      else { const { PDFDocument } = await import("pdf-lib"), d = await PDFDocument.create(), j = await d.embedJpg(await new Promise<ArrayBuffer>((y, n) => c.toBlob((b) => (b ? void b.arrayBuffer().then(y) : n(new Error("blob"))), "image/jpeg", 0.94))), p = d.addPage([841.89, 1190.55]); p.drawImage(j, { x: 0, y: 0, width: 841.89, height: 1190.55 }); d.setTitle(title); d.setCreator("House of Venus"); download(new Blob([(await d.save()) as BlobPart], { type: "application/pdf" }), "house-of-venus-stars.pdf"); }
    } finally { setBusy(""); }
  };
  const touch = <T,>(f: (v: T) => void) => (v: T) => { touched.current = true; f(v); }, lab = "block text-[15px] text-white/75", chip = (on: boolean) => cn("min-h-12 rounded-full border px-5 text-[16px] transition-colors", on ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]");
  const up = facts?.bodies.filter((b) => b.up && b.body !== "Moon").map((b) => tb(b.body as "Venus")) ?? [];
  return (
    <div className="space-y-16 md:space-y-24">
      <span ref={face} aria-hidden className="absolute font-display opacity-0">.</span>
      <div className="overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#1b2450_0%,#120f18_62%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-14">
        <h1 className="max-w-4xl font-display text-[clamp(2.7rem,8.5vw,5rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-5 max-w-2xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
        <div className="mt-9 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          <div className="min-w-0 lg:sticky lg:top-28 lg:order-2">
            <canvas ref={cv} role="img" aria-label={`${title}. ${up.length ? t("up", { list: fmt.list(up) }) : ""}`} className="block aspect-[1/1.4142] w-full rounded-[6px] shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)]" style={{ background: SKY_STYLES[style].bg }} />
          </div>
          <div className="min-w-0 space-y-7 lg:order-1">
            <fieldset><legend className={lab}>{t("what")}</legend><div className="mt-2.5 flex flex-wrap gap-2.5">{(["birth", "meet", "wedding", "other"] as const).map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => { setKind(k); setText(null); }} className={chip(k === kind)}>{t(`kinds.${k}`)}</button>)}</div></fieldset>
            <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-4"><div><label htmlFor={`${id}d`} className={lab}>{t("date")}</label><input id={`${id}d`} type="date" min="1900-01-01" max="2099-12-31" value={date} onChange={(e) => touch(setDate)(e.target.value)} className={INPUT} /></div><div><label htmlFor={`${id}t`} className={lab}>{t("time")}</label><input id={`${id}t`} type="time" value={time} onChange={(e) => touch(setTime)(e.target.value)} className={INPUT} /></div></div>
            <CityField label={<span className="text-[15px] tracking-normal text-white/75 normal-case">{t("city")}</span>} hint="" placeholder={tc("cityPlaceholder")} emptyText={tc("cityNone")} value={city} onChange={(c) => touch(setCity)(c)} />
            {!ok && <p role="status" className="text-[16px] text-[#F0A79A]">{t("need")}</p>}
            <div><label htmlFor={`${id}w`} className={lab}>{t("text")}</label><input id={`${id}w`} value={title} maxLength={70} onChange={(e) => setText(e.target.value)} className={INPUT} /></div>
            <div><label htmlFor={`${id}s`} className={lab}>{t("names")}</label><input id={`${id}s`} value={small} maxLength={60} onChange={(e) => setSmall(e.target.value)} className={INPUT} /></div>
            <fieldset><legend className={lab}>{t("style")}</legend><div className="mt-2.5 flex flex-wrap gap-2.5">{(Object.keys(SKY_STYLES) as SkyStyle[]).map((k) => <button key={k} type="button" aria-pressed={k === style} onClick={() => setStyle(k)} className={cn(chip(k === style), "flex items-center gap-2.5 pl-3")}><i aria-hidden className="h-7 w-7 rounded-full border-2" style={{ background: SKY_STYLES[k].bg, borderColor: SKY_STYLES[k].line }} />{t(`styles.${k}`)}</button>)}</div></fieldset>
            <div className="flex flex-wrap gap-2.5">{(["lines", "labels", "milky"] as const).map((k) => <button key={k} type="button" aria-pressed={show[k]} onClick={() => setShow((s) => ({ ...s, [k]: !s[k] }))} className={chip(show[k])}>{t(k)}</button>)}</div>
            <div className="flex flex-wrap gap-3 pt-1"><button type="button" disabled={!ok || !!busy} onClick={() => void save("png")} className={GOLD_BTN}>{busy === "png" ? t("busy") : t("png")}</button><button type="button" disabled={!ok || !!busy} onClick={() => void save("pdf")} className="inline-flex min-h-14 items-center rounded-full border border-[#C9A46A] px-7 text-[17px] text-[#E8CB8F] transition-colors hover:bg-white/5 disabled:opacity-60">{busy === "pdf" ? t("busy") : t("pdf")}</button></div>
          </div>
        </div>
      </div>
      {facts && ok && <section><h2 className={H2}>{t("seen")}</h2><div className="mt-6 max-w-2xl space-y-3 text-[17.5px] leading-relaxed"><p>{up.length ? t("up", { list: fmt.list(up) }) : t("none")}</p><p>{t(facts.bodies.find((b) => b.body === "Moon")?.up ? "moonUp" : "moonDown", { phase: tm(moonShape(facts.moonAngle)) })}</p>{facts.sunUp && <p className="text-gold">{t("day")}</p>}<p className="text-[16px] opacity-75">{t("side")}</p><p className="text-[14.5px] opacity-60">{t("data")}</p></div></section>}
      {app && <span className="block h-1" aria-hidden />}
    </div>
  );
}

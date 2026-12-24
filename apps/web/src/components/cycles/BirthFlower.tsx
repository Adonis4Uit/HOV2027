"use client";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { FLOWER_COLOURS, flowerInner, flowerSvg } from "@/lib/flower-art";
import { cn } from "@/lib/cn";
import { GOLD_BTN, H2, lineOf } from "./kit";
import { savePicture, serifOf, wrap } from "./save";

const Bloom = ({ m, className, label }: { m: number; className?: string; label?: string }) => { const html = useMemo(() => ({ __html: flowerInner(m) }), [m]); return <svg viewBox="0 0 400 520" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} dangerouslySetInnerHTML={html} />; };

/** Idea 22: the flower of the birth month, its meaning, scent and clothes, with a card to save. */
export function BirthFlower({ app }: { app?: boolean }) {
  const t = useTranslations("BirthFlower"), fmt = useFormatter(), locale = useLocale(), birth = useBirth(), face = useRef<HTMLSpanElement>(null), touched = useRef(false), [m, setM] = useState(6), [busy, setBusy] = useState(false), line = lineOf(app);
  useEffect(() => { setM((x) => (touched.current ? x : new Date().getMonth() + 1)); }, []);
  useEffect(() => { if (birth.ready && birth.date && !touched.current) setM(Number(birth.date.slice(5, 7)) || 6); }, [birth.ready, birth.date]);
  const month = (k: number, style: "long" | "short" = "long") => fmt.dateTime(new Date(Date.UTC(2026, k - 1, 15)), { month: style, timeZone: "UTC" }), x = (k: "name" | "second" | "meaning" | "scent" | "wear", n = m) => t(`m.m${n}.${k}` as "m.m1.name"), pick = (n: number) => { touched.current = true; setM(n); };
  const save = async () => {
    setBusy(true);
    try {
      await document.fonts.ready;
      const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, serif = serifOf(face.current), im = new Image();
      await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(flowerSvg(m))}`; });
      g.fillStyle = "#F6EFE0"; g.fillRect(0, 0, W, H); g.strokeStyle = "#A97F38"; g.lineWidth = 3; g.strokeRect(46, 46, W - 92, H - 92); g.lineWidth = 1.2; g.strokeRect(58, 58, W - 116, H - 116);
      g.drawImage(im, 140, 150, 800, 1040); g.textAlign = "center"; g.fillStyle = "#7F6D5D"; g.font = `400 38px ${serif}`; g.fillText(month(m).toLocaleUpperCase(locale), W / 2, 1300);
      g.fillStyle = "#2A1A20"; let z = 128; do { g.font = `400 ${z}px ${serif}`; z -= 4; } while (g.measureText(x("name")).width > 900); g.fillText(x("name"), W / 2, 1425);
      g.fillStyle = "#4b3a3a"; g.font = `400 42px ${serif}`; wrap(g, x("meaning"), W / 2, 1520, 860, 58); g.fillStyle = "#A97F38"; g.font = `400 26px ${serif}`; (g as unknown as { letterSpacing: string }).letterSpacing = "8px"; g.fillText("HOUSE OF VENUS", W / 2, 1812);
      await savePicture(c, `house-of-venus-${x("name").toLowerCase().replace(/\s+/g, "-")}`);
    } finally { setBusy(false); }
  };
  return (
    <div className="space-y-20 md:space-y-28">
      <span ref={face} aria-hidden className="absolute font-display opacity-0">.</span>
      <div className="overflow-hidden rounded-[26px] bg-[radial-gradient(110%_90%_at_80%_10%,#24382c_0%,#120f14_62%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-14">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          <div className="min-w-0 lg:order-2"><Bloom m={m} label={x("name")} className="mx-auto w-[min(74vw,380px)] lg:w-full lg:max-w-[480px]" /></div>
          <div className="min-w-0 lg:order-1">
            <h1 className="text-[17px] text-white/75">{t("title")}</h1>
            <p aria-live="polite" className="mt-3 font-display text-[clamp(2.8rem,9vw,5.4rem)] leading-[0.95] text-balance">{x("name")}</p>
            <p className="mt-4 max-w-lg text-[17.5px] leading-relaxed text-white/85">{x("meaning")}</p>
            <ul className="mt-6 flex gap-3" aria-label={t("coloursT")}>{FLOWER_COLOURS[m - 1]!.map((h) => <li key={h} className="h-11 w-11 rounded-full ring-1 ring-white/25" style={{ background: h }} />)}</ul>
            <button type="button" onClick={() => void save()} disabled={busy} className={cn(GOLD_BTN, "mt-8")}>{t("save")}</button>
          </div>
        </div>
        <p className="mt-10 text-[15.5px] text-white/70">{t("lead")}</p>
        <ul className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12" aria-label={t("pick")}>{Array.from({ length: 12 }, (_, i) => <li key={i}><button type="button" aria-pressed={m === i + 1} onClick={() => pick(i + 1)} className={cn("min-h-12 w-full rounded-full border px-1 text-[16px] first-letter:uppercase transition-colors", m === i + 1 ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/22 hover:border-[#C9A46A]")}>{month(i + 1, "short")}</button></li>)}</ul>
      </div>
      <dl className="grid gap-x-14 md:grid-cols-3">{([["scentT", x("scent")], ["wearT", x("wear")], ["secondT", x("second")]] as const).map(([k, v]) => <div key={k} className={cn("border-t py-6", line)}><dt className="font-display text-2xl leading-tight">{t(k)}</dt><dd className="mt-2 text-[17.5px] leading-relaxed opacity-85">{v}</dd></div>)}</dl>
      <section><h2 className={H2}>{t("all")}</h2>
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 12 }, (_, i) => <li key={i}><button type="button" onClick={() => { pick(i + 1); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }} className="group w-full text-left"><Bloom m={i + 1} className="w-full transition-transform duration-500 group-hover:-translate-y-1.5" /><span className="mt-3 block text-[15px] text-gold first-letter:uppercase">{month(i + 1)}</span><span className="block font-display text-[1.35rem] leading-tight">{x("name", i + 1)}</span></button></li>)}</ul>
        <p className="mt-10 max-w-2xl text-[15px] opacity-65">{t("note")}</p>
      </section>
    </div>
  );
}

/** One line with the flower, for the birthday page. */
export function FlowerLink() {
  const t = useTranslations("BirthFlower"), birth = useBirth(), [m, setM] = useState(6);
  useEffect(() => { setM(birth.ready && birth.date ? Number(birth.date.slice(5, 7)) || 6 : new Date().getMonth() + 1); }, [birth.ready, birth.date]);
  return (
    <Link href="/astrology/flower" className="group grid items-center gap-6 overflow-hidden rounded-[26px] border border-hairline p-6 transition-colors hover:border-gold sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)] sm:p-9">
      <span className="min-w-0"><span className="block text-[16px] opacity-75">{t("title")}</span><span className="mt-2 block font-display text-[clamp(2rem,6vw,3.4rem)] leading-[1]">{t(`m.m${m}.name` as "m.m1.name")}</span><span className="mt-3 block max-w-xl text-[17px] leading-relaxed opacity-85">{t(`m.m${m}.meaning` as "m.m1.name")}</span><span className="mt-5 inline-flex items-center gap-2.5 text-[17px] text-gold">{t("open")}<Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span></span>
      <Bloom m={m} className="mx-auto w-[min(56vw,220px)]" />
    </Link>
  );
}

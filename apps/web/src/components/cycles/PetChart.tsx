"use client";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { instantOf, okBirth, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { lineOf, GOLD_BTN, INPUT } from "./kit";
import { savePicture, serifOf } from "./save";

type Kind = "cat" | "dog" | "other";
type Pet = { name: string; kind: Kind; date: string; sun: Sign; venus: Sign; moon: Sign; n: number; you: "same" | "friends" | "far" | null };
const digits = (s: string): number => { let n = [...s.replace(/\D/g, "")].reduce((a, x) => a + Number(x), 0); while (n > 9) n = [...String(n)].reduce((a, x) => a + Number(x), 0); return n || 9; };

/** A paw print: four toes and a pad. For a cat the claws are hidden, for a dog they show. */
const Paw = ({ kind, className }: { kind: Kind; className?: string }) => <svg viewBox="0 0 120 120" className={className} fill="currentColor" aria-hidden="true"><ellipse cx="24" cy="54" rx="11.5" ry="16" transform="rotate(-24 24 54)" /><ellipse cx="46" cy="30" rx="12.5" ry="18" transform="rotate(-7 46 30)" /><ellipse cx="74" cy="30" rx="12.5" ry="18" transform="rotate(7 74 30)" /><ellipse cx="96" cy="54" rx="11.5" ry="16" transform="rotate(24 96 54)" /><path d="M60 56C78 56 95 78 92 94C89 108 74 104 60 104C46 104 31 108 28 94C25 78 42 56 60 56Z" />{kind === "dog" && <path d="M14 34l2-9 5 7zM40 9l5-8 5 8zM70 9l5-8 5 8zM101 32l3-8 3 9z" />}</svg>;

/** Idea 32: the chart of a cat, a dog or any other friend. Its date never becomes the birth date of the visitor. */
export function PetChart({ signsIn, colours, app }: { signsIn: Record<Sign, string>; /** Three colours for each Venus. */ colours: Record<Sign, { hex: string; name: string }[]>; app?: boolean }) {
  const t = useTranslations("PetChart"), tb = useTranslations("Born"), fmt = useFormatter(), locale = useLocale(), me = useBirth(), id = useId(), face = useRef<HTMLSpanElement>(null), top = useRef<HTMLDivElement>(null);
  const [name, setName] = useState(""), [kind, setKind] = useState<Kind>("cat"), [date, setDate] = useState(""), [bad, setBad] = useState<"" | "name" | "date">(""), [p, setP] = useState<Pet | null>(null), [busy, setBusy] = useState(false), line = lineOf(app);
  const go = async () => {
    if (!name.trim()) return setBad("name");
    if (!okBirth(date)) return setBad("date");
    setBad("");
    const { eclipticLongitude } = await import("@hov/astro"), at = instantOf(date), venus = signAt(eclipticLongitude("Venus", at));
    let you: Pet["you"] = null;
    if (okBirth(me.date)) { const a = ELEMENT_OF[venus], b = ELEMENT_OF[signAt(eclipticLongitude("Venus", instantOf(me.date, me.city ? me.time : "", me.city?.timeZone)))]; you = a === b ? "same" : [a, b].sort().join() === "air,fire" || [a, b].sort().join() === "earth,water" ? "friends" : "far"; }
    setP({ name: name.trim(), kind, date, sun: signAt(eclipticLongitude("Sun", at)), venus, moon: signAt(eclipticLongitude("Moon", at)), n: digits(date), you });
    top.current?.scrollIntoView({ behavior: "auto", block: "nearest" });
  };
  const birthday = (d: string) => { const now = new Date(), [, m, g] = d.split("-").map(Number) as [number, number, number]; let y = now.getFullYear(); if (Date.UTC(y, m - 1, g) < Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) y++; return fmt.dateTime(new Date(Date.UTC(y, m - 1, g, 12)), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }); };
  const save = async () => {
    if (!p) return; setBusy(true);
    try {
      await document.fonts.ready;
      const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, serif = serifOf(face.current), bg = g.createRadialGradient(W * 0.8, 0, 50, W * 0.5, H * 0.5, 1300); bg.addColorStop(0, "#4a2036"); bg.addColorStop(0.6, "#160d14"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.strokeStyle = "#C9A46A"; g.lineWidth = 3; g.strokeRect(44, 44, W - 88, H - 88); g.save(); g.translate(W / 2 - 130, 150); g.scale(260 / 120, 260 / 120); g.fillStyle = "#C9A46A";
      const toe = (x: number, y: number, rx: number, ry: number, a: number) => { g.beginPath(); g.ellipse(x, y, rx, ry, (a * Math.PI) / 180, 0, 7); g.fill(); }; toe(24, 54, 11.5, 16, -24); toe(46, 30, 12.5, 18, -7); toe(74, 30, 12.5, 18, 7); toe(96, 54, 11.5, 16, 24); g.fill(new Path2D("M60 56C78 56 95 78 92 94C89 108 74 104 60 104C46 104 31 108 28 94C25 78 42 56 60 56Z")); g.restore();
      const text = (s: string, y: number, size: number, col: string, max = 900) => { let z = size; do { g.font = `400 ${z}px ${serif}`; z -= 2; } while (z > 20 && g.measureText(s).width > max); g.fillStyle = col; g.textAlign = "center"; g.fillText(s, W / 2, y); };
      text(p.name, 610, 170, "#F6EBD2"); text(fmt.dateTime(instantOf(p.date), { dateStyle: "long", timeZone: "UTC" }), 690, 38, "#BFA98E");
      ([[t("line", { sun: signsIn[p.sun], venus: signsIn[p.venus] }), 800, 46]] as const).forEach(([s, y, z]) => text(s, y, z, "#E8CB8F", 880));
      const { wrap } = await import("./save"); g.fillStyle = "#F3E9DD"; g.font = `400 42px ${serif}`; let y = wrap(g, t(`sun.${p.sun}`), W / 2, 900, 820, 56); g.fillStyle = "#C9A46A"; g.font = `400 36px ${serif}`; y = wrap(g, t(`num.n${p.n}` as "num.n1"), W / 2, y + 24, 820, 48);
      colours[p.venus].slice(0, 3).forEach((k, i) => { g.fillStyle = k.hex; g.beginPath(); g.arc(W / 2 + (i - 1) * 74, 1205, 26, 0, 7); g.fill(); }); (g as unknown as { letterSpacing: string }).letterSpacing = "7px"; text("HOUSE OF VENUS", 1278, 24, "#C9A46A");
      await savePicture(c, `house-of-venus-${p.name.toLocaleLowerCase(locale).replace(/[^\p{L}\d]+/gu, "-") || "pet"}`);
    } finally { setBusy(false); }
  };
  return (
    <div ref={top} className="scroll-mt-28 space-y-16 md:space-y-24">
      <span ref={face} aria-hidden className="absolute font-display opacity-0">.</span>
      <div className="relative overflow-hidden rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#4a2a1c_0%,#160d14_60%)] p-6 text-[#F3E9DD] sm:p-10 lg:p-14">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,4fr)]">
          <div className="min-w-0">{!p ? <>
            <h1 className="max-w-3xl font-display text-[clamp(2.7rem,8.5vw,5rem)] leading-[0.95] text-balance">{t("title")}</h1><p className="mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/80">{t("lead")}</p>
            <form className="mt-8 max-w-2xl" onSubmit={(e) => { e.preventDefault(); void go(); }}>
              <fieldset><legend className="text-[15px] text-white/75">{t("kind")}</legend><div className="mt-2 grid grid-cols-3 gap-2.5">{(["cat", "dog", "other"] as const).map((k) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className={cn("min-h-14 rounded-xl border px-3 text-[17px] transition-colors", k === kind ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]")}>{t(`kinds.${k}`)}</button>)}</div></fieldset>
              <div className="mt-5 grid items-end gap-5 sm:grid-cols-2"><div><label htmlFor={`${id}n`} className="block text-[15px] text-white/75">{t("name")}</label><input id={`${id}n`} value={name} maxLength={24} aria-invalid={bad === "name"} onChange={(e) => { setName(e.target.value); setBad(""); }} className={INPUT} autoComplete="off" /></div><div><label htmlFor={`${id}d`} className="block text-[15px] text-white/75">{t("date")}</label><input id={`${id}d`} type="date" min="1980-01-01" max={new Date().toISOString().slice(0, 10)} value={date} aria-invalid={bad === "date"} onChange={(e) => { setDate(e.target.value); setBad(""); }} className={INPUT} /></div></div>
              {bad && <p role="alert" className="mt-4 text-[16px] text-[#F0A79A]">{bad === "name" ? t("badName") : tb("bad")}</p>}
              <button type="submit" className={cn(GOLD_BTN, "mt-7")}>{t("go")}</button>
            </form></> : <>
            <h1 className="text-[17px] text-white/75">{t("title")}</h1><p className="mt-3 font-display text-[clamp(3rem,11vw,6.4rem)] leading-[0.92] break-words">{p.name}</p><p className="mt-4 text-[18px] text-[#E8CB8F]">{t("line", { sun: signsIn[p.sun], venus: signsIn[p.venus] })}</p><p className="mt-5 max-w-xl font-display text-[clamp(1.35rem,3.4vw,1.75rem)] leading-snug">{t(`sun.${p.sun}`)}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3"><button type="button" onClick={() => void save()} disabled={busy} className={GOLD_BTN}>{t("save")}</button><button type="button" onClick={() => { setP(null); setName(""); setDate(""); }} className="min-h-12 text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t("again")}</button></div></>}
          </div>
          <div className="relative mx-auto grid w-[min(56vw,300px)] place-items-center lg:w-full lg:max-w-[340px]"><Paw kind={p?.kind ?? kind} className="w-full text-[#C9A46A]" />{p && <SignGlyph sign={p.sun} variant="line" className="absolute top-[58%] h-[21%] w-[21%] text-[#160d14]" />}</div>
        </div>
      </div>
      {p && <dl className="grid gap-x-14 md:grid-cols-2">{([[t("venusT"), t(`venus.${p.venus}`)], [t("moonT"), t(`moon.${ELEMENT_OF[p.moon]}`)], [t("numT", { n: p.n }), t(`num.n${p.n}` as "num.n1")], [t("youT", { name: p.name }), p.you ? t(`you.${p.you}`) : t("youNo")]] as const).map(([k, x]) => <div key={k} className={cn("border-t py-7", line)}><dt className="font-display text-2xl leading-tight">{k}</dt><dd className="mt-2 text-[18px] leading-relaxed">{x}</dd></div>)}
        <div className={cn("border-t py-7", line)}><dt className="font-display text-2xl leading-tight">{t("collar")}</dt><dd className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-[16px]">{colours[p.venus].slice(0, 3).map((k) => <span key={k.hex} className="flex items-center gap-3"><i aria-hidden className="h-10 w-10 rounded-full ring-1 ring-current/15" style={{ background: k.hex }} />{k.name}</span>)}</dd></div>
        <div className={cn("border-t py-7", line)}><dt className="text-[18px] leading-relaxed text-gold">{t("next", { date: birthday(p.date) })}</dt></div></dl>}
    </div>
  );
}

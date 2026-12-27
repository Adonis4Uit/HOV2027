"use client";
// F48 (switch «myBook»): cards, Matrix, numbers and sky of a person in one PDF, for oneself or as a present. The readings come from /api/sheet (only numbers
// travel), the book is bound in the browser. Paid by default (setting «book», BookGate); when it is free, «myBookAccount» can ask to sign in first.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { BookGate, BookShelf, useBooks } from "@/components/book/BookGate";
import { BornForm, useBorn } from "@/components/cycles/kit";
import { arcTexts } from "@/components/matrix/Side";
import { GOLD_BTN, H2, INPUT, lineOf, Opening, useCardName } from "@/components/mine/kit";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { appSignIn } from "@/components/hovapp/Gate";
import { BOOK_DEFAULT, type BookOrder, openBook, sealOf } from "@/lib/book";
import { type Born, okBirth } from "@/lib/born";
import { cn } from "@/lib/cn";
import { lifeAndSoul } from "@/lib/life-soul";
import { lightUrl } from "@/lib/light-img";
import { matrixFacts } from "@/lib/matrix-facts";
import { numberFacts } from "@/lib/number-facts";
import { yearArcanum } from "@/lib/numerology";
import { downloadPdf } from "@/lib/pdf/download";
import { jpegBytes } from "@/lib/report-visuals";
import type { Payment } from "@/lib/settings";
import type { Sheet } from "@/lib/sheet";
import { askSheet } from "@/lib/sheet-ask";
import { track } from "@/lib/track";

const PARTS = ["cards", "matrix", "number", "sky"] as const, SIDES = ["classic", "couture"] as const;
type Part = (typeof PARTS)[number]; type Side = (typeof SIDES)[number];
const plain = (s: string) => s.replace(/\s*\n+\s*/g, " ").replace(/[*_`[\]]/g, "").replace(/^[#@>\-\s]+/, "").trim(), srcOf = (g: unknown) => (typeof g === "string" ? g : ((g as { src?: string } | null)?.src ?? ""));

/** The details of somebody else: never remembered as if they were hers. */
function useOther() {
  const [f, setF] = useState<Born>({ date: "", time: "", city: null }), [born, setBorn] = useState<Born | null>(null), [bad, setBad] = useState<"" | "bad" | "badCity">(""), [edit, setEdit] = useState(false);
  const go = () => { if (!okBirth(f.date)) return setBad("bad"); if (f.time && !f.city) return setBad("badCity"); setBad(""); setBorn({ ...f }); setEdit(false); };
  return { f, set: (p: Partial<Born>) => { setBad(""); setF((x) => ({ ...x, ...p })); }, born, bad, go, edit, setEdit, ready: true };
}

export function MyBook({ app, payment = { iban: "", holder: "", blik_phone: "", note: "" }, changes = BOOK_DEFAULT.changes }: { app?: boolean; payment?: Payment; /** How many times the details of a bought book can be corrected. */ changes?: number }) {
  const t = useTranslations("MyBook"), ts = useTranslations("SheetRoom"), tp = useTranslations("Side.part"), ty = useTranslations("TwelveMonths"), fmt = useFormatter(), locale = useLocale(), id = useId(), { user, profile, loading } = useAuth(), members = useFeature("myBookAccount"), { arcanum, lang } = useCardName(), line = lineOf(app);
  const mine = useBorn(), other = useOther(), [who, setWho] = useState<"me" | "gift">("me"), [names, setNames] = useState({ me: "", gift: "" }), [off, setOff] = useState<Set<string>>(new Set(["couture"])), [words, setWords] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState<"" | "bad" | "done">(""), books = useBooks(user?.id), [seal, setSeal] = useState(""), paid = !!books.price && !books.price.free;
  const b = who === "me" ? mine : other, born = b.born, name = names[who].trim(), here = app ? "/hovapp/my-book" : "/my-book", shut = members && !loading && !user;
  useEffect(() => { const n = ((profile?.full_name as string | null) ?? "").trim(); if (n) setNames((x) => (x.me ? x : { ...x, me: n })); }, [profile]);
  useEffect(() => setMsg(""), [born, who, off, words, names]);
  useEffect(() => { if (born) void sealOf(born).then(setSeal, () => setSeal("00")); }, [born]);
  const parts = PARTS.filter((p) => !off.has(p)), sides = SIDES.filter((p) => !off.has(p)), flip = (k: string) => setOff((s) => { const n = new Set(s); if (!n.delete(k)) n.add(k); return n; });
  const two = born ? lifeAndSoul(born.date) : null, front = srcOf(arcanum(two?.life ?? 17).image);

  /** The tarot name; the one of our figure only in a book about clothes alone. */
  const called = (n: number) => arcanum(n)[sides.includes("classic") ? "name" : "title"][lang];
  const make = async (order?: BookOrder) => {
    if (!born || !two || busy || !parts.length || !sides.length) return;
    setBusy(true); setMsg("");
    if (order && !(await openBook(order.id, seal))?.ok) { setBusy(false); setMsg("bad"); void books.load(); return; }
    track(who === "me" ? "book.mine" : "book.gift");
    try {
      const want = new Map<string, string>(), pic = (src: string) => { if (!src) return ""; want.set(src, lightUrl(src, 384)); return `@img ${src}\n`; }, body: string[] = [], y = new Date().getFullYear();
      if (words.trim()) body.push(`*${plain(words)}*`, "---");
      if (parts.includes("cards")) {
        const x = await arcTexts(lang), cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1) + (/[.!?…]$/.test(v) ? "" : "."), lab = (k: string) => (k === "is" || k === "year" ? "" : k === "fav" || k === "wait" ? ty(k).replace(/:\s*$/, "") : tp(k as "plus")), one = (n: number, label: string, keys: string[]) => { const a = arcanum(n), q = x[n] ?? {}; return `${pic(srcOf(a.image))}@k ${label}\n@t ${called(n)}\n@m ${a.keywords[lang].join(" · ")}\n${keys.filter((k) => q[k]).map((k) => (lab(k) ? `**${lab(k)}.** ${cap(plain(q[k]!))}` : plain(q[k]!))).join("\n")}${sides.includes("couture") ? `\n**${tp("style")}.** ${plain(a.style[lang])}` : ""}`; };
        body.push(`## ${t("part.cards")}`, t("cardsLead"), one(two.life, t(two.life === two.soul ? "lifeSoul" : "life"), ["is", "plus", "minus", "lesson"]), ...(two.life === two.soul ? [] : [one(two.soul, t("soul"), ["is", "gift", "purpose"])]), one(yearArcanum(born.date, y), t("year", { year: y }), ["year", "fav", "wait"]), one(yearArcanum(born.date, y + 1), t("year", { year: y + 1 }), ["year", "fav", "wait"]));
      }
      const asked = parts.filter((p): p is Exclude<Part, "cards"> => p !== "cards"), sky = asked.includes("sky") ? (await (await import("@/lib/sky-facts")).skyChart(born)).facts : null;
      const sheets = await Promise.all(asked.flatMap((p) => sides.map(async (side) => ({ p, side, s: await askSheet(p, side, locale, p === "matrix" ? matrixFacts(born.date) : p === "number" ? numberFacts(born.date, name) : sky) }))));
      for (const { p, side, s } of sheets) body.push(...chapter(s, sides.length > 1 ? ts(`${p}.${side}.name` as "number.classic.name") : t(`part.${p}`), ts("most"), pic));
      const images = Object.fromEntries((await Promise.all([...want].map(async ([k, u]) => [k, await jpegBytes(u, 420)] as const))).filter((x): x is readonly [string, Uint8Array] => !!x[1]));
      const cards = (await Promise.all([...new Set([two.life, two.soul, yearArcanum(born.date, y)])].map(async (n) => { const g = srcOf(arcanum(n).image), by = g ? await jpegBytes(lightUrl(g, 640), 640) : null; return by ? { img: by, label: called(n) } : null; }))).filter((x) => !!x);
      const facts: [string, string][] = [[t("born"), `${fmt.dateTime(new Date(`${born.date}T12:00:00`), { day: "numeric", month: "long", year: "numeric" })}${born.time ? `, ${born.time}` : ""}`], ...(born.city ? [[t("place"), born.city.name] as [string, string]] : [])];
      await downloadPdf({ title: t("bookTitle"), titleName: name || undefined, kicker: parts.map((p) => t(`part.${p}`)).join(" · "), subtitle: "", body: body.join("\n\n"), lang: locale, footer: "House of Venus · houseofvenus.pl", file: "house-of-venus-book", toc: t("toc"), hero: { facts, cards }, images, layout: { flow: "smart" } });
      setMsg("done"); if (order) void books.load();
    } catch { setMsg("bad"); } finally { setBusy(false); }
  };
  const tick = (k: string, label: string) => { const yes = !off.has(k); return <label key={k} className={cn("flex min-h-13 cursor-pointer items-center gap-3 rounded-2xl border px-5 py-2 text-[16.5px] leading-snug transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold", yes ? "border-gold bg-gold/12" : cn(line, "opacity-75"))}><input type="checkbox" checked={yes} onChange={() => flip(k)} className="h-5 w-5 shrink-0 accent-[#C9A46A]" />{label}</label>; };
  return (
    <div className="space-y-14 md:space-y-20">
      <Opening pic="book" title={t("title")} lead={t("lead")} glow="#4A1428">
        <div role="group" aria-label={t("who")} className="mt-8 flex flex-wrap gap-2.5">{(["me", "gift"] as const).map((x) => <button key={x} type="button" aria-pressed={who === x} onClick={() => setWho(x)} className={cn("min-h-12 rounded-full border px-6 text-[16px] transition-colors", who === x ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]")}>{t(x === "me" ? "forMe" : "forGift")}</button>)}</div>
        <BornForm b={b} button={t(born ? "update" : "next")} extra={<div><label htmlFor={`${id}n`} className="block text-[15px] text-white/75">{t(who === "me" ? "name" : "nameGift")}</label><input id={`${id}n`} maxLength={70} autoComplete={who === "me" ? "name" : "off"} value={names[who]} onChange={(e) => setNames({ ...names, [who]: e.target.value })} className={INPUT} /></div>} />
      </Opening>
      {born && <section key={who} className="hov-two-in grid items-start gap-10 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] md:gap-16">
        <div aria-hidden className="mx-auto w-[min(62vw,250px)] pt-2 [perspective:1200px]"><div className="relative aspect-[3/4] rounded-l-[4px] rounded-r-[12px] bg-[#4A1428] text-center text-[#F3E3C6] shadow-[0_40px_60px_-30px_rgba(0,0,0,.7)] [transform:rotateY(-14deg)_rotateX(3deg)]">
          <span className="absolute inset-y-0 left-0 w-3 rounded-l-[4px] bg-black/25" /><span className="absolute inset-3 left-6 rounded-[6px] border border-[#C9A46A]/60" />
          <span className="absolute inset-x-6 top-7 left-9 line-clamp-2 font-display text-[22px] leading-tight [overflow-wrap:anywhere]">{name.split(/\s+/)[0] || "House of Venus"}</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {front && <img src={lightUrl(front, 384)} alt="" className="absolute top-[26%] left-1/2 aspect-[2/3] w-[50%] -translate-x-[42%] rounded-[6px] object-cover ring-1 ring-[#C9A46A]" />}
        </div></div>
        <div className="min-w-0">
          <h2 className={H2}>{t("insideT")}</h2>
          <fieldset className="mt-7"><legend className="text-[17px]">{t("chapters")}</legend><div className="mt-3 grid gap-2.5 sm:grid-cols-2">{PARTS.map((p) => tick(p, t(`part.${p}`)))}</div></fieldset>
          <fieldset className="mt-7"><legend className="text-[17px]">{t("sides")}</legend><div className="mt-3 grid gap-2.5 sm:grid-cols-2">{SIDES.map((p) => tick(p, t(`side.${p}`)))}</div></fieldset>
          <label htmlFor={`${id}w`} className="mt-7 block text-[17px]">{t("words")}</label>
          <textarea id={`${id}w`} rows={3} maxLength={400} value={words} onChange={(e) => setWords(e.target.value)} placeholder={t(who === "me" ? "wordsMe" : "wordsGift")} className={cn("mt-3 block w-full rounded-2xl border bg-transparent px-5 py-4 text-[17px] leading-relaxed outline-none focus:border-gold", line)} />
          {paid || !books.ready || books.bad ? <BookGate books={books} kind={who} seal={seal} max={changes} payment={payment} app={app} uid={user?.id} here={here} line={line} busy={busy} can={!!parts.length && !!sides.length} onMake={(o) => void make(o)} />
            : shut ? <p className="mt-7 text-[17px] leading-relaxed">{t("members")} <Link href={app ? appSignIn(here, "login") : `/login?next=${encodeURIComponent(here)}`} className="underline underline-offset-[6px] hover:text-gold">{t("signIn")}</Link></p>
            : <button type="button" disabled={busy || !parts.length || !sides.length} onClick={() => void make()} className={cn(GOLD_BTN, "mt-7")}>{t(busy ? "busy" : "make")}</button>}
          <p role={msg === "bad" ? "alert" : "status"} className={cn("text-[16.5px] leading-relaxed", msg && "mt-4")}>{msg && t(msg)}</p>
          <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed opacity-70">{t("private")}{paid && ` ${t("buy.seal")}`}</p>
        </div>
      </section>}
      {books.ready && <BookShelf books={books} line={line} />}
    </div>
  );
}

/** A reading as a chapter: opening, main points with their card, the lists, the closing line. */
function chapter(s: Sheet, title: string, most: string, pic: (src: string) => string): string[] {
  return [`## ${title}`, s.open, s.master ?? "",
    ...s.main.map((m) => `${m.img ? pic(m.img) : ""}@k ${m.label}${m.body ? "" : ` · ${m.n}`}\n@t ${m.title}${m.body ? `, ${m.n}°` : ""}\n${plain(m.text)}${m.parts.map((p) => `\n**${p.label}.** ${plain(p.text)}`).join("")}`),
    ...s.sections.flatMap((x) => [`### ${x.title}`, ...x.rows.map((r) => `**${r.label}${r.n && x.kind !== "rows" ? ` · ${r.n}` : ""}.** ${plain(r.text)}${r.note && x.kind === "line" ? ` ${plain(r.note)}` : ""}`)]),
    `### ${most}`, s.most, ...(s.steps.length ? [s.steps.map((x) => `- ${plain(x)}`).join("\n")] : [])].filter(Boolean);
}

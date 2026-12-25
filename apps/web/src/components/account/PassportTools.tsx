"use client";
/* eslint-disable @next/next/no-img-element */
import { lightImg } from "@/lib/light-img";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { harmony } from "@/components/venus/VenusCompat";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { isSign, nextBirthday, passportQs, signAspect, type PassportCard } from "@/lib/passports";
import { usePieceNames } from "@/lib/piece-names";
import { PALETTES } from "@/lib/style";
import { supabaseBrowser } from "@/lib/supabase/client";
import { AffinityRank, BirthdayVideoButton } from "./PassportExtras";
import { useBag } from "@/components/bag/BagProvider";
import { Price } from "@/components/shop/Price";
import { TiltCard } from "@/components/ui/TiltCard";

type Piece = { slug: string; title: string; images: string[] | null; price: number; price_eur: number | null; venus: string[] | null };
const GLYPH: Record<string, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
const TONES = [
  { k: "plum", bg: "#0C0B0D", glow: "rgba(122,46,82,0.6)", line: "#C9A46A" },
  { k: "night", bg: "#05070E", glow: "rgba(36,72,216,0.55)", line: "#A9C2FF" },
  { k: "ivory", bg: "#F4EFE6", glow: "rgba(201,164,106,0.45)", line: "#8A6A33" },
] as const;

/** Compare two passports, send one as a gift postcard, and see whose birthday is near (with the sky for them today). */
export function PassportTools({ cards, signs, signsIn, emblems, moonSign, locale }: { cards: PassportCard[]; signs: Record<string, string>; signsIn: Record<string, string>; emblems: Record<string, string>; moonSign: Sign; locale: string }) {
  const t = useTranslations("PassportTools");
  const tc = useTranslations("VenusCompat"), { eurRate } = useBag();
  const ty = useTranslations("YourDay");
  const ts = useTranslations("Style");
  const withVenus = cards.filter((c) => isSign(c.venus));
  const [a, setA] = useState(withVenus[0]?.id ?? "");
  const [b, setB] = useState(withVenus[1]?.id ?? withVenus[0]?.id ?? "");
  const [pieces, setPieces] = useState<Piece[] | null>(null);
  const names = usePieceNames(!!pieces?.length);
  const [gift, setGift] = useState<PassportCard | null>(null);
  const A = withVenus.find((c) => c.id === a);
  const B = withVenus.find((c) => c.id === b);
  const va = A?.venus as Sign | undefined, vb = B?.venus as Sign | undefined;
  const h = va && vb ? harmony(va, vb) : null;

  useEffect(() => {
    if (!va || !vb) return;
    let off = false;
    setPieces(null);
    supabaseBrowser()
      .from("products")
      .select("slug, title, images, price, price_eur, venus")
      .eq("status", "available")
      .overlaps("venus", [va, vb])
      .limit(24)
      .then(({ data }) => {
        const list = ((data ?? []) as Piece[]).sort((x, y) => Number((y.venus ?? []).includes(va) && (y.venus ?? []).includes(vb)) - Number((x.venus ?? []).includes(va) && (x.venus ?? []).includes(vb)));
        if (!off) setPieces(list.slice(0, 6));
      });
    return () => { off = true; };
  }, [va, vb]);

  const birthdays = useMemo(
    () => cards.filter((c) => c.date).map((c) => ({ c, ...nextBirthday(c.date) })).sort((x, y) => x.days - y.days).slice(0, 6),
    [cards],
  );
  if (cards.length === 0) return null;

  return (
    <div className="space-y-14">
      {/* Compare two passports */}
      {withVenus.length > 1 && (
        <section className="overflow-hidden rounded-2xl border border-hairline bg-[linear-gradient(150deg,#141018,#0C0B0D_65%)] p-5 text-[#EDE6DA] sm:p-8">
          <p className="text-[11px] tracking-[0.26em] text-[#C9A46A] uppercase">{t("compareKicker")}</p>
          <h3 className="mt-2 font-display text-[clamp(1.8rem,3.6vw,2.6rem)] leading-[1.05]">{t("compareTitle")}</h3>
          <div className="mt-6 grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
            {([[a, setA], [b, setB]] as const).map(([v, set], i) => (
              <label key={i} className="block">
                <span className="text-[11px] tracking-[0.19em] text-[#EDE6DA]/50 uppercase">{i ? t("second") : t("first")}</span>
                <select value={v} onChange={(e) => set(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#EDE6DA]/20 bg-[#0C0B0D] px-3 text-sm text-[#EDE6DA] outline-none focus:border-[#C9A46A]">
                  {withVenus.map((c) => <option key={c.id} value={c.id}>{c.name} · {signs[c.venus!] ?? c.venus}</option>)}
                </select>
              </label>
            ))}
          </div>
          {h && va && vb && (
            <div className="mt-8 grid gap-8 lg:grid-cols-[auto_1fr]">
              <div className="flex items-center justify-center gap-4">
                <SignBadge sign={va} src={emblems[va]} />
                <div className="relative h-28 w-28 shrink-0">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                    <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(237,230,218,.12)" strokeWidth="6" />
                    <circle cx="60" cy="60" r="52" fill="none" stroke="#C9A46A" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(h.score / 100) * 326.7} 326.7`} className="transition-[stroke-dasharray] duration-1000" />
                  </svg>
                  <span className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-3xl leading-none">{h.score}%</span>
                    <span className="mt-1 text-[10px] tracking-[0.11em] text-[#EDE6DA]/55 uppercase">{t("harmony")}</span>
                  </span>
                </div>
                <SignBadge sign={vb} src={emblems[vb]} />
              </div>
              <div className="min-w-0">
                <p className="font-display text-2xl text-[#C9A46A] italic">{tc(`kind.${h.kind}.label` as "kind.twin.label")}</p>
                <p className="mt-2 text-sm leading-relaxed text-[#EDE6DA]/75">{tc(`kind.${h.kind}.text` as "kind.twin.text")}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#EDE6DA]/75">{tc(`pair.${ELEMENT_OF[va]}.${ELEMENT_OF[vb]}` as "pair.fire.fire")}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {[...PALETTES[va].slice(0, 2), ...PALETTES[vb].slice(0, 2)].map((c, i) => <span key={i} className="h-7 w-7 rounded-full ring-1 ring-white/20" style={{ background: c }} />)}
                  <span className="text-xs text-[#EDE6DA]/55">{t("sharedColours")}</span>
                </div>
              </div>
            </div>
          )}
          {h && (
            <div className="mt-8 border-t border-[#EDE6DA]/10 pt-6">
              <p className="text-[11px] tracking-[0.22em] text-[#C9A46A] uppercase">{t("forBoth")}</p>
              {pieces === null ? (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-white/5" />)}</div>
              ) : pieces.length === 0 ? (
                <p className="mt-3 text-sm text-[#EDE6DA]/60">{t("noPieces")}</p>
              ) : (
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {pieces.map((p) => {
                    const both = (p.venus ?? []).includes(va!) && (p.venus ?? []).includes(vb!);
                    return (
                      <li key={p.slug}>
                        <Link href={`/shop/${p.slug}`} className="group block">
                          <span className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-white/5">
                            {p.images?.[0] && <img {...lightImg(p.images[0], 256)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />}
                            {both && <span className="absolute top-2 left-2 rounded-full bg-[#C9A46A] px-2 py-0.5 text-[10px] tracking-[0.09em] text-[#0C0B0D] uppercase">{t("both")}</span>}
                          </span>
                          <span className="mt-2 block truncate text-[13px]">{names?.[p.slug]?.[0] ?? p.title}</span>
                          <span className="block font-mono text-[11px] text-[#EDE6DA]/55"><Price pln={p.price} eur={p.price_eur ?? Math.round(p.price / eurRate)} /></span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      <AffinityRank cards={cards} signsIn={signsIn} />

      {/* Birthdays and the sky for them today */}
      {birthdays.length > 0 && (
        <section>
          <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("bdayKicker")}</p>
          <h3 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] leading-[1.05]">{t("bdayTitle")}</h3>
          <p className="mt-2 max-w-xl text-sm text-muted">{t("bdayLead", { sign: signsIn[moonSign] ?? moonSign })}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {birthdays.map(({ c, days, turns }) => {
              const v = c.venus as Sign | null;
              const asp = v && isSign(v) ? signAspect(moonSign, v) : "quiet";
              return (
                <li key={c.id} className={cn("rounded-2xl border p-4", days === 0 ? "border-gold bg-gold/10" : days <= 14 ? "border-gold/50" : "border-hairline")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-display text-xl">{c.name}</p>
                      <p className="mt-0.5 text-[11px] tracking-[0.16em] text-muted uppercase">{days === 0 ? t("today", { n: turns }) : days === 1 ? t("tomorrow", { n: turns }) : t("inDays", { d: days, n: turns })}</p>
                    </div>
                    {v && <Icon name={ZODIAC_ICONS[v]} className="h-6 w-6 shrink-0 text-gold" />}
                  </div>
                  <p className="mt-3 text-[13px] font-medium">{ty(`aspect.${asp}.title` as "aspect.same.title")}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{ty(`aspect.${asp}.text` as "aspect.same.text")}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setGift(c)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairline px-3.5 text-[11px] tracking-[0.14em] uppercase transition hover:border-gold hover:text-gold">
                      <Icon name="gift" className="h-3.5 w-3.5" /> {t("sendGift")}
                    </button>
                    <Link href="/gifts" className="inline-flex min-h-9 items-center rounded-full border border-hairline px-3.5 text-[11px] tracking-[0.14em] uppercase transition hover:border-gold hover:text-gold">{t("giftIdeas")}</Link>
                    <BirthdayVideoButton card={c} signsIn={signsIn} archetype={v && isSign(v) ? ts(`${v}.archetype` as "aries.archetype") : ""} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* A passport as a gift */}
      <section className="rounded-2xl border border-hairline p-5 sm:p-8">
        <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("giftKicker")}</p>
        <h3 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] leading-[1.05]">{t("giftTitle")}</h3>
        <p className="mt-2 max-w-xl text-sm text-muted">{t("giftLead")}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {withVenus.map((c) => (
            <button key={c.id} type="button" onClick={() => setGift(c)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-hairline px-4 text-[12px] transition hover:border-gold hover:text-gold">
              <Icon name={ZODIAC_ICONS[c.venus as Sign]} className="h-4 w-4" /> {c.name}
            </button>
          ))}
        </div>
      </section>

      {gift && <GiftPostcard card={gift} signsIn={signsIn} emblem={gift.venus ? emblems[gift.venus] : undefined} archetype={gift.venus && isSign(gift.venus) ? ts(`${gift.venus}.archetype` as "aries.archetype") : ""} locale={locale} onClose={() => setGift(null)} />}
    </div>
  );
}

function SignBadge({ sign, src }: { sign: Sign; src?: string }) {
  return (
    <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#C9A46A]/50 bg-[#0C0B0D] sm:h-20 sm:w-20">
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <Icon name={ZODIAC_ICONS[sign]} className="h-8 w-8 text-[#C9A46A]" />}
    </span>
  );
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) {
      out.push(line);
      line = w;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** The passport as a postcard: a message, a tint, then saved or shared (with a link that opens the passport). */
function GiftPostcard({ card, signsIn, emblem, archetype, locale, onClose }: { card: PassportCard; signsIn: Record<string, string>; emblem?: string; archetype: string; locale: string; onClose: () => void }) {
  const t = useTranslations("PassportTools");
  const [msg, setMsg] = useState(t("giftDefault", { name: card.name }));
  const [tone, setTone] = useState(0);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const link = typeof window !== "undefined" ? `${window.location.origin}/${locale}/calculator?${passportQs({ ...card, me: false, id: undefined })}` : "";

  useEffect(() => {
    let alive = true;
    (async () => {
      const T = TONES[tone]!;
      const light = T.k === "ivory";
      const INK = light ? "#141113" : "#EDE6DA";
      await document.fonts?.ready;
      const probe = document.querySelector(".font-display");
      const display = probe ? getComputedStyle(probe).fontFamily : "Georgia, serif";
      const sans = getComputedStyle(document.body).fontFamily;
      const W = 1080, H = 1350;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const x = c.getContext("2d")!;
      x.fillStyle = T.bg;
      x.fillRect(0, 0, W, H);
      const g = x.createRadialGradient(W * 0.5, H * 0.32, 40, W * 0.5, H * 0.32, 820);
      g.addColorStop(0, T.glow);
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      x.strokeStyle = T.line;
      x.lineWidth = 2;
      x.strokeRect(48, 48, W - 96, H - 96);
      x.globalAlpha = 0.35;
      x.strokeRect(64, 64, W - 128, H - 128);
      x.globalAlpha = 1;
      // Stamp corner.
      x.strokeStyle = T.line;
      x.setLineDash([6, 6]);
      x.strokeRect(W - 250, 110, 140, 170);
      x.setLineDash([]);
      x.fillStyle = T.line;
      x.font = `400 96px ${display}`;
      x.textAlign = "center";
      x.fillText(`${GLYPH[card.venus ?? ""] ?? "♀"}︎`, W - 180, 230);
      // Emblem in a circle.
      if (emblem) {
        try {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.src = emblem;
          await img.decode();
          x.save();
          x.beginPath();
          x.arc(W / 2, 470, 190, 0, Math.PI * 2);
          x.clip();
          x.drawImage(img, W / 2 - 190, 280, 380, 380);
          x.restore();
          x.strokeStyle = T.line;
          x.beginPath();
          x.arc(W / 2, 470, 196, 0, Math.PI * 2);
          x.stroke();
        } catch { /* no picture */ }
      }
      x.textAlign = "center";
      x.fillStyle = T.line;
      x.font = `500 22px ${sans}`;
      x.letterSpacing = "8px";
      x.fillText(t("cardKicker").toUpperCase(), W / 2, 150);
      x.letterSpacing = "0px";
      x.fillStyle = INK;
      x.font = `400 84px ${display}`;
      x.fillText(card.name, W / 2, 770, W - 200);
      x.font = `italic 400 52px ${display}`;
      x.fillStyle = T.line;
      x.fillText(t("cardVenus", { sign: signsIn[card.venus ?? ""] ?? "" }), W / 2, 850, W - 200);
      if (archetype) {
        x.fillStyle = INK;
        x.globalAlpha = 0.7;
        x.font = `400 30px ${sans}`;
        x.fillText(archetype, W / 2, 905, W - 220);
        x.globalAlpha = 1;
      }
      x.fillStyle = INK;
      x.font = `italic 400 40px ${display}`;
      wrap(x, `“${msg}”`, W - 260).slice(0, 5).forEach((l, i) => x.fillText(l, W / 2, 1010 + i * 52));
      x.font = `500 20px ${sans}`;
      x.letterSpacing = "6px";
      x.fillStyle = T.line;
      x.fillText("HOUSE OF VENUS", W / 2, H - 110);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (alive && blob) setUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(blob);
      });
    })();
    return () => { alive = false; };
  }, [tone, msg, card, emblem, archetype, signsIn, t]);

  const share = async () => {
    if (!url) return;
    setBusy(true);
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `venus-passport-${card.name}.png`, { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
      if (nav.share && nav.canShare?.({ files: [file] })) await nav.share({ files: [file], text: `${msg}\n${link}` });
      else {
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
      }
    } catch { /* cancelled */ }
    setBusy(false);
  };

  return (
    <div role="dialog" aria-modal className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="max-h-[94svh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-hairline bg-bg p-5 text-ink shadow-2xl sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("giftKicker")}</p>
            <h3 className="mt-1 font-display text-2xl">{t("giftFor", { name: card.name })}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="×" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline"><Icon name="close" className="h-4 w-4" /></button>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <TiltCard className="self-start"><div className="overflow-hidden rounded-xl border border-hairline bg-black/20">{url ? <img src={url} alt="" className="w-full" /> : <div className="aspect-[4/5] animate-pulse bg-white/5" />}</div></TiltCard>
          <div className="flex flex-col gap-4">
            <label className="block">
              <span className="text-[11px] tracking-[0.18em] text-muted uppercase">{t("message")}</span>
              <textarea value={msg} maxLength={180} onChange={(e) => setMsg(e.target.value)} rows={4} className="mt-2 w-full rounded-xl border border-hairline bg-transparent p-3 text-sm outline-none focus:border-gold" />
            </label>
            <div>
              <span className="text-[11px] tracking-[0.18em] text-muted uppercase">{t("tone")}</span>
              <div className="mt-2 flex gap-2">
                {TONES.map((x, i) => (
                  <button key={x.k} type="button" aria-pressed={tone === i} onClick={() => setTone(i)} className={cn("h-10 w-10 rounded-full border-2", tone === i ? "border-gold" : "border-hairline")} style={{ background: `radial-gradient(circle at 50% 35%, ${x.glow}, ${x.bg} 70%)` }} />
                ))}
              </div>
            </div>
            <button type="button" disabled={!url || busy} onClick={share} className="inline-flex min-h-12 items-center justify-center gap-2 bg-ink px-5 text-center text-[11px] tracking-[0.2em] text-bg uppercase transition-colors hover:bg-plum disabled:opacity-50">
              <Icon name="gift" className="h-4 w-4" /> {t("shareGift")}
            </button>
            <button type="button" onClick={() => navigator.clipboard?.writeText(link)} className="inline-flex min-h-11 items-center justify-center border border-hairline px-5 text-center text-[11px] tracking-[0.2em] uppercase transition hover:border-gold">{t("copyLink")}</button>
            <p className="text-xs leading-relaxed text-muted">{t("giftNote")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";
/** C31 · Account › My style on one page: Venus, colours, sizes, fabrics yes and no, a note. To show in a shop, to give to the tailor, to print. */
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { savePicture, serifOf, wrap } from "@/components/cycles/save";
import { Icon } from "@/components/icons/Icon";
import { useMeasures } from "@/components/lab/LabAccount";
import { PrintButton } from "@/components/ui/PrintButton";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { MEASURE_KEYS } from "@/lib/figure";
import { useMyColours } from "@/lib/my-colours";
import { useItems } from "@/lib/my-items";
import type { StyleSigns } from "@/lib/style-page";
import { track } from "@/lib/track";

const FAB = ["silk", "satin", "velvet", "wool", "cashmere", "knit", "cotton", "linen", "jersey", "viscose", "denim", "leather", "suede", "lace", "chiffon", "tweed", "sequin", "mohair", "technical", "synthetic"] as const;
type Sheet = { size?: string; shoe?: string; yes?: string[]; no?: string[]; note?: string; hideName?: boolean };
const EMPTY: Sheet = {};

export function MyStyle({ signs, app }: { signs: StyleSigns; app?: boolean }) {
  const t = useTranslations("MyStyle"), tin = useTranslations("SignsIn"), tf = useTranslations("Closet.fabrics"), { user, profile } = useAuth(), { items, put } = useItems<Sheet>("style"), own = useMyColours().items, { m } = useMeasures();
  const saved = items?.find((x) => x.ref === "sheet")?.data, [s, setS] = useState<Sheet>(EMPTY), [edit, setEdit] = useState(false), [ok, setOk] = useState(false), [big, setBig] = useState(false), name = useRef<HTMLHeadingElement>(null), shown = useRef<HTMLDivElement>(null);
  useEffect(() => { if (items) { setS(saved ?? EMPTY); if (!saved) setEdit(true); } }, [items]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!big) return; const on = (e: KeyboardEvent) => { if (e.key === "Escape") setBig(false); }; addEventListener("keydown", on); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; shown.current?.focus(); return () => { removeEventListener("keydown", on); document.body.style.overflow = o; }; }, [big]);
  if (!items || !user) return <div className="h-96 animate-pulse rounded-3xl bg-current/[0.05]" aria-busy />;

  const sign = (profile?.venus_sign ?? null) as Sign | null, tr = sign ? signs[sign] : null, first = (profile?.full_name ?? "").trim(), title = first && !s.hideName ? first : t("noName");
  const cols = [...(own ?? []).slice(0, 6).map((x) => x.data), ...(tr?.colours ?? [])].filter((c, i, a) => a.findIndex((x) => x.hex.toLowerCase() === c.hex.toLowerCase()) === i).slice(0, own?.length ? 8 : 6);
  const fab = (k: string) => tf(k as "silk"), low = (x: string) => x.toLocaleLowerCase(), yes = s.yes?.length ? s.yes.map(fab) : (tr?.fabrics ?? []), no = (s.no ?? []).map(fab);
  const sizes: [string, string][] = [...(s.size ? [[t("size"), s.size] as [string, string]] : []), ...(s.shoe ? [[t("shoe"), s.shoe] as [string, string]] : []), ...MEASURE_KEYS.filter((k) => m[k]).map((k) => [t(`m.${k}`), `${m[k]} cm`] as [string, string])];
  const save = async () => { track("mystyle.save"); if (await put("sheet", { ...s, size: s.size?.trim(), shoe: s.shoe?.trim(), note: s.note?.trim() })) { setOk(true); setEdit(false); window.setTimeout(() => setOk(false), 2600); window.scrollTo({ top: 0, behavior: "smooth" }); } };
  const flip = (k: "yes" | "no", f: string) => setS((x) => { const o = k === "yes" ? "no" : "yes", has = (x[k] ?? []).includes(f); return { ...x, [k]: has ? x[k]!.filter((v) => v !== f) : [...(x[k] ?? []), f].slice(-8), [o]: (x[o] ?? []).filter((v) => v !== f) }; });

  const picture = async () => {
    track("mystyle.picture"); await document.fonts.ready;
    const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!, serif = serifOf(name.current);
    x.fillStyle = "#FBF6EC"; x.fillRect(0, 0, W, H); x.strokeStyle = "#C9A46A"; x.lineWidth = 3; x.strokeRect(42, 42, W - 84, H - 84);
    x.textAlign = "center"; x.fillStyle = "#1C1418"; let size = 92; x.font = `400 ${size}px ${serif}`; while (x.measureText(title).width > W - 180 && size > 44) { size -= 4; x.font = `400 ${size}px ${serif}`; } x.fillText(title, W / 2, 210);
    let y = 290; x.fillStyle = "#8A6424"; x.font = `400 46px ${serif}`; if (sign) { x.fillText(t("venusIn", { sign: tin(sign) }), W / 2, y); y += 70; }
    const n = cols.length, gap = 18, w = (W - 180 - gap * (n - 1)) / Math.max(1, n); cols.forEach((k, i) => { x.fillStyle = k.hex; x.beginPath(); x.roundRect(90 + i * (w + gap), y, w, 220, 22); x.fill(); }); if (n) y += 300;
    const block = (h: string, v: string) => { if (!v) return; x.fillStyle = "#8A6424"; x.font = `400 36px ${serif}`; x.fillText(h, W / 2, y); y += 58; x.fillStyle = "#1C1418"; x.font = `400 44px ${serif}`; y = wrap(x, v, W / 2, y, W - 200, 56) + 42; };
    block(t("sizes"), sizes.map(([k, v]) => `${k} ${v}`).join(" · ")); block(t("yes"), yes.map(low).join(", ")); block(t("no"), no.map(low).join(", ")); if (s.note && y < H - 420) block(t("note"), s.note.slice(0, 160));
    x.fillStyle = "#8A6424"; x.font = `400 32px ${serif}`; (x as unknown as { letterSpacing: string }).letterSpacing = "10px"; x.fillText("HOUSE OF VENUS", W / 2 + 5, H - 100);
    await savePicture(c, "my-style");
  };

  const Card = ({ large }: { large?: boolean }) => {
    const h = cn("text-[#8A6424]", large ? "text-[19px]" : "text-[16px]"), body = large ? "text-[23px] leading-snug" : "text-[18px] leading-relaxed";
    return (
      <div className={cn("bg-[#FBF6EC] text-[#1C1418]", large ? "min-h-full p-6 pt-20 sm:p-12 sm:pt-20" : "rounded-[26px] border border-[#C9A46A]/50 p-6 sm:p-10 lg:p-12")}>
        <div className="flex items-start justify-between gap-5">
          <div className="min-w-0"><h2 ref={large ? undefined : name} className="font-display text-[clamp(2.3rem,7vw,4rem)] leading-[0.98] break-words">{title}</h2>{sign && <p className={cn("mt-3", body)}>{t("venusIn", { sign: tin(sign) })}</p>}</div>
          {sign && <SignGlyph sign={sign} large className="h-14 w-14 shrink-0 text-[#A97F38] sm:h-20 sm:w-20" />}
        </div>
        {cols.length > 0 && <ul className="mt-8 grid grid-cols-4 gap-2.5 sm:gap-3.5 lg:grid-cols-8">{cols.map((c) => <li key={c.hex} className="min-w-0"><span className={cn("block rounded-xl border border-black/10", large ? "h-24 sm:h-32" : "h-20 sm:h-24")} style={{ background: c.hex }} /><span className="mt-1.5 block text-[13.5px] leading-tight break-words">{c.name}</span></li>)}</ul>}
        <div className="mt-9 grid gap-x-12 gap-y-8 md:grid-cols-2">
          <div><h3 className={h}>{t("sizes")}</h3>{sizes.length ? <dl className="mt-2">{sizes.map(([k, v]) => <div key={k} className={cn("flex justify-between gap-4 border-b border-black/10 py-2", body)}><dt>{k}</dt><dd className="font-medium whitespace-nowrap">{v}</dd></div>)}</dl> : <p className={cn("mt-2", body)}>{t("noSizes")}</p>}</div>
          <div className="space-y-7">
            {yes.length > 0 && <div><h3 className={h}>{t("yes")}</h3><p className={cn("mt-1.5 first-letter:uppercase", body)}>{yes.map(low).join(", ")}</p></div>}
            {no.length > 0 && <div><h3 className={h}>{t("no")}</h3><p className={cn("mt-1.5 first-letter:uppercase", body)}>{no.map(low).join(", ")}</p></div>}
            {s.note && <div><h3 className={h}>{t("note")}</h3><p className={cn("mt-1.5 break-words whitespace-pre-line", body)}>{s.note}</p></div>}
          </div>
        </div>
        <p className="mt-10 text-center text-[13px] tracking-[0.28em] text-[#8A6424]">HOUSE OF VENUS</p>
      </div>
    );
  };
  const field = "mt-1.5 h-12 w-full rounded-xl border border-current/25 bg-transparent px-3.5 text-[16px] outline-none focus:border-gold", act = "inline-flex min-h-12 items-center gap-2.5 text-[16.5px] underline underline-offset-[6px]";
  const sizeHref = app ? "/hovapp/self" : "/account/size", venusHref = app ? "/hovapp/venus" : "/calculator", coloursHref = app ? "/hovapp/colours" : "/account/colours";
  return (
    <div className="space-y-10">
      <div data-print-area>{Card({})}</div>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
        <button type="button" onClick={() => { track("mystyle.show"); setBig(true); }} className="inline-flex min-h-14 items-center justify-center rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14] transition-colors hover:bg-[#d8b67e]">{t("show")}</button>
        <button type="button" onClick={() => void picture()} className={act}>{t("picture")}</button>
        {!app && <PrintButton className="min-h-12 text-[14px] tracking-normal normal-case" />}
        {!edit && <button type="button" onClick={() => setEdit(true)} className={act}><Icon name="edit" className="h-4 w-4" />{t("edit")}</button>}
        {ok && <span role="status" className="text-[16px] text-gold">{t("saved")}</span>}
      </div>
      {edit && (
        <form className="border-t border-current/15 pt-8" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <h2 className="font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-tight">{t("fill")}</h2>
          <p className="mt-2 max-w-2xl text-[16.5px] leading-relaxed opacity-80">{t("fillX")}</p>
          <div className="mt-6 grid max-w-xl gap-5 sm:grid-cols-2">
            <label className="text-[15.5px]">{t("size")}<input value={s.size ?? ""} onChange={(e) => setS({ ...s, size: e.target.value })} maxLength={20} placeholder={t("sizePh")} className={field} /></label>
            <label className="text-[15.5px]">{t("shoe")}<input value={s.shoe ?? ""} onChange={(e) => setS({ ...s, shoe: e.target.value })} maxLength={20} placeholder={t("shoePh")} className={field} /></label>
          </div>
          {(["yes", "no"] as const).map((k) => (
            <fieldset key={k} className="mt-8"><legend className="font-display text-2xl">{t(k)}</legend>{k === "yes" && !s.yes?.length && tr && <p className="mt-1.5 text-[15.5px] opacity-75">{t("fromVenus")}</p>}
              <div className="mt-3 flex flex-wrap gap-2">{FAB.map((f) => { const on = (s[k] ?? []).includes(f); return <button key={f} type="button" aria-pressed={on} onClick={() => flip(k, f)} className={cn("inline-flex min-h-11 items-center rounded-full border px-4 text-[15.5px] transition-colors", on ? "border-transparent bg-[#7A1E4E] text-white" : "border-current/20 hover:border-gold")}>{fab(f)}</button>; })}</div>
            </fieldset>
          ))}
          <label className="mt-8 block max-w-2xl text-[15.5px]">{t("noteL")}<textarea value={s.note ?? ""} onChange={(e) => setS({ ...s, note: e.target.value })} maxLength={400} rows={3} placeholder={t("notePh")} className="mt-1.5 w-full rounded-xl border border-current/25 bg-transparent px-3.5 py-3 text-[16px] leading-relaxed outline-none focus:border-gold" /></label>
          {first && <label className="mt-5 flex min-h-11 items-center gap-3 text-[16px]"><input type="checkbox" checked={!!s.hideName} onChange={(e) => setS({ ...s, hideName: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" />{t("hideName")}</label>}
          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3"><button type="submit" className="inline-flex min-h-13 items-center rounded-full bg-[#C9A46A] px-9 text-[17px] text-[#17120F]">{t("save")}</button>{saved && <button type="button" onClick={() => { setS(saved); setEdit(false); }} className={act}>{t("cancel")}</button>}</div>
        </form>
      )}
      <p className="flex flex-wrap gap-x-7 border-t border-current/15 pt-5">
        <Link href={sizeHref} className={act}>{t("toSizes")}</Link><Link href={coloursHref} className={act}>{t("toColours")}</Link>{!sign && <Link href={venusHref} className={act}>{t("toVenus")}</Link>}
      </p>
      {big && createPortal(
        <div ref={shown} tabIndex={-1} role="dialog" aria-modal aria-label={t("title")} className="fixed inset-0 z-[500] overflow-y-auto bg-[#FBF6EC] outline-none" data-lenis-prevent>
          <button type="button" onClick={() => setBig(false)} aria-label={t("close")} className="fixed top-3 right-3 z-10 grid h-12 w-12 place-items-center rounded-full bg-[#1C1418] text-white"><Icon name="close" className="h-5 w-5" /></button>
          {Card({ large: true })}
        </div>, document.body)}
    </div>
  );
}

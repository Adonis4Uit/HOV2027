"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { signsForColor } from "@/lib/look";
import { readSelf, SEASON_PALETTE, type SelfReading } from "@/lib/season";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAppAccount } from "./useAppAccount";
import { useMyChart } from "./useMyChart";

const STEPS = ["skin", "hair", "eyes"] as const;
type RGB = [number, number, number];

/** HOV app › Self scanner: tap your cheek, hair and eyes on a selfie; the colours are read on the phone (the photo is never sent). */
export function SelfScanner({ cost }: { cost: number }) {
  const t = useTranslations("HovApp.self");
  const ts = useTranslations("Signs");
  const { user } = useAuth();
  const { account, premium, unlock, unlocked } = useAppAccount();
  const { chart } = useMyChart();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [has, setHas] = useState(false);
  const [picks, setPicks] = useState<{ rgb: RGB; x: number; y: number }[]>([]);
  const [res, setRes] = useState<SelfReading | null>(null);
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [saved, setSaved] = useState(false);
  const venus = chart?.venus.sign as Sign | undefined;

  // What was read last time comes back (this phone), and the full palette stays open once paid.
  useEffect(() => {
    try {
      const r = JSON.parse(localStorage.getItem("hov.app.self") ?? "null") as SelfReading | null;
      if (r?.season) setRes(r);
    } catch { /* storage blocked */ }
  }, []);
  useEffect(() => {
    if (premium) return setFull(true);
    if (account) void unlocked("selfscan").then((l) => l.length > 0 && setFull(true));
  }, [account, premium, unlocked]);

  const load = (file: File | undefined) => {
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const c = canvas.current;
      if (!c) return;
      const w = 480, h = Math.round((img.height / img.width) * w);
      c.width = w;
      c.height = h;
      c.getContext("2d", { willReadFrequently: true })?.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(img.src);
      setHas(true);
      setPicks([]);
      setRes(null);
      setSaved(false);
    };
    img.src = URL.createObjectURL(file);
  };
  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvas.current;
    if (!c || picks.length >= 3) return;
    const r = c.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * c.width), y = Math.round(((e.clientY - r.top) / r.height) * c.height);
    // The middle of a small patch, so one stray pixel does not decide.
    const d = c.getContext("2d", { willReadFrequently: true })?.getImageData(Math.max(0, x - 5), Math.max(0, y - 5), 11, 11).data;
    if (!d) return;
    const ch = [0, 1, 2].map((k) => { const v: number[] = []; for (let i = k; i < d.length; i += 4) v.push(d[i]!); v.sort((a, b) => a - b); return v[v.length >> 1]!; }) as RGB;
    const next = [...picks, { rgb: ch, x: x / c.width, y: y / c.height }];
    setPicks(next);
    if (next.length === 3) {
      const reading = readSelf(next[0]!.rgb, next[1]!.rgb, next[2]!.rgb);
      setRes(reading);
      try { localStorage.setItem("hov.app.self", JSON.stringify(reading)); } catch { /* storage blocked */ }
    }
  };
  const open = async () => {
    setBusy(true);
    setMsg("");
    const r = await unlock("selfscan", "palette");
    setBusy(false);
    if (r.ok) setFull(true);
    else setMsg(typeof r.cost === "number" ? t("notEnough", { cost: r.cost, have: r.credits ?? 0 }) : t("error"));
  };
  const save = async () => {
    if (!user || !res) return;
    const { error } = await supabaseBrowser().from("app_saves").insert({ user_id: user.id, kind: "selfscan", title: t(`season.${res.season}.name`), data: res });
    setSaved(!error);
  };

  const pal = res ? SEASON_PALETTE[res.season] : null;
  const mine = pal && venus ? pal.colors.filter((c) => signsForColor(c).includes(venus)).slice(0, 4) : [];
  const step = STEPS[picks.length];
  const swatch = (c: string, big = false) => <span key={c} title={c} className={cn("block rounded-full border border-white/20", big ? "h-12 w-12" : "h-9 w-9")} style={{ background: c }} />;

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03]">
        <div className={cn("relative", !has && "hidden")}>
          <canvas ref={canvas} onPointerDown={tap} className="block w-full touch-none" />
          {picks.map((p, i) => (
            <span key={i} className="pointer-events-none absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-[10px] font-medium text-white shadow-[0_0_0_2px_rgba(0,0,0,.4)]" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, background: `rgb(${p.rgb.join(",")})` }}>{i + 1}</span>
          ))}
          {step && <p className="absolute inset-x-3 bottom-3 rounded-full bg-black/70 px-4 py-2.5 text-center text-[11px] tracking-[0.16em] text-white uppercase backdrop-blur">{picks.length + 1}/3 · {t(`tap.${step}`)}</p>}
        </div>
        <div className="p-6 text-center">
          {!has && <p className="mx-auto max-w-sm text-sm leading-relaxed text-[#EDE6DA]/70">{t("how")}</p>}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <label className="inline-flex h-12 cursor-pointer items-center rounded-full bg-[linear-gradient(135deg,#E3C27E,#B98A3E)] px-6 text-[10px] font-medium tracking-[0.22em] text-[#1A0410] uppercase">
              {has ? t("another") : t("selfie")}
              <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
            </label>
            <label className="inline-flex h-12 cursor-pointer items-center rounded-full border border-white/20 px-6 text-[10px] tracking-[0.22em] uppercase">
              {t("gallery")}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
            </label>
            {has && picks.length > 0 && <button type="button" onClick={() => { setPicks([]); setRes(null); }} className="h-12 rounded-full border border-white/10 px-5 text-[10px] tracking-[0.22em] text-[#EDE6DA]/60 uppercase">{t("again")}</button>}
          </div>
          <p className="mt-4 text-[11px] text-[#EDE6DA]/45">{t("private")}</p>
        </div>
      </section>

      {res && pal && (
        <section className="animate-[hov-rise_.5s_ease_both] rounded-[2rem] border border-[#C9A46A]/40 bg-[linear-gradient(150deg,rgba(122,30,78,.45),rgba(20,10,26,.75))] p-6">
          <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("resultKicker")}</p>
          <h2 className="mt-2 font-display text-4xl leading-none">{t(`season.${res.season}.name`)}</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#EDE6DA]/80">{t(`season.${res.season}.text`)}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-[10px] tracking-[0.16em] uppercase">
            <span className="rounded-full border border-white/15 px-3 py-1.5">{t(`undertone.${res.undertone}`)}</span>
            <span className="rounded-full border border-white/15 px-3 py-1.5">{t(`contrast.${res.contrast}`)}</span>
            <span className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5">{[res.skin, res.hair, res.eyes].map((c) => <span key={c} className="h-3.5 w-3.5 rounded-full border border-white/30" style={{ background: c }} />)}</span>
          </div>
          <p className="mt-6 text-[10px] tracking-[0.24em] text-[#EDE6DA]/55 uppercase">{t("best")}</p>
          <div className="mt-3 flex flex-wrap gap-2.5">{pal.colors.slice(0, full ? 12 : 4).map((c) => swatch(c, true))}</div>

          {full ? (
            <>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] tracking-[0.24em] text-[#EDE6DA]/55 uppercase">{t("metal")}</p>
                  <p className="mt-2 font-display text-2xl">{t(`metals.${pal.metal}`)}</p>
                </div>
                <div>
                  <p className="text-[10px] tracking-[0.24em] text-[#EDE6DA]/55 uppercase">{t("avoid")}</p>
                  <div className="mt-2 flex gap-2">{pal.avoid.map((c) => swatch(c))}</div>
                </div>
              </div>
              {venus && (
                <div className="mt-6 rounded-2xl bg-black/25 p-4">
                  <p className="text-[10px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("venusKicker", { sign: ts(venus) })}</p>
                  {mine.length ? <div className="mt-3 flex gap-2.5">{mine.map((c) => swatch(c, true))}</div> : null}
                  <p className="mt-3 text-sm leading-relaxed text-[#EDE6DA]/75">{t(mine.length ? "venusText" : "venusNone", { sign: ts(venus) })}</p>
                </div>
              )}
              <div className="mt-6 flex flex-wrap gap-2">
                <Link href="/hovapp/fitting" className="inline-flex h-11 items-center rounded-full bg-[#EDE6DA] px-5 text-[10px] tracking-[0.2em] text-[#0C0B0D] uppercase">{t("toFitting")}</Link>
                {venus && <Link href={`/shop?venus=${venus}`} className="inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-[10px] tracking-[0.2em] uppercase">{t("toShop")}</Link>}
                {user && <button type="button" disabled={saved} onClick={() => void save()} className="h-11 rounded-full border border-white/20 px-5 text-[10px] tracking-[0.2em] uppercase disabled:opacity-50">{saved ? t("savedOk") : t("save")}</button>}
              </div>
            </>
          ) : (
            <div className="mt-6 rounded-2xl border border-[#C9A46A]/40 bg-black/30 p-5">
              <p className="font-display text-2xl leading-tight">{t("lockedTitle")}</p>
              <p className="mt-2 text-sm leading-relaxed text-[#EDE6DA]/70">{t("lockedText")}</p>
              {user ? (
                <button type="button" disabled={busy} onClick={() => void open()} className="mt-4 h-12 w-full rounded-xl bg-[linear-gradient(135deg,#E3C27E,#B98A3E)] text-[10px] font-medium tracking-[0.2em] text-[#1A0410] uppercase disabled:opacity-50">{busy ? "…" : t("unlock", { cost })}</button>
              ) : (
                <Link href={`/register?next=${encodeURIComponent("/hovapp/self")}`} className="mt-4 flex h-12 items-center justify-center rounded-xl bg-[#EDE6DA] text-[10px] tracking-[0.2em] text-[#0C0B0D] uppercase">{t("join")}</Link>
              )}
              {msg && <p className="mt-3 text-sm text-[#FFE2A8]">{msg} <Link href="/hovapp/me#premium" className="underline">{t("getCredits")}</Link></p>}
              {account && <p className="mt-3 text-center text-[11px] text-[#EDE6DA]/50">{t("balance", { n: account.credits })}</p>}
            </div>
          )}
          <p className="mt-5 text-[11px] leading-relaxed text-[#EDE6DA]/45">{t("disclaimer")}</p>
        </section>
      )}
    </div>
  );
}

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
import { readScan, scanOwner, writeScan } from "@/lib/scan-store";
import { useMyChart } from "./useMyChart";
import { SiteLink } from "@/components/hovapp/SiteLink";

const STEPS = ["skin", "hair", "eyes"] as const;
type RGB = [number, number, number];
type Pick = { rgb: RGB; x: number; y: number };
/** Where a face held inside the oval guide has its cheek, hair and eye (fractions of the picture). */
const AUTO: [number, number][] = [[0.385, 0.57], [0.5, 0.09], [0.4, 0.405]];

/** The middle colour of a patch; `dark` keeps only its darkest quarter (the iris among lashes and skin). */
function sample(c: HTMLCanvasElement, fx: number, fy: number, r: number, dark = false): RGB | null {
  const x = Math.round(fx * c.width), y = Math.round(fy * c.height);
  const d = c.getContext("2d", { willReadFrequently: true })?.getImageData(Math.max(0, x - r), Math.max(0, y - r), r * 2 + 1, r * 2 + 1).data;
  if (!d) return null;
  let px: RGB[] = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i]!, d[i + 1]!, d[i + 2]!]);
  if (dark) {
    px.sort((p, q) => p[0] + p[1] + p[2] - (q[0] + q[1] + q[2]));
    px = px.slice(Math.floor(px.length * 0.06), Math.max(2, Math.floor(px.length * 0.3)));
  }
  return [0, 1, 2].map((k) => { const v = px.map((p) => p[k]!).sort((m, n) => m - n); return v[v.length >> 1]!; }) as RGB;
}

/**
 * HOV app › Self scanner: the front camera (or a selfie, or a photo from the gallery), a scan that reads cheek, hair and
 * eyes by itself, and the colour season that comes out of it. Everything is read on the phone: the picture is never sent.
 */
export function SelfScanner({ cost }: { cost: number }) {
  const t = useTranslations("HovApp.self");
  const ts = useTranslations("Signs");
  const { user } = useAuth();
  const { account, premium, unlock, unlocked, sim } = useAppAccount();
  const owner = scanOwner(user?.id, sim?.id);
  const { chart } = useMyChart();
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [has, setHas] = useState(false);
  const [cam, setCam] = useState<"off" | "on" | "denied">("off");
  const [scan, setScan] = useState(0); // 0 = idle, 1..3 = reading skin / hair / eyes
  const [manual, setManual] = useState(false);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [res, setRes] = useState<SelfReading | null>(null);
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [saved, setSaved] = useState(false);
  const venus = chart?.venus.sign as Sign | undefined;

  // What was read last time comes back (this phone), and the full palette stays open once paid.
  // Only this account's last reading (never another person's on the same phone).
  useEffect(() => {
    const r = readScan<SelfReading>("hov.app.self", owner);
    setRes(r?.season ? r : null);
  }, [owner]);
  useEffect(() => {
    if (premium) return setFull(true);
    if (account) void unlocked("selfscan").then((l) => l.length > 0 && setFull(true));
  }, [account, premium, unlocked]);
  const stopCam = () => {
    stream.current?.getTracks().forEach((tr) => tr.stop());
    stream.current = null;
  };
  useEffect(() => stopCam, []);

  const finish = (next: Pick[]) => {
    setPicks(next);
    if (next.length < 3) return;
    const reading = readSelf(next[0]!.rgb, next[1]!.rgb, next[2]!.rgb);
    setRes(reading);
    writeScan("hov.app.self", owner, reading);
  };
  /** The scan itself: a line sweeps the picture while cheek, hair and eyes are read one after the other. */
  const runScan = () => {
    const c = canvas.current;
    if (!c) return;
    setManual(false);
    setPicks([]);
    setRes(null);
    setSaved(false);
    setScan(1);
    const got: Pick[] = [];
    AUTO.forEach(([x, y], i) =>
      window.setTimeout(() => {
        const rgb = sample(c, x, y, i === 2 ? 9 : 7, i === 2);
        if (rgb) got.push({ rgb, x, y });
        setPicks([...got]);
        if (i < 2) setScan(i + 2);
        else window.setTimeout(() => { setScan(0); finish(got.length === 3 ? got : []); if (got.length < 3) setManual(true); }, 700);
      }, 900 * (i + 1)),
    );
  };
  const draw = (src: CanvasImageSource, sw: number, sh: number, mirror = false) => {
    const c = canvas.current;
    if (!c || !sw || !sh) return;
    // A portrait crop around the middle, so the oval guide and the reading points always land on the same place.
    const ratio = 3 / 4, w = 480, h = 640;
    let cw = sw, ch = sw / ratio;
    if (ch > sh) { ch = sh; cw = sh * ratio; }
    c.width = w;
    c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    g.save();
    if (mirror) { g.translate(w, 0); g.scale(-1, 1); }
    g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
    g.restore();
    setHas(true);
    window.setTimeout(runScan, 120);
  };
  const load = (file: File | undefined) => {
    if (!file) return;
    stopCam();
    setCam("off");
    const img = new Image();
    img.onload = () => { draw(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(file);
  };
  const startCam = async () => {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false });
      stream.current = st;
      setHas(false);
      setRes(null);
      setPicks([]);
      setCam("on");
      window.setTimeout(() => { if (video.current) { video.current.srcObject = st; void video.current.play().catch(() => {}); } }, 30);
    } catch {
      setCam("denied");
    }
  };
  const shoot = () => {
    const v = video.current;
    if (!v) return;
    draw(v, v.videoWidth, v.videoHeight, true);
    stopCam();
    setCam("off");
  };
  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvas.current;
    if (!c || !manual || picks.length >= 3) return;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const rgb = sample(c, x, y, 5);
    if (rgb) finish([...picks, { rgb, x, y }]);
  };
  const adjust = () => { setManual(true); setPicks([]); setRes(null); };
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
  const swatch = (c: string, big = false) => <span key={c} title={c} className={cn("block rounded-full border border-white/20", big ? "h-12 w-12" : "h-9 w-9")} style={{ background: c }} />;

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03]">
        {/* The live front camera, with the oval the face goes in */}
        {cam === "on" && (
          <div className="relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden bg-black">
            <video ref={video} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
            <span aria-hidden className="pointer-events-none absolute top-[9%] left-1/2 h-[68%] w-[58%] -translate-x-1/2 rounded-[50%] border-2 border-dashed border-[color:var(--app-glow)]/80 shadow-[0_0_0_100vmax_rgba(0,0,0,.45)]" />
            <p className="absolute inset-x-4 top-3 text-center text-[11px] tracking-[0.16em] text-white uppercase drop-shadow">{t("camGuide")}</p>
            <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
              <button type="button" onClick={() => { stopCam(); setCam("off"); }} className="h-11 rounded-full bg-black/60 px-5 text-[11px] tracking-[0.16em] text-white uppercase backdrop-blur">{t("camClose")}</button>
              <button type="button" onClick={shoot} aria-label={t("camShoot")} className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] shadow-[0_0_30px_rgb(var(--app-halo)/.7)]"><span className="h-6 w-6 rounded-full bg-white/90" /></button>
            </div>
          </div>
        )}
        <div className={cn("relative mx-auto max-w-md", (!has || cam === "on") && "hidden")}>
          <canvas ref={canvas} onPointerDown={tap} className={cn("block w-full", manual && "cursor-crosshair touch-none")} />
          {scan > 0 && (
            <>
              <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(var(--app-halo)/.16)_1px,transparent_1px),linear-gradient(90deg,rgb(var(--app-halo)/.16)_1px,transparent_1px)] bg-[size:28px_28px]" />
              <span aria-hidden className="pointer-events-none absolute inset-x-0 h-24 animate-[hov-scanline_1.8s_ease-in-out_infinite] bg-[linear-gradient(180deg,transparent,rgb(var(--app-halo)/.55)_85%,var(--app-glow))]" />
              <span aria-hidden className="pointer-events-none absolute top-[9%] left-1/2 h-[68%] w-[58%] -translate-x-1/2 animate-pulse rounded-[50%] border border-[color:var(--app-glow)]/80" />
              <ol className="absolute inset-x-3 bottom-3 grid grid-cols-3 gap-1.5 text-center text-[11px] tracking-[0.09em] uppercase">
                {STEPS.map((k, i) => (
                  <li key={k} className={cn("rounded-full px-2 py-2 backdrop-blur transition-colors duration-300", scan > i + 1 ? "bg-[color:var(--app-gold)] text-[#1A0410]" : scan === i + 1 ? "animate-pulse bg-white/85 text-black" : "bg-black/60 text-white/60")}>{t(`reading.${k}`)}</li>
                ))}
              </ol>
            </>
          )}
          {picks.map((p, i) => (
            <span key={i} className="pointer-events-none absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 animate-[hov-fade-in_.4s_both] items-center justify-center rounded-full border-2 border-white text-[11px] font-medium text-white shadow-[0_0_0_2px_rgba(0,0,0,.4)]" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, background: `rgb(${p.rgb.join(",")})` }}>{i + 1}</span>
          ))}
          {manual && picks.length < 3 && <p className="absolute inset-x-3 bottom-3 rounded-full bg-black/70 px-4 py-2.5 text-center text-[11px] tracking-[0.16em] text-white uppercase backdrop-blur">{picks.length + 1}/3 · {t(`tap.${STEPS[picks.length]!}`)}</p>}
        </div>
        <div className="p-6 text-center">
          {!has && cam !== "on" && <p className="mx-auto max-w-sm text-sm leading-relaxed text-[color:var(--app-ink)]/70">{t("how")}</p>}
          {cam === "denied" && <p className="mx-auto mt-3 max-w-sm rounded-xl bg-black/30 px-4 py-3 text-xs leading-relaxed text-[color:var(--app-glow)]">{t("camDenied")}</p>}
          {cam !== "on" && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => void startCam()} className="inline-flex h-12 items-center rounded-full bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-6 text-[11px] font-medium tracking-[0.18em] text-[#1A0410] uppercase">{has ? t("camAgain") : t("camOpen")}</button>
              <label className="inline-flex h-12 cursor-pointer items-center rounded-full border border-white/20 px-6 text-[11px] tracking-[0.18em] uppercase pointer-fine:hidden">
                {t("selfie")}
                <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
              </label>
              <label className="inline-flex h-12 cursor-pointer items-center rounded-full border border-white/20 px-6 text-[11px] tracking-[0.18em] uppercase">
                {t("gallery")}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
              </label>
              {has && scan === 0 && <button type="button" onClick={adjust} className="h-12 rounded-full border border-white/10 px-5 text-[11px] tracking-[0.18em] text-[color:var(--app-ink)]/60 uppercase">{t("adjust")}</button>}
            </div>
          )}
          <p className="mt-4 text-[11px] text-[color:var(--app-ink)]/45">{t("private")}</p>
        </div>
      </section>

      {res && pal && (
        <section className="animate-[hov-rise_.5s_ease_backwards] rounded-[2rem] border border-[color:var(--app-gold)]/40 bg-[linear-gradient(150deg,rgb(var(--app-tint)/.45),rgb(var(--app-deep)/.75))] p-6">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("resultKicker")}</p>
          <h2 className="mt-2 font-display text-4xl leading-none">{t(`season.${res.season}.name`)}</h2>
          <p className="mt-3 text-sm leading-relaxed text-[color:var(--app-ink)]/80">{t(`season.${res.season}.text`)}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-[11px] tracking-[0.13em] uppercase">
            <span className="rounded-full border border-white/15 px-3 py-1.5">{t(`undertone.${res.undertone}`)}</span>
            <span className="rounded-full border border-white/15 px-3 py-1.5">{t(`contrast.${res.contrast}`)}</span>
            <span className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5">{[res.skin, res.hair, res.eyes].map((c) => <span key={c} className="h-3.5 w-3.5 rounded-full border border-white/30" style={{ background: c }} />)}</span>
          </div>
          <p className="mt-6 text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/55 uppercase">{t("best")}</p>
          <div className="mt-3 flex flex-wrap gap-2.5">{pal.colors.slice(0, full ? 12 : 4).map((c) => swatch(c, true))}</div>

          {full ? (
            <>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/55 uppercase">{t("metal")}</p>
                  <p className="mt-2 font-display text-2xl">{t(`metals.${pal.metal}`)}</p>
                </div>
                <div>
                  <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/55 uppercase">{t("avoid")}</p>
                  <div className="mt-2 flex gap-2">{pal.avoid.map((c) => swatch(c))}</div>
                </div>
              </div>
              {venus && (
                <div className="mt-6 rounded-2xl bg-black/25 p-4">
                  <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-gold)] uppercase">{t("venusKicker", { sign: ts(venus) })}</p>
                  {mine.length ? <div className="mt-3 flex gap-2.5">{mine.map((c) => swatch(c, true))}</div> : null}
                  <p className="mt-3 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{t(mine.length ? "venusText" : "venusNone", { sign: ts(venus) })}</p>
                </div>
              )}
              <div className="mt-6 flex flex-wrap gap-2">
                <Link href="/hovapp/fitting" className="inline-flex h-11 items-center rounded-full bg-[color:var(--app-ink)] px-5 text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase">{t("toFitting")}</Link>
                {venus && <SiteLink href={`/shop?venus=${venus}`} className="inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-[11px] tracking-[0.16em] uppercase">{t("toShop")}</SiteLink>}
                {user && <button type="button" disabled={saved} onClick={() => void save()} className="h-11 rounded-full border border-white/20 px-5 text-[11px] tracking-[0.16em] uppercase disabled:opacity-50">{saved ? t("savedOk") : t("save")}</button>}
              </div>
            </>
          ) : (
            <div className="mt-6 rounded-2xl border border-[color:var(--app-gold)]/40 bg-black/30 p-5">
              <p className="font-display text-2xl leading-tight">{t("lockedTitle")}</p>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/70">{t("lockedText")}</p>
              {user ? (
                <button type="button" disabled={busy} onClick={() => void open()} className="mt-4 h-12 w-full rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] text-[11px] font-medium tracking-[0.16em] text-[#1A0410] uppercase disabled:opacity-50">{busy ? "…" : t("unlock", { cost })}</button>
              ) : (
                <Link href={`/hovapp/login?mode=register&next=${encodeURIComponent("/hovapp/self")}`} className="mt-4 flex h-12 items-center justify-center rounded-xl bg-[color:var(--app-ink)] text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase">{t("join")}</Link>
              )}
              {msg && <p className="mt-3 text-sm text-[color:var(--app-glow)]">{msg} <Link href="/hovapp/me#premium" className="underline">{t("getCredits")}</Link></p>}
              {account && <p className="mt-3 text-center text-[11px] text-[color:var(--app-ink)]/50">{t("balance", { n: account.credits })}</p>}
            </div>
          )}
          <p className="mt-5 text-[11px] leading-relaxed text-[color:var(--app-ink)]/45">{t("disclaimer")}</p>
        </section>
      )}
    </div>
  );
}

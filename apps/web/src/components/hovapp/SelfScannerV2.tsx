"use client";
import { ChoosePhoto, TakePhoto } from "@/components/ui/PhotoButtons";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useAuth } from "@/components/auth/AuthProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { analyse, getLandmarker, meshEdges, pushScan, samplePoints, skinBox, withAi, type Box, type FaceScan, type Pt } from "@/lib/face-scan";
import { useFeature } from "@/components/ui/SiteUi";
import { askVision, toDataUrl, type VisionFace } from "@/lib/vision";
import { ScanRing } from "@/components/tools/ScanRing";
import { signsForColor } from "@/lib/look";
import { SEASON_PALETTE } from "@/lib/season";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAppAccount } from "./useAppAccount";
import { clearScan, readScan, scanOwner, writeScan } from "@/lib/scan-store";
import { useAppConfig } from "./AppConfig";
import { LockCard, useGate } from "./Gate";
import { DeepReading } from "./DeepReading";
import { useMyChart } from "./useMyChart";
import { SiteLink } from "@/components/hovapp/SiteLink";

type Stage = "intro" | "camera" | "scan" | "noface" | "result";
type Model = "idle" | "loading" | "ready" | "off";
const PHASES = ["detect", "mesh", "light", "skin", "eyes", "hair", "lips", "shape", "season"] as const;
/** Length of each phase of the scan animation once the face is found (ms). */
const DUR = [0, 1500, 700, 700, 700, 600, 500, 800, 700];
const SCREENS = ["season", "gauges", "palette", "shape", "venus", "card"] as const;
const W = 720, H = 960;
const KEY_COLOR: Record<string, string> = { skin: "#F4C9A8", eyes: "#9FD8FF", hair: "#E8C27A", brows: "#E8C27A", lips: "#FF8FB1", white: "#FFFFFF" };

/**
 * HOV app › Self scanner v2. The front camera finds the face by itself (MediaPipe face map, 478 points) and shoots when
 * the face is still and in the middle; a selfie or a gallery photo works too. A scan animation maps the face, balances
 * the light from the whites of the eyes and reads skin, iris, brows, hair and lips; then six screens tell the season
 * (12 nuances), the contrasts, the palette, the face shape, the match with Venus and a card to share.
 * The classic scanner (SelfScanner) stays in the app and the admin can switch back to it.
 */
export function SelfScannerV2(_props: { cost?: number }) {
  const t = useTranslations("HovApp.scan2");
  const locale = useLocale();
  /** AI check of the colours: idle | busy | done (used) | weak (answer too unsure, phone kept) | off (no AI). */
  const [aiState, setAiState] = useState<"idle" | "busy" | "done" | "weak" | "off">("idle");
  const aiRun = useRef(0);
  /** AI total switch (Admin): off = the photo is read only on the phone. */
  const aiOn = useFeature("ai");
  /** The AI reading of the photo, asked while the scan animation runs. */
  const aiJob = useRef<{ id: number; at: number; p: ReturnType<typeof askVision<VisionFace>> } | null>(null);
  const tl = useTranslations("HovApp.self");
  const ts = useTranslations("Signs");
  const { user } = useAuth();
  const { account, sim } = useAppAccount();
  const owner = scanOwner(user?.id, sim?.id);
  const { access } = useAppConfig();
  // Admin › HOV APP › Access: the rule for the full reading and which screens everyone sees for free.
  const gate = useGate("selfscan", "palette");
  const freeScreens: readonly string[] = access.scanFree;
  const { chart } = useMyChart();
  const venus = chart?.venus.sign as Sign | undefined;

  const photo = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const live = useRef<HTMLCanvasElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const loop = useRef(0);
  const anim = useRef(0);
  const steady = useRef(0);

  const [stage, setStage] = useState<Stage>("intro");
  const [model, setModel] = useState<Model>("idle");
  const [status, setStatus] = useState<string>("find");
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState(-1);
  const [lines, setLines] = useState<string[]>([]);
  const [res, setRes] = useState<FaceScan | null>(null);
  const [step, setStep] = useState(0);
  const [full, setFull] = useState(false);
  const [saved, setSaved] = useState(false);
  const [denied, setDenied] = useState(false);
  const [card, setCard] = useState("");
  const [shared, setShared] = useState(false);
  const pending = useRef<{ lm: Pt[] | null; box: Box | null } | null>(null);

  // The scanner always opens on its first screen. The last scan of THIS account (never another one's on the same
  // phone) is offered there: see it again / continue where you left it, or start a new one.
  const [last, setLast] = useState<(FaceScan & { step?: number }) | null>(null);
  useEffect(() => {
    const r = readScan<FaceScan & { step?: number }>("hov.app.self2", owner);
    setLast(r?.v === 2 && r.reading?.season ? r : null);
    stopCam();
    setRes(null);
    setStep(0);
    setStage("intro");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner]);
  // Where you were in the result screens, so «Continue» brings you back there.
  useEffect(() => {
    if (stage !== "result" || !res) return;
    const r = readScan<FaceScan>("hov.app.self2", owner);
    if (r) writeScan("hov.app.self2", owner, { ...r, step });
  }, [step, stage, res, owner]);
  useEffect(() => {
    if (gate.open) setFull(true);
  }, [gate.open]);

  const warm = useCallback(() => {
    if (model === "ready" || model === "loading") return;
    setModel("loading");
    getLandmarker().then(() => setModel("ready"), () => setModel("off"));
  }, [model]);

  const stopCam = () => {
    window.clearInterval(loop.current);
    stream.current?.getTracks().forEach((tr) => tr.stop());
    stream.current = null;
  };
  useEffect(() => () => { stopCam(); cancelAnimationFrame(anim.current); }, []);

  // ——— the picture ———
  const draw = (src: CanvasImageSource, sw: number, sh: number, mirror = false) => {
    const c = photo.current;
    if (!c || !sw || !sh) return false;
    const ratio = W / H;
    let cw = sw, ch = sw / ratio;
    if (ch > sh) { ch = sh; cw = sh * ratio; }
    c.width = W;
    c.height = H;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return false;
    g.save();
    if (mirror) { g.translate(W, 0); g.scale(-1, 1); }
    g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);
    g.restore();
    return true;
  };
  const load = (file: File | undefined) => {
    if (!file) return;
    stopCam();
    warm();
    const img = new Image();
    img.onload = () => { if (draw(img, img.naturalWidth, img.naturalHeight)) void scan(); URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(file);
  };

  // ——— the live camera: finds the face, guides it into place and shoots by itself ———
  const startCam = async () => {
    setDenied(false);
    warm();
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1080 }, height: { ideal: 1440 } }, audio: false });
      stream.current = st;
      steady.current = 0;
      setCount(0);
      setStatus("find");
      setStage("camera");
      window.setTimeout(() => { if (video.current) { video.current.srcObject = st; void video.current.play().catch(() => {}); } }, 30);
    } catch {
      setDenied(true);
    }
  };
  const shoot = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const ok = draw(v, v.videoWidth, v.videoHeight, true);
    stopCam();
    if (ok) void scan();
  };
  useEffect(() => {
    if (stage !== "camera") return;
    const small = document.createElement("canvas");
    const tick = async () => {
      const v = video.current;
      if (!v || !v.videoWidth) return;
      const sw = 240, sh = Math.round((v.videoHeight / v.videoWidth) * 240);
      small.width = sw;
      small.height = sh;
      const g = small.getContext("2d", { willReadFrequently: true });
      if (!g) return;
      g.drawImage(v, 0, 0, sw, sh);
      const d = g.getImageData(0, 0, sw, sh).data;
      let L = 0;
      for (let i = 0; i < d.length; i += 16) L += 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!;
      const dark = L / (d.length / 16) < 55;
      const o = live.current;
      const og = o?.getContext("2d");
      if (o && og) { o.width = o.clientWidth * 2 || 480; o.height = o.clientHeight * 2 || 640; og.clearRect(0, 0, o.width, o.height); }
      if (model !== "ready") { setStatus(dark ? "light" : "manual"); return; }
      let lm: Pt[] | null = null;
      try {
        const lmk = await getLandmarker();
        lm = (lmk.detect(small)?.faceLandmarks?.[0] as Pt[] | undefined) ?? null;
      } catch { /* the frame was not ready */ }
      if (!lm) { steady.current = 0; setCount(0); setStatus(dark ? "light" : "find"); return; }
      // Dots on the live picture (mirrored like the preview, cover-fitted to the box).
      if (o && og) {
        const scale = Math.max(o.width / sw, o.height / sh), ox = (o.width - sw * scale) / 2, oy = (o.height - sh * scale) / 2;
        og.fillStyle = "rgba(160,220,255,.85)";
        for (let i = 0; i < lm.length; i += 3) {
          const p = lm[i]!;
          og.beginPath();
          og.arc(o.width - (ox + p.x * sw * scale), oy + p.y * sh * scale, 1.6, 0, Math.PI * 2);
          og.fill();
        }
      }
      let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
      for (const p of lm) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
      const fw = x1 - x0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const crop = Math.min(1, (sh * 0.75) / sw); // width share kept by the 3:4 crop
      const rel = fw / crop;
      const s = dark ? "light" : rel < 0.38 ? "closer" : rel > 0.8 ? "back" : Math.abs(cx - 0.5) > 0.11 || Math.abs(cy - 0.46) > 0.14 ? "center" : "hold";
      setStatus(s);
      if (s !== "hold") { steady.current = 0; setCount(0); return; }
      steady.current++;
      const left = Math.max(0, 3 - Math.floor(steady.current / 3));
      setCount(left);
      if (steady.current >= 9) shoot();
    };
    loop.current = window.setInterval(() => void tick(), 230);
    return () => window.clearInterval(loop.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, model]);

  // ——— the scan ———
  const scan = async () => {
    setStage("scan");
    setRes(null);
    setSaved(false);
    setCard("");
    setStep(0);
    setPhase(0);
    setLines([]);
    pending.current = null;
    const c = photo.current!;
    let lm: Pt[] | null = null;
    let box: Box | null = null;
    let mode: "mesh" | "box" | "none" = "box";
    try {
      const lmk = await Promise.race([getLandmarker(), new Promise<never>((_, rej) => window.setTimeout(() => rej(new Error("slow")), 16_000))]);
      const r = lmk.detect(c);
      lm = (r?.faceLandmarks?.[0] as Pt[] | undefined) ?? null;
      mode = lm ? "mesh" : "none";
      setModel("ready");
    } catch {
      setModel("off");
      box = skinBox(c);
      mode = "box";
    }
    if (mode === "none") { setStage("noface"); return; }
    pending.current = { lm, box };
    animate(lm, box);
  };
  const readAnyway = () => {
    const c = photo.current;
    if (!c) return;
    setStage("scan");
    setPhase(0);
    setLines([]);
    const box = skinBox(c);
    pending.current = { lm: null, box };
    animate(null, box);
  };

  /** The scan animation on the overlay: search sweep, face map, light, reading points, measures, season. */
  const animate = (lm: Pt[] | null, box: Box | null) => {
    cancelAnimationFrame(anim.current);
    // The photo goes to the AI now, so that its reading is ready when the animation ends.
    if (photo.current && aiOn) { aiJob.current = { id: ++aiRun.current, at: Date.now(), p: askVision<VisionFace>("face", toDataUrl(photo.current, 900), locale) }; setAiState("busy"); }
    else aiJob.current = null;
    const o = over.current;
    const g = o?.getContext("2d");
    if (!o || !g) return finish();
    o.width = W;
    o.height = H;
    const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const k = reduced ? 0.3 : 1;
    const starts: number[] = [];
    let acc = 0;
    DUR.forEach((d, i) => { starts[i] = acc; acc += d * k; });
    const total = acc + 400 * k;
    const edges = lm ? meshEdges() : [];
    const pts = samplePoints(lm, box);
    const scanRes = analyse(photo.current!, lm, box);
    const oval: Pt[] = scanRes?.oval ?? [];
    const t0 = performance.now();
    let last = -1;
    const said = new Set<number>();
    const say = (i: number) => {
      if (said.has(i)) return;
      said.add(i);
      const key = PHASES[i]!;
      const extra = key === "mesh" ? (lm ? t("phase.meshN", { n: lm.length }) : t("phase.quick")) : key === "light" ? t(`light.${scanRes?.white ?? "none"}`) : "";
      setLines((l) => [...l, `${t(`phase.${key}`)}${extra ? ` · ${extra}` : ""}`]);
    };
    const frame = (now: number) => {
      const el = now - t0;
      const ph = starts.findLastIndex((s) => el >= s);
      if (ph !== last) { last = ph; setPhase(ph); for (let i = 0; i <= ph; i++) say(i); }
      g.clearRect(0, 0, W, H);
      // Dim everything but the face.
      g.save();
      g.fillStyle = "rgba(4,6,14,.38)";
      g.fillRect(0, 0, W, H);
      if (oval.length) {
        g.globalCompositeOperation = "destination-out";
        g.beginPath();
        oval.forEach((p, i) => (i ? g.lineTo(p.x * W, p.y * H) : g.moveTo(p.x * W, p.y * H)));
        g.closePath();
        g.fill();
      }
      g.restore();
      // Corner brackets that lock on the face.
      const xs = oval.map((p) => p.x), ys = oval.map((p) => p.y);
      const bx = oval.length ? { x: Math.min(...xs) * W, y: Math.min(...ys) * H, w: (Math.max(...xs) - Math.min(...xs)) * W, h: (Math.max(...ys) - Math.min(...ys)) * H } : { x: W * 0.2, y: H * 0.12, w: W * 0.6, h: H * 0.62 };
      const lock = Math.min(1, el / (500 * k));
      const pad = 40 * (1 - lock) + 14;
      g.strokeStyle = "rgba(160,220,255,.95)";
      g.lineWidth = 3;
      const L = 34;
      ([[bx.x - pad, bx.y - pad, 1, 1], [bx.x + bx.w + pad, bx.y - pad, -1, 1], [bx.x - pad, bx.y + bx.h + pad, 1, -1], [bx.x + bx.w + pad, bx.y + bx.h + pad, -1, -1]] as const).forEach(([x, y, dx, dy]) => {
        g.beginPath();
        g.moveTo(x, y + L * dy);
        g.lineTo(x, y);
        g.lineTo(x + L * dx, y);
        g.stroke();
      });
      // Laser line sweeping down and up.
      const sweep = (Math.sin(el / (380 * k + 1)) + 1) / 2;
      if (el < starts[8]!) {
        const ly = bx.y - 30 + sweep * (bx.h + 60);
        const grd = g.createLinearGradient(0, ly - 60, 0, ly + 4);
        grd.addColorStop(0, "rgba(120,200,255,0)");
        grd.addColorStop(1, "rgba(120,200,255,.35)");
        g.fillStyle = grd;
        g.fillRect(bx.x - 30, ly - 60, bx.w + 60, 64);
        g.fillStyle = "rgba(220,245,255,.95)";
        g.fillRect(bx.x - 30, ly, bx.w + 60, 2);
      }
      // Face map, drawn edge by edge.
      if (lm && ph >= 1) {
        const p = Math.min(1, (el - starts[1]!) / (DUR[1]! * k));
        const n = Math.floor(edges.length * p);
        const fade = ph >= 7 ? Math.max(0.12, 1 - (el - starts[7]!) / (600 * k)) : 1;
        g.strokeStyle = `rgba(150,210,255,${0.38 * fade})`;
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i < n; i++) {
          const [a, b] = edges[i]!;
          const A = lm[a], B = lm[b];
          if (!A || !B) continue;
          g.moveTo(A.x * W, A.y * H);
          g.lineTo(B.x * W, B.y * H);
        }
        g.stroke();
        g.fillStyle = `rgba(210,240,255,${0.8 * fade})`;
        const m = Math.floor(lm.length * p);
        for (let i = 0; i < m; i += 2) { const q = lm[i]!; g.fillRect(q.x * W - 1, q.y * H - 1, 2, 2); }
      } else if (!lm && ph >= 1) {
        // Quick method: a grid inside the face box.
        g.strokeStyle = "rgba(150,210,255,.25)";
        g.lineWidth = 1;
        for (let i = 1; i < 8; i++) {
          g.beginPath(); g.moveTo(bx.x + (bx.w * i) / 8, bx.y); g.lineTo(bx.x + (bx.w * i) / 8, bx.y + bx.h); g.stroke();
          g.beginPath(); g.moveTo(bx.x, bx.y + (bx.h * i) / 8); g.lineTo(bx.x + bx.w, bx.y + (bx.h * i) / 8); g.stroke();
        }
      }
      // Reading points, one group per phase, with a ring and a colour dot.
      const groupPhase: Record<string, number> = { white: 2, skin: 3, eyes: 4, brows: 5, hair: 5, lips: 6 };
      for (const s of pts) {
        const ph0 = groupPhase[s.key]!;
        if (ph < ph0) continue;
        const age = (el - starts[ph0]!) / (500 * k);
        const r = 10 + Math.max(0, 1 - Math.min(1, age)) * 26;
        g.strokeStyle = KEY_COLOR[s.key]!;
        g.lineWidth = 2.5;
        g.globalAlpha = Math.min(1, 0.35 + age);
        g.beginPath(); g.arc(s.p.x * W, s.p.y * H, r, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(s.p.x * W, s.p.y * H, 4, 0, Math.PI * 2); g.fillStyle = KEY_COLOR[s.key]!; g.fill();
        g.globalAlpha = 1;
      }
      // Measures of the face.
      if (lm && ph >= 7) {
        const p = Math.min(1, (el - starts[7]!) / (DUR[7]! * k));
        g.strokeStyle = "rgba(255,214,140,.95)";
        g.lineWidth = 2.5;
        g.setLineDash([8, 6]);
        const ln = (a: number, b: number) => { const A = lm[a]!, B = lm[b]!; g.beginPath(); g.moveTo(A.x * W, A.y * H); g.lineTo(A.x * W + (B.x - A.x) * W * p, A.y * H + (B.y - A.y) * H * p); g.stroke(); };
        ln(10, 152); ln(234, 454); ln(172, 397); ln(54, 284);
        g.setLineDash([]);
        g.strokeStyle = "rgba(255,214,140,.7)";
        g.beginPath();
        oval.forEach((q, i) => (i ? g.lineTo(q.x * W, q.y * H) : g.moveTo(q.x * W, q.y * H)));
        g.closePath();
        g.stroke();
      }
      // Season: a soft wash of the palette.
      if (ph >= 8 && scanRes) {
        const p = Math.min(1, (el - starts[8]!) / (DUR[8]! * k));
        const pal = SEASON_PALETTE[scanRes.reading.season].colors;
        pal.slice(0, 6).forEach((col, i) => {
          const a = (i / 6) * Math.PI * 2 + el / 900;
          const rr = (bx.w / 2 + 40) * p;
          g.beginPath();
          g.arc(bx.x + bx.w / 2 + Math.cos(a) * rr, bx.y + bx.h / 2 + Math.sin(a) * rr * 1.2, 16, 0, Math.PI * 2);
          g.fillStyle = col;
          g.globalAlpha = p;
          g.fill();
          g.globalAlpha = 1;
        });
      }
      if (el < total) anim.current = requestAnimationFrame(frame);
      else finish(scanRes);
    };
    anim.current = requestAnimationFrame(frame);
  };

  const finish = (r?: FaceScan | null) => {
    const p = pending.current;
    const out = r ?? (photo.current && p ? analyse(photo.current, p.lm, p.box) : null);
    if (!out) { setStage("noface"); return; }
    setRes(out);
    setStep(0);
    setStage("result");
    writeScan("hov.app.self2", owner, { ...out, step: 0 });
    writeScan("hov.app.self", owner, out.reading);
    setLast({ ...out, step: 0 });
    // The AI was sent the same photo when the scan started (see animate): its answer, if sure enough, corrects the colours
    // (and the season). When it is already here the first result shown is the corrected one.
    const job = aiJob.current;
    if (!job || !photo.current) { pushScan(out); setAiState("off"); return; }
    const id = job.id;
    void job.p.then((r) => {
      if (id !== aiRun.current) return;
      if (!r.ok) { pushScan(out); setAiState("off"); return; }
      if (!r.data.face_found || (r.data.confidence ?? 0) < r.minConf) { pushScan(out); setAiState("weak"); return; }
      const next = withAi(out, r.data, r.model);
      setRes(next);
      writeScan("hov.app.self2", owner, { ...next, step: 0 });
      writeScan("hov.app.self", owner, next.reading);
      setLast({ ...next, step: 0 });
      pushScan(next);
      setAiState("done");
    });
  };

  // ——— results ———
  /** A screen that is part of the full reading, shown with a lock until it is opened. */
  const locked = (s: string) => !full && !freeScreens.includes(s);
  const lockedNow = stage === "result" && SCREENS[step] !== "palette" && locked(SCREENS[step] ?? "season");
  const save = async () => {
    if (!user || !res) return;
    const { error } = await supabaseBrowser().from("app_saves").insert({ user_id: user.id, kind: "selfscan", title: t(`nuance.${res.reading.season}.${res.nuance}.name`), data: { ...res.reading, scan2: { nuance: res.nuance, shape: res.shape, gauges: res.gauges, lips: res.lips, brows: res.brows, names: res.names } } });
    setSaved(!error);
  };
  const again = () => { aiRun.current++; aiJob.current = null; setAiState("idle"); setRes(null); setStage("intro"); setStep(0); setCard(""); };

  const pal = res ? SEASON_PALETTE[res.reading.season] : null;
  const mine = pal && venus ? pal.colors.filter((c) => signsForColor(c).includes(venus)).slice(0, 4) : [];
  const nName = res ? t(`nuance.${res.reading.season}.${res.nuance}.name`) : "";

  // The shareable card (1080×1350) is drawn when the last screen opens.
  useEffect(() => {
    if (stage !== "result" || SCREENS[step] !== "card" || !res || !pal || card) return;
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1350;
    const g = c.getContext("2d");
    if (!g) return;
    const probe = document.querySelector(".font-display");
    const serif = probe ? getComputedStyle(probe).fontFamily : "serif";
    const sans = getComputedStyle(document.body).fontFamily;
    const bg = g.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, "#07080F");
    bg.addColorStop(1, pal.colors[0]!);
    g.fillStyle = bg;
    g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = "rgba(0,0,0,.35)";
    g.fillRect(0, 0, 1080, 1350);
    g.textAlign = "center";
    g.fillStyle = "#E8C27A";
    g.font = `500 30px ${sans}`;
    g.fillText("HOUSE OF VENUS", 540, 110);
    g.fillStyle = "rgba(255,255,255,.7)";
    g.font = `400 30px ${sans}`;
    g.fillText(t("card.kicker").toUpperCase(), 540, 190);
    g.fillStyle = "#FFFFFF";
    let size = 120;
    g.font = `400 ${size}px ${serif}`;
    while (g.measureText(nName).width > 940 && size > 60) { size -= 6; g.font = `400 ${size}px ${serif}`; }
    g.fillText(nName, 540, 320);
    const sw = pal.colors.slice(0, 12);
    sw.forEach((col, i) => {
      const x = 180 + (i % 6) * 144, y = 470 + Math.floor(i / 6) * 150;
      g.beginPath(); g.arc(x, y, 58, 0, Math.PI * 2); g.fillStyle = col; g.fill();
      g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.stroke();
    });
    const trio: [string, string][] = [[res.reading.skin, t("label.skin")], [res.reading.hair, t("label.hair")], [res.reading.eyes, t("label.eyes")], [res.lips, t("label.lips")]];
    trio.forEach(([col, lab], i) => {
      const x = 225 + i * 210;
      g.beginPath(); g.arc(x, 860, 54, 0, Math.PI * 2); g.fillStyle = col; g.fill();
      g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 3; g.stroke();
      g.fillStyle = "rgba(255,255,255,.85)"; g.font = `400 28px ${sans}`; g.fillText(lab.toUpperCase(), x, 960);
    });
    g.fillStyle = "#FFFFFF";
    g.font = `400 46px ${serif}`;
    g.fillText(`${t("card.shape")}: ${t(`shape.${res.shape}.name`)}`, 540, 1080);
    g.fillText(`${t("card.metal")}: ${tl(`metals.${pal.metal}`)}`, 540, 1150);
    g.fillStyle = "rgba(255,255,255,.55)";
    g.font = `400 28px ${sans}`;
    g.fillText("houseofvenus.pl/hovapp", 540, 1275);
    setCard(c.toDataURL("image/jpeg", 0.92));
  }, [stage, step, res, pal, card, nName, t, tl]);

  const share = async () => {
    if (!card) return;
    const blob = await (await fetch(card)).blob();
    const file = new File([blob], "house-of-venus-colours.jpg", { type: "image/jpeg" });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.share && nav.canShare?.({ files: [file] })) {
      try { await nav.share({ files: [file], title: t("card.shareText"), text: `${t("card.shareText")} · ${nName}` }); setShared(true); return; } catch { /* closed */ }
    }
    download();
  };
  const download = () => {
    const a = document.createElement("a");
    a.href = card;
    a.download = "house-of-venus-colours.jpg";
    a.click();
  };

  // Swipe between the result screens.
  const swipe = useRef<number | null>(null);
  const go = (d: number) => setStep((s) => Math.max(0, Math.min(SCREENS.length - 1, s + d)));

  const swatch = (c: string, big = false) => <span key={c} title={c} className={cn("block shrink-0 rounded-full border border-white/20", big ? "h-12 w-12" : "h-9 w-9")} style={{ background: c }} />;
  const btn = "inline-flex h-11 items-center justify-center rounded-full px-5 text-center text-[11px] leading-tight tracking-[0.14em] uppercase";
  const gold = "bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] font-medium text-[#1A0410]";
  const ghost = "border border-white/20";

  return (
    <div className="space-y-6">
      {/* ——— Intro ——— */}
      {stage === "intro" && last && (
        <section className="flex flex-wrap items-center gap-4 rounded-[1.5rem] border border-[color:var(--app-gold)]/35 bg-[color:var(--app-gold)]/[0.07] p-4">
          <span aria-hidden className="flex shrink-0 gap-1">{(SEASON_PALETTE[last.reading.season]?.colors ?? []).slice(0, 3).map((c) => <span key={c} className="h-9 w-4 rounded-full ring-1 ring-white/20" style={{ background: c }} />)}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] tracking-[0.21em] text-[color:var(--app-gold)] uppercase">{t("last.kicker")}{last.at ? ` · ${new Date(last.at).toLocaleDateString(locale, { day: "numeric", month: "short" })}` : ""}</p>
            <p className="mt-1 truncate font-display text-lg leading-tight">{t(`nuance.${last.reading.season}.${last.nuance}.name`)}</p>
            <p className="mt-0.5 text-xs text-[color:var(--app-ink)]/60">{last.step ? t("last.leftAt", { n: last.step + 1, all: SCREENS.length }) : t("last.done")}</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <button type="button" onClick={() => { setRes(last); setStep(Math.min(last.step ?? 0, SCREENS.length - 1)); setStage("result"); }} className={cn(btn, gold, "h-10 flex-1 px-4 sm:flex-none")}>{last.step ? t("last.continue") : t("last.see")}</button>
            <button type="button" onClick={() => { clearScan("hov.app.self2", owner); clearScan("hov.app.self", owner); setLast(null); }} className={cn(btn, ghost, "h-10 px-4")}>{t("last.delete")}</button>
          </div>
        </section>
      )}
      {stage === "intro" && (
        <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(120%_80%_at_50%_0%,rgb(var(--app-halo)/.28),transparent_60%),rgba(255,255,255,.03)] p-6 text-center">
          <div aria-hidden className="relative mx-auto h-40 w-32">
            <span className="absolute inset-0 rounded-[50%] border-2 border-dashed border-[color:var(--app-glow)]/70" />
            <span className="absolute inset-3 rounded-[50%] bg-[radial-gradient(circle,rgb(var(--app-halo)/.35),transparent_70%)]" />
            <span className="absolute inset-x-0 h-10 animate-[hov-scanline_2.2s_ease-in-out_infinite] bg-[linear-gradient(180deg,transparent,rgb(var(--app-halo)/.6)_85%,var(--app-glow))]" />
            {[[30, 38], [70, 38], [50, 58], [36, 74], [64, 74], [50, 86]].map(([x, y], i) => (
              <span key={i} className="absolute h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--app-glow)]" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.2}s` }} />
            ))}
          </div>
          <p className="mt-4 text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("intro.kicker")}</p>
          <h2 className="mt-2 font-display text-3xl leading-tight">{t("intro.title")}</h2>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[color:var(--app-ink)]/75">{t("intro.text")}</p>
          <ul className="mx-auto mt-4 grid max-w-sm gap-2 text-left text-[13px] text-[color:var(--app-ink)]/80">
            {(["a", "b", "c"] as const).map((k) => (
              <li key={k} className="flex items-start gap-2 rounded-xl bg-black/25 px-3 py-2"><span className="text-[color:var(--app-gold)]">✦</span><span>{t(`intro.tip.${k}`)}</span></li>
            ))}
          </ul>
          {denied && <p className="mx-auto mt-4 max-w-sm rounded-xl bg-black/30 px-4 py-3 text-xs leading-relaxed text-[color:var(--app-glow)]">{tl("camDenied")}</p>}
          <div className="mt-5 grid gap-2 sm:flex sm:flex-wrap sm:justify-center">
            <button type="button" onClick={() => void startCam()} className={cn(btn, gold, "h-12 px-7")}>{t("intro.start")}</button>
            <label className={cn(btn, ghost, "h-12 cursor-pointer pointer-fine:hidden")} onPointerDown={warm}>
              {tl("selfie")}
              <input type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
            </label>
            <label className={cn(btn, ghost, "h-12 cursor-pointer")} onPointerDown={warm}>
              {tl("gallery")}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
            </label>
          </div>
          <p className="mt-4 text-[11px] text-[color:var(--app-ink)]/45">{t("intro.private")}</p>
        </section>
      )}

      {/* ——— Live camera ——— */}
      {stage === "camera" && (
        <section className="overflow-hidden rounded-[2rem] border border-white/10 bg-black">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-md overflow-hidden">
            <video ref={video} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
            <canvas ref={live} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
            <span aria-hidden className={cn("pointer-events-none absolute top-[10%] left-1/2 h-[64%] w-[56%] -translate-x-1/2 rounded-[50%] border-2 shadow-[0_0_0_100vmax_rgba(0,0,0,.42)] transition-colors duration-300", status === "hold" ? "border-[color:var(--app-gold)]" : "border-dashed border-[color:var(--app-glow)]/80")} />
            <div className="absolute inset-x-3 top-3 flex justify-center">
              <p className="max-w-full rounded-full bg-black/60 px-4 py-2 text-center text-[11px] leading-tight tracking-[0.14em] text-white uppercase backdrop-blur">
                {model === "loading" ? t("live.loading") : t(`live.${status}`)}
              </p>
            </div>
            {count > 0 && status === "hold" && <span className="absolute inset-0 flex items-center justify-center font-display text-8xl text-white drop-shadow-[0_0_24px_rgba(0,0,0,.6)]">{count}</span>}
            <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
              <button type="button" onClick={() => { stopCam(); setStage("intro"); }} className="h-11 rounded-full bg-black/60 px-5 text-[11px] tracking-[0.16em] text-white uppercase backdrop-blur">{tl("camClose")}</button>
              <button type="button" onClick={shoot} aria-label={tl("camShoot")} className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] shadow-[0_0_30px_rgb(var(--app-halo)/.7)]"><span className="h-6 w-6 rounded-full bg-white/90" /></button>
            </div>
          </div>
          <p className="px-5 py-3 text-center text-[11px] text-white/55">{model === "off" ? t("live.modelOff") : t("live.auto")}</p>
        </section>
      )}

      {/* ——— The photo with the scan on it (kept mounted so the canvas survives) ——— */}
      <section className={cn("overflow-hidden rounded-[2rem] border border-white/10 bg-black", stage !== "scan" && stage !== "noface" && "hidden")}>
        <div className="relative mx-auto max-w-md">
          <canvas ref={photo} className="block w-full" />
          <canvas ref={over} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
          {stage === "scan" && (
            <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-black/65 p-3 font-mono text-[10.5px] leading-relaxed text-[#BFE6FF] backdrop-blur">
              {lines.slice(-4).map((l, i, a) => (
                <p key={l + i} className={cn("truncate", i < a.length - 1 && "text-[#BFE6FF]/55")}>{i < a.length - 1 ? "✓" : "›"} {l}</p>
              ))}
              {phase <= 0 && <p className="animate-pulse">› {t("phase.detect")}…</p>}
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><span className="block h-full bg-[color:var(--app-glow)] transition-[width] duration-500" style={{ width: `${Math.max(4, ((phase + 1) / PHASES.length) * 100)}%` }} /></div>
            </div>
          )}
        </div>
        {stage === "noface" && (
          <div className="p-6 text-center">
            <p className="font-display text-2xl">{t("noface.title")}</p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-[color:var(--app-ink)]/70">{t("noface.text")}</p>
            <div className="mt-4 grid gap-2 sm:flex sm:flex-wrap sm:justify-center">
              <button type="button" onClick={() => void startCam()} className={cn(btn, gold)}>{t("noface.retry")}</button>
              <TakePhoto selfie cls={cn(btn, ghost, "gap-2")} onFiles={(f) => load(f[0])} />
              <ChoosePhoto cls={cn(btn, ghost, "gap-2")} label={t("noface.other")} onFiles={(f) => load(f[0])} />
              <button type="button" onClick={readAnyway} className={cn(btn, ghost)}>{t("noface.anyway")}</button>
            </div>
          </div>
        )}
      </section>

      {/* ——— Results, screen by screen ——— */}
      {stage === "result" && res && pal && (
        <section
          className="overflow-hidden rounded-[2rem] border border-[color:var(--app-gold)]/40 bg-[linear-gradient(150deg,rgb(var(--app-tint)/.45),rgb(var(--app-deep)/.8))]"
          onPointerDown={(e) => { swipe.current = e.clientX; }}
          onPointerUp={(e) => { if (swipe.current !== null) { const dx = e.clientX - swipe.current; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); } swipe.current = null; }}
        >
          <div className="flex items-center justify-between gap-3 px-5 pt-5">
            <p className="min-w-0 truncate text-[11px] tracking-[0.21em] text-[color:var(--app-gold)] uppercase">{t(`screen.${SCREENS[step]}`)}</p>
            <p className="shrink-0 text-[11px] tracking-[0.14em] text-[color:var(--app-ink)]/50 uppercase">{t("stepOf", { n: step + 1, total: SCREENS.length })}</p>
          </div>
          {aiState === "busy" && (
            <div className="mx-5 mt-3 rounded-xl border border-[color:var(--app-gold)]/30 px-3 py-2.5">
              <ScanRing done={false} kind="face" tone="dark" size={52} since={aiJob.current?.at} expect={14_000} />
              <p className="mt-1.5 text-[11px] leading-snug text-[color:var(--app-ink)]/60">{t("ai.busy")}</p>
            </div>
          )}
          {aiState === "done" && res.ai && (
            <details className="mx-5 mt-3 rounded-xl border border-[color:var(--app-gold)]/30 px-3 py-2 text-xs">
              <summary className="cursor-pointer text-[color:var(--app-glow)]">{t("ai.done", { n: Math.round(res.ai.conf * 100) })}</summary>
              {res.ai.notes && <p className="mt-2 leading-relaxed text-[color:var(--app-ink)]/80">{res.ai.notes}</p>}
              {res.ai.issues.length > 0 && <p className="mt-1 text-[color:var(--app-ink)]/60">{t("ai.issues")}: {res.ai.issues.join(" · ")}</p>}
            </details>
          )}
          {aiState === "weak" && <p className="mx-5 mt-3 rounded-xl border border-white/10 px-3 py-2 text-xs text-[color:var(--app-ink)]/65">{t("ai.weak")}</p>}
          <div className="mt-3 flex gap-1.5 px-5">
            {SCREENS.map((s, i) => (
              <button key={s} type="button" aria-label={t(`screen.${s}`)} onClick={() => setStep(i)} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= step ? "bg-[color:var(--app-gold)]" : "bg-white/15")} />
            ))}
          </div>

          <div key={step} className="relative animate-[hov-rise_.45s_ease_backwards] p-5 sm:p-6">
            <div className={cn(lockedNow && "pointer-events-none max-h-64 overflow-hidden opacity-50 blur-[7px] select-none [mask-image:linear-gradient(#000,transparent)]")} aria-hidden={lockedNow || undefined} inert={lockedNow}>
            {SCREENS[step] === "season" && (
              <div>
                <h2 className="font-display text-[clamp(2.2rem,9vw,3.2rem)] leading-[0.95]">{nName}</h2>
                <p className="mt-3 text-sm leading-relaxed text-[color:var(--app-ink)]/85">{t(`nuance.${res.reading.season}.${res.nuance}.text`)}</p>
                <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/65">{tl(`season.${res.reading.season}.text`)}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-[11px] tracking-[0.11em] uppercase">
                  <span className="rounded-full border border-white/15 px-3 py-1.5">{tl(`undertone.${res.reading.undertone}`)}</span>
                  <span className="rounded-full border border-white/15 px-3 py-1.5">{tl(`contrast.${res.reading.contrast}`)}</span>
                  <span className="rounded-full border border-white/15 px-3 py-1.5">{res.mode === "mesh" ? t("points", { n: res.points }) : t("quick")}</span>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  {(["skin", "hair", "eyes"] as const).map((k) => (
                    <div key={k} className="rounded-2xl bg-black/25 p-3 text-center">
                      <span className="mx-auto block h-12 w-12 rounded-full border-2 border-white/30" style={{ background: res.reading[k] }} />
                      <p className="mt-2 text-[11px] tracking-[0.10em] text-[color:var(--app-ink)]/55 uppercase">{t(`label.${k}`)}</p>
                      <p className="mt-0.5 text-[12px] leading-tight">{t(`names.${k}.${res.names[k]}`)}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-3 rounded-2xl bg-black/20 px-3 py-2.5 text-[12px] text-[color:var(--app-ink)]/75">
                  <span className="h-6 w-6 shrink-0 rounded-full border border-white/30" style={{ background: res.lips }} />
                  <span className="min-w-0">{t("label.lips")}</span>
                  <span className="ml-auto h-6 w-6 shrink-0 rounded-full border border-white/30" style={{ background: res.brows }} />
                  <span className="min-w-0">{t("label.brows")}</span>
                </div>
              </div>
            )}

            {SCREENS[step] === "gauges" && (
              <div className="space-y-4">
                {(["warmth", "value", "chroma", "contrast"] as const).map((k, i) => {
                  const v = res.gauges[k];
                  const band = v < 38 ? "lo" : v > 62 ? "hi" : "mid";
                  return (
                    <div key={k} className="rounded-2xl bg-black/25 p-4">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-display text-xl leading-none">{t(`gauge.${k}.title`)}</p>
                        <p className="text-[11px] text-[color:var(--app-ink)]/60">{v}/100</p>
                      </div>
                      <div className="relative mt-3 h-2.5 rounded-full bg-[linear-gradient(90deg,var(--app-btn2),var(--app-glow))] opacity-90">
                        <span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 animate-[hov-fade-in_.6s_both] rounded-full border-2 border-white bg-[color:var(--app-ink)] shadow" style={{ left: `${v}%`, animationDelay: `${i * 0.12}s` }} />
                      </div>
                      <div className="mt-1.5 flex justify-between text-[11px] tracking-[0.09em] text-[color:var(--app-ink)]/50 uppercase"><span>{t(`gauge.${k}.lo`)}</span><span>{t(`gauge.${k}.hi`)}</span></div>
                      <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--app-ink)]/75">{t(`gauge.${k}.t.${band}`)}</p>
                    </div>
                  );
                })}
                <p className="rounded-2xl border border-white/10 px-4 py-3 text-[12px] leading-relaxed text-[color:var(--app-ink)]/65">
                  {t(`light.${res.white}`)}{res.cast !== "neutral" ? ` ${t(`cast.${res.cast}`)}` : ""}
                </p>
              </div>
            )}

            {SCREENS[step] === "palette" && (
              <div>
                <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/55 uppercase">{tl("best")}</p>
                <div className="mt-3 flex flex-wrap gap-2.5">{pal.colors.slice(0, full || freeScreens.includes("palette") ? 12 : 4).map((c) => swatch(c, true))}</div>
                {full || freeScreens.includes("palette") ? (
                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/55 uppercase">{tl("metal")}</p>
                      <p className="mt-2 font-display text-2xl">{tl(`metals.${pal.metal}`)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/55 uppercase">{tl("avoid")}</p>
                      <div className="mt-2 flex gap-2">{pal.avoid.map((c) => swatch(c))}</div>
                    </div>
                  </div>
                ) : freeScreens.includes("palette") ? null : (
                  <LockCard kind="selfscan" gate={gate} title={tl("lockedTitle")} text={tl("lockedText")} className="mt-6" />
                )}
              </div>
            )}

            {SCREENS[step] === "shape" && (
              <div>
                <div className="flex items-center gap-4">
                  <svg viewBox="0 0 100 120" className="h-28 w-24 shrink-0" aria-hidden>
                    {(() => {
                      const xs = res.oval.map((p) => p.x), ys = res.oval.map((p) => p.y);
                      const x0 = Math.min(...xs), y0 = Math.min(...ys), sc = Math.min(80 / (Math.max(...xs) - x0 || 1), 104 / (Math.max(...ys) - y0 || 1));
                      const d = res.oval.map((p, i) => `${i ? "L" : "M"}${(10 + (p.x - x0) * sc).toFixed(1)} ${(8 + (p.y - y0) * sc).toFixed(1)}`).join(" ") + "Z";
                      return <path d={d} fill="rgba(255,255,255,.06)" stroke="var(--app-gold)" strokeWidth="2" className="animate-[hov-fade-in_.8s_both]" />;
                    })()}
                  </svg>
                  <div className="min-w-0">
                    <h2 className="font-display text-[clamp(2rem,8vw,2.8rem)] leading-none">{t(`shape.${res.shape}.name`)}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{t(`shape.${res.shape}.text`)}</p>
                  </div>
                </div>
                {res.mode === "mesh" && (
                  <div className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                    {([["length", res.ratios.length.toFixed(2)], ["jaw", res.ratios.jaw.toFixed(2)], ["forehead", res.ratios.forehead.toFixed(2)], ["symmetry", `${res.symmetry}%`]] as const).map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-black/25 px-2 py-2.5">
                        <p className="font-display text-xl leading-none">{v}</p>
                        <p className="mt-1 text-[11px] leading-tight tracking-[0.08em] text-[color:var(--app-ink)]/55 uppercase">{t(`ratio.${k}`)}</p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {(["neck", "ear", "glass", "hair"] as const).map((k) => (
                    <div key={k} className="rounded-2xl bg-black/25 p-3.5">
                      <p className="text-[11px] tracking-[0.16em] text-[color:var(--app-gold)] uppercase">{t(`advice.${k}`)}</p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[color:var(--app-ink)]/80">{t(`shape.${res.shape}.${k}`)}</p>
                    </div>
                  ))}
                </div>
                {res.mode !== "mesh" && <p className="mt-3 text-[11px] text-[color:var(--app-ink)]/50">{t("shapeQuick")}</p>}
              </div>
            )}

            {SCREENS[step] === "venus" && (
              <div>
                {venus ? (
                  <>
                    <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-gold)] uppercase">{tl("venusKicker", { sign: ts(venus) })}</p>
                    {mine.length ? <div className="mt-3 flex flex-wrap gap-2.5">{mine.map((c) => swatch(c, true))}</div> : null}
                    <p className="mt-3 text-sm leading-relaxed text-[color:var(--app-ink)]/80">{tl(mine.length ? "venusText" : "venusNone", { sign: ts(venus) })}</p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-2xl leading-tight">{t("venus.noneTitle")}</p>
                    <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{t("venus.noneText")}</p>
                    <SiteLink href="/calculator" className={cn(btn, gold, "mt-4")}>{t("venus.calc")}</SiteLink>
                  </>
                )}
                <div className="mt-6 grid gap-2 sm:flex sm:flex-wrap">
                  <Link href="/hovapp/fitting" className={cn(btn, "bg-[color:var(--app-ink)] text-[#0C0B0D]")}>{tl("toFitting")}</Link>
                  {venus && <SiteLink href={`/shop?venus=${venus}`} className={cn(btn, ghost)}>{tl("toShop")}</SiteLink>}
                </div>
              </div>
            )}

            {SCREENS[step] === "card" && (
              <div>
                <div className="mx-auto aspect-[4/5] w-full max-w-xs overflow-hidden rounded-2xl border border-white/15 bg-black/40">
                  {card ? <img src={card} alt={nName} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs text-white/50">…</span>}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => void share()} className={cn(btn, gold, "px-3")}>{shared ? t("card.shared") : t("card.share")}</button>
                  <button type="button" onClick={download} className={cn(btn, ghost, "px-3")}>{t("card.download")}</button>
                  {user && <button type="button" disabled={saved} onClick={() => void save()} className={cn(btn, ghost, "px-3 disabled:opacity-50")}>{saved ? tl("savedOk") : tl("save")}</button>}
                  <button type="button" onClick={again} className={cn(btn, ghost, "px-3", !user && "col-span-1")}>{tl("camAgain")}</button>
                </div>
              </div>
            )}
            </div>
            {lockedNow && <LockCard kind="selfscan" gate={gate} title={tl("lockedTitle")} text={tl("lockedText")} className="relative -mt-28" />}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
            <button type="button" onClick={() => (step ? go(-1) : again())} className={cn(btn, ghost, "h-10 px-4")}>{step ? `← ${t("back")}` : tl("camAgain")}</button>
            {step < SCREENS.length - 1 && <button type="button" onClick={() => go(1)} className={cn(btn, gold, "h-10 px-5")}>{t("next")} →</button>}
          </div>
          <p className="px-5 pb-5 text-[11px] leading-relaxed text-[color:var(--app-ink)]/45">{tl("disclaimer")}</p>
        </section>
      )}
      {stage === "result" && res && gate.open && (
        <DeepReading
          kind="scan"
          className="mt-6"
          data={{ season: res.reading.season, undertone: res.reading.undertone, contrast: res.reading.contrast, skin: res.reading.skin, hair: res.reading.hair, eyes: res.reading.eyes, nuance: res.nuance, gauges: res.gauges, shape: res.shape, lips: res.lips, brows: res.brows, venus: venus ?? null }}
        />
      )}
    </div>
  );
}

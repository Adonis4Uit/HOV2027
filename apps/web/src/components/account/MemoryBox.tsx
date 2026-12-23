"use client";
// 3D idea 46 (22/12, made again in the evening): every reading and every report of the member as a sealed letter in a wooden box.
// The letters stand one behind the other, each a little higher than the one in front. A tap lifts one out, with its seal; the
// plate of the box becomes the button that opens it. Only the letters near the front are drawn, so a hundred weigh like ten.
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type Letter = { id: string; title: string; date: string; href: string; kind: "reading" | "report" };
const PAPER = [["#F6ECD8", "#E2CDA9"], ["#F1E0D6", "#D9B9A8"], ["#ECE7DA", "#CFC5AC"], ["#EFE3EE", "#CDB6CC"], ["#E6ECE8", "#B9C8C0"]] as const;
const SEEN = 6;
const seed = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

function Seal({ lit }: { lit: boolean }) {
  return <span aria-hidden className={cn("absolute top-[54%] left-1/2 z-10 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[47%_53%_50%_50%/52%_48%_52%_48%] bg-[radial-gradient(circle_at_35%_28%,#C8506A,#8C1F38_48%,#571022)] text-[20px] leading-none text-[#FBE3B8] shadow-[0_3px_7px_rgba(40,5,15,.55),inset_0_0_0_3px_rgba(87,16,34,.55),inset_0_2px_3px_rgba(255,200,200,.35)] transition-shadow duration-700", lit && "shadow-[0_0_22px_5px_rgba(255,196,110,.6),inset_0_0_0_3px_rgba(87,16,34,.55),inset_0_2px_3px_rgba(255,200,200,.35)]")}>♀{"\uFE0E"}</span>;
}

export function MemoryBox({ letters }: { letters: Letter[] }) {
  const t = useTranslations("Scenes2.memory");
  const router = useRouter();
  const [kind, setKind] = useState<"all" | Letter["kind"]>("all");
  const [pos, setPos] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  // How the letter moves: 1 it rises straight out of the box, behind the others; 2 it comes forward; 3 it goes up again before it is put back.
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const wait = useRef(0);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const take = (id: string) => { window.clearTimeout(wait.current); setSel(id); setStep(1); wait.current = window.setTimeout(() => setStep(2), 780); };
  const put = () => { window.clearTimeout(wait.current); setStep(3); wait.current = window.setTimeout(() => setSel(null), 620); };
  const both = letters.some((l) => l.kind === "reading") && letters.some((l) => l.kind === "report");
  const list = useMemo(() => (kind === "all" ? letters : letters.filter((l) => l.kind === kind)), [letters, kind]);
  const max = Math.max(0, list.length - 1), at = Math.min(pos, max), cur = list.find((l) => l.id === sel) ?? null;
  const move = (d: number) => { window.clearTimeout(wait.current); setSel(null); setPos(Math.max(0, Math.min(max, at + d))); };
  // A finger moved sideways leafs through the letters.
  const from = useRef<{ x: number; pos: number; went: boolean } | null>(null);
  const BASE = 236, GAP = list.length > 1 ? Math.min(37, 170 / Math.min(SEEN - 1, Math.max(1, max - at))) : 0;
  return (
    <section className="mb-10 overflow-hidden rounded-3xl bg-[radial-gradient(75%_60%_at_50%_38%,#5A3A2A,#1B110D_78%)] text-[#F3E8D6]">
      <div className="px-5 pt-7 text-center">
        <h2 className="font-display text-3xl leading-tight">{t("title")}</h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
        {both && (
          <div role="group" className="mt-4 inline-flex rounded-full border border-[#C9A46A]/45 bg-black/25 p-1">
            {(["all", "reading", "report"] as const).map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setPos(0); setSel(null); }} className={cn("min-h-10 rounded-full px-4 text-[14px] transition-colors", kind === k ? "bg-[#E8C27A] text-[#24130C]" : "text-white/80")}>{t(k)} <span className="opacity-65">{k === "all" ? letters.length : letters.filter((l) => l.kind === k).length}</span></button>)}
          </div>
        )}
      </div>
      <div
        className="relative mx-auto h-[430px] max-w-[540px] touch-pan-y select-none [perspective:1200px]"
        onPointerDown={(e) => { from.current = { x: e.clientX, pos: at, went: false }; }}
        onPointerMove={(e) => { const f = from.current; if (!f || sel || (e.pointerType === "mouse" && !e.buttons)) return; const d = Math.round((f.x - e.clientX) / 46); if (d) f.went = true; if (f.went) setPos(Math.max(0, Math.min(max, f.pos + d))); }}
        onPointerUp={() => window.setTimeout(() => { from.current = null; }, 0)} onPointerCancel={() => { from.current = null; }}
      >
        {/* The inside of the box, behind the letters. */}
        <span aria-hidden className="absolute bottom-[86px] left-1/2 h-[92px] w-[318px] max-w-[88%] -translate-x-1/2 rounded-t-md bg-[linear-gradient(#24120B,#0F0705)] shadow-[inset_0_10px_24px_#000]" />
        <span aria-hidden className={cn("pointer-events-none absolute top-6 left-1/2 h-[300px] w-[420px] max-w-full -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(255,205,120,.5),transparent)] transition-opacity duration-700", cur ? "opacity-100" : "opacity-0")} />
        {list.map((l, i) => {
          const k = i - at, on = l.id === sel;
          if (!on && (k < -1 || k > SEEN)) return null;
          const [a, b] = PAPER[seed(l.id) % PAPER.length]!, tilt = ((seed(l.id) >> 4) % 5) - 2, hid = k < 0 || k >= SEEN;
          const rest = k < 0 ? BASE + 90 : BASE - k * GAP, out = on && step === 2;
          const y = out ? 84 : on ? Math.max(-26, rest - 176) : rest + (cur && k >= 0 ? Math.max(0, Math.min(52, 256 - rest)) : 0);
          return (
            <button
              key={l.id} type="button" tabIndex={hid && !on ? -1 : 0} aria-hidden={hid && !on} aria-pressed={on} aria-label={`${l.title}, ${l.date}`}
              onClick={() => { if (from.current?.went) return; if (on) router.push(l.href); else take(l.id); }}
              className={cn("absolute top-0 left-1/2 -ml-[132px] h-[168px] w-[264px] text-left text-[#3A2418] outline-offset-4 transition-[transform,opacity,filter] duration-[800ms] ease-[cubic-bezier(.45,.05,.25,1)] motion-reduce:transition-none", hid && !on && "pointer-events-none")}
              style={{ zIndex: on && step > 1 ? 40 : 20 - Math.max(-1, k), opacity: hid && !on ? 0 : 1, filter: on ? "brightness(1.06)" : cur ? "brightness(.5) saturate(.8)" : `brightness(${1 - Math.max(0, k) * 0.055})`, transform: out ? `translateY(${y}px) rotate(0deg) scale(1.13)` : `translateY(${y}px) rotate(${tilt * 0.35}deg) scale(${1 - Math.max(0, k) * 0.022})` }}
            >
              {/* The sheet that looks out of the envelope, with its name. */}
              <span className={cn("absolute inset-x-2 top-0 block h-24 rounded-t-md bg-[linear-gradient(#FFFDF6,#F2E7D2)] px-3 pt-2 shadow-[0_-2px_8px_rgba(0,0,0,.3)] transition-transform duration-[900ms] motion-reduce:transition-none", out && "-translate-y-9 delay-300")}>
                <b className={cn("block font-display text-[15px] leading-tight font-medium", on ? "line-clamp-2" : "truncate")}>{l.title}</b>
                <span className={cn("block text-[12px] text-[#7A5B45]", on ? "mt-0.5" : "sr-only")}>{t(l.kind === "reading" ? "one" : "oneReport")} · {l.date}</span>
              </span>
              {/* The envelope: pocket, two side flaps, the lower flap and the wax seal, always there. */}
              <span aria-hidden className="absolute inset-x-0 top-[34px] bottom-0 overflow-hidden rounded-[5px] shadow-[0_10px_22px_-6px_rgba(0,0,0,.65)]" style={{ background: a }}>
                <span className="absolute inset-0 [clip-path:polygon(0_0,52%_55%,0_100%)]" style={{ background: `linear-gradient(90deg, ${a}, ${b})` }} />
                <span className="absolute inset-0 [clip-path:polygon(100%_0,48%_55%,100%_100%)]" style={{ background: `linear-gradient(270deg, ${a}, ${b})` }} />
                <span className="absolute inset-0 [filter:drop-shadow(0_-2px_3px_rgba(80,45,20,.4))]"><span className="absolute inset-0 [clip-path:polygon(0_100%,50%_44%,100%_100%)]" style={{ background: `linear-gradient(${a}, ${b})` }} /></span>
                <Seal lit={out} />
              </span>
            </button>
          );
        })}
        {/* The front of the box. Its plate is the button. */}
        <div className="absolute bottom-0 left-1/2 z-30 h-[112px] w-[356px] max-w-[96%] -translate-x-1/2 rounded-b-2xl border-t-[5px] border-[#D9B36A] bg-[repeating-linear-gradient(91deg,rgba(0,0,0,.14)_0_2px,transparent_2px_9px),linear-gradient(#8A5535,#4A2716)] shadow-[0_26px_44px_rgba(0,0,0,.55),inset_0_10px_18px_rgba(255,205,150,.14)]">
          {[["left-2 top-2"], ["right-2 top-2"], ["left-2 bottom-2"], ["right-2 bottom-2"]].map(([c]) => <span key={c} aria-hidden className={cn("absolute h-5 w-5 rounded-[4px] bg-[linear-gradient(135deg,#FFE9B5,#B98A3F_60%,#7A5420)]", c)} />)}
          <div className="absolute inset-x-9 inset-y-3 flex flex-col items-center justify-center">
            {cur ? (
              <Link href={cur.href} className="relative flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-[linear-gradient(#FFEFC4,#E8BE6C_55%,#C08F3E)] px-5 font-display text-[19px] text-[#2A140B] shadow-[0_0_30px_6px_rgba(255,200,105,.5),inset_0_1px_0_#fff] transition-transform hover:scale-[1.03] active:scale-95 motion-safe:animate-[hov-fade-in_.5s_both]">{t("open")}<span aria-hidden>→</span></Link>
            ) : (
              <button type="button" disabled={!list.length} onClick={() => list[at] && take(list[at]!.id)} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full border-2 border-[#D9B36A] bg-[#2A140B]/85 px-5 text-[15px] text-[#F3DDB0] transition-colors hover:bg-[#3C2012]"><span aria-hidden className="text-lg">♀{"\uFE0E"}</span>{t("take")}</button>
            )}
          </div>
        </div>
      </div>
      <div className="mx-auto flex min-h-[92px] max-w-[540px] items-center justify-center gap-3 px-5 py-5">
        {cur ? <button type="button" onClick={put} className="min-h-12 rounded-full border border-white/30 px-6 text-[15px] hover:border-[#E8C27A]">{t("back")}</button> : list.length > 1 && (
          <>
            <button type="button" disabled={at === 0} onClick={() => move(-1)} aria-label={t("newer")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/30 text-lg disabled:opacity-30">←</button>
            <label className="min-w-0 flex-1 text-center"><span className="block text-[14px] text-white/75" aria-live="polite">{list[at]?.date} · {at + 1} / {list.length}</span>
              <input type="range" min={0} max={max} value={at} onChange={(e) => { setSel(null); setPos(Number(e.target.value)); }} aria-label={t("browse")} className="mt-2 h-6 w-full accent-[#E8C27A]" />
            </label>
            <button type="button" disabled={at >= max} onClick={() => move(1)} aria-label={t("older")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/30 text-lg disabled:opacity-30">→</button>
          </>
        )}
      </div>
    </section>
  );
}

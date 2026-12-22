"use client";
// 3D idea 20 (22/12): the birthday capsule as a gift box. A tap lifts the lid and the pieces rise out of it, turning. CSS 3D only.
import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type GiftPiece = { slug: string; title: string; img?: string | StaticImageData };

export function GiftBox({ pieces, colours, labels: t }: { pieces: GiftPiece[]; colours: string[]; labels: { open: string; close: string; hint: string } }) {
  const [on, setOn] = useState(false);
  const [a, b, c] = [colours[0] ?? "#6E2340", colours[1] ?? "#B4567A", colours[2] ?? "#C9A46A"];
  const n = Math.max(1, pieces.length);
  const face = "absolute left-1/2 top-0 h-[120px] w-[190px] -ml-[95px] [backface-visibility:hidden]";
  return (
    <div className="relative mt-6 overflow-hidden rounded-3xl bg-[radial-gradient(70%_60%_at_50%_75%,#3A1C2C,#0F0A12)] text-[#EDE6DA]">
      <div className="relative mx-auto h-[430px] max-w-[760px] [perspective:1000px] md:h-[470px]">
        {/* The pieces: folded in the box, then on a ring over it. */}
        <ul className={cn("absolute top-[128px] left-1/2 h-0 w-0 [transform-style:preserve-3d]", on && "motion-safe:animate-[hovGiftTurn_26s_linear_infinite]")}>
          {pieces.map((p, i) => (
            <li key={p.slug} className="absolute -top-[62px] -left-[46px] h-[124px] w-[92px] transition-[transform,opacity] duration-[1400ms] ease-[cubic-bezier(.2,.9,.2,1)] motion-reduce:transition-none" style={{ transitionDelay: on ? `${350 + i * 120}ms` : "0ms", opacity: on ? 1 : 0, transform: on ? `rotateY(${(i * 360) / n}deg) translateZ(${n > 1 ? 150 : 0}px)` : "translateY(200px) scale(.25)" }}>
              <Link href={`/shop/${p.slug}`} tabIndex={on ? 0 : -1} aria-label={p.title} className="relative block h-full w-full overflow-hidden rounded-xl border border-[#E3C27E] bg-[#1B141C] shadow-[0_10px_30px_rgba(0,0,0,.5)]">
                {p.img ? <Image src={p.img} alt="" fill sizes="92px" className="object-cover" /> : <span className="grid h-full place-items-center p-2 text-center text-[12px]">{p.title}</span>}
              </Link>
            </li>
          ))}
        </ul>
        <span aria-hidden className={cn("pointer-events-none absolute bottom-[110px] left-1/2 h-56 w-64 -translate-x-1/2 bg-[radial-gradient(50%_60%_at_50%_100%,rgba(255,222,150,.6),transparent)] transition-opacity duration-1000", on ? "opacity-100" : "opacity-0")} />
        <button type="button" onClick={() => setOn((x) => !x)} aria-expanded={on} className="absolute bottom-[52px] left-1/2 h-[150px] w-[210px] -translate-x-1/2 [perspective:900px]" aria-label={on ? t.close : t.open}>
          <span className="absolute inset-x-0 bottom-0 block h-[120px] [transform-style:preserve-3d] [transform:rotateX(-16deg)_rotateY(-28deg)]">
            {[0, 90, 180, 270].map((r) => (
              <span key={r} className={face} style={{ transform: `rotateY(${r}deg) translateZ(95px)`, background: `linear-gradient(90deg, transparent 44%, ${c} 44% 56%, transparent 56%), linear-gradient(${r === 90 ? "#0004,#0004" : "#0000,#0002"}), ${r % 180 ? a : b}` }} />
            ))}
            {/* The lid */}
            <span className={cn("absolute top-0 left-1/2 h-0 w-0 transition-transform duration-1000 ease-[cubic-bezier(.3,1.4,.5,1)] [transform-style:preserve-3d] motion-reduce:transition-none")} style={{ transform: on ? "translate3d(-150px,-20px,-70px) rotateZ(-38deg)" : "none" }}>
              {[0, 90, 180, 270].map((r) => <span key={r} className="absolute -top-[14px] -left-[100px] h-[34px] w-[200px] [backface-visibility:hidden]" style={{ transform: `rotateY(${r}deg) translateZ(100px)`, background: `linear-gradient(90deg, transparent 44%, ${c} 44% 56%, transparent 56%), ${r % 180 ? b : a}` }} />)}
              <span className="absolute -top-[114px] -left-[100px] h-[200px] w-[200px]" style={{ transform: "rotateX(90deg)", background: `linear-gradient(90deg, transparent 44%, ${c} 44% 56%, transparent 56%), linear-gradient(transparent 44%, ${c} 44% 56%, transparent 56%), ${b}` }} />
              {[-1, 1].map((s) => <span key={s} className="absolute -top-[52px] h-[38px] w-[54px] rounded-[50%_50%_10%_50%] border-[9px]" style={{ borderColor: c, left: s < 0 ? -56 : 2, transform: s < 0 ? "rotate(8deg)" : "scaleX(-1) rotate(8deg)" }} />)}
            </span>
          </span>
        </button>
      </div>
      <p className="px-5 pb-5 text-center text-[14px] text-white/75">{on ? t.hint : t.open}</p>
    </div>
  );
}

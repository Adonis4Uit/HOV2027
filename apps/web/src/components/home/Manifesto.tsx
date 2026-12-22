import { SIGNS } from "@hov/astro/zodiac";
import { Fragment } from "react";
import { getTranslations } from "next-intl/server";
import { signNames } from "@/lib/i18n-helpers";
import { getSiteImages } from "@/lib/site-media";
import { VenusCycler } from "./VenusCycler";

/**
 * The house belief, set over a slow aurora and a turning zodiac ring; the words rise one by one,
 * then the twelve Venuses take turns beneath.
 */
export async function Manifesto() {
  const t = await getTranslations("Home.manifesto");
  const tStyle = await getTranslations("Style");
  const { signs } = await signNames();
  const { looks } = await getSiteImages();
  const words = (s: string, cls?: string, start = 0) =>
    s.split(" ").map((w, k) => (
      // The space stays outside the inline-block, or the browser drops it and the words stick together.
      <Fragment key={`${w}-${k}`}>
        <span className={cls} style={{ ["--i" as string]: start + k }}>{w}</span>{" "}
      </Fragment>
    ));
  const l1 = t("line1").split(" ").length;
  const l2 = t("line2").split(" ").length;
  return (
    <section className="relative overflow-hidden">
      {/* Aurora: blurred plum and gold light drifting behind the words */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="hov-aurora absolute -top-1/4 left-[8%] h-[60vmax] w-[60vmax] rounded-full bg-[radial-gradient(circle,rgba(110,35,64,0.18),transparent_62%)]" />
        <div className="hov-aurora absolute top-[10%] right-[-10%] h-[50vmax] w-[50vmax] rounded-full bg-[radial-gradient(circle,rgba(201,164,106,0.22),transparent_62%)] [animation-delay:-9s]" />
        <div className="hov-aurora absolute bottom-[-30%] left-[30%] h-[55vmax] w-[55vmax] rounded-full bg-[radial-gradient(circle,rgba(120,150,200,0.12),transparent_62%)] [animation-delay:-17s]" />
        <svg viewBox="-110 -110 220 220" className="hov-spin-slow absolute top-1/2 left-1/2 h-[min(120vw,1100px)] w-[min(120vw,1100px)] -translate-x-1/2 -translate-y-1/2 text-gold opacity-[0.12]">
          <circle r="104" fill="none" stroke="currentColor" strokeWidth="0.3" />
          <circle r="96" fill="none" stroke="currentColor" strokeWidth="0.2" strokeDasharray="0.5 2" />
          {Array.from({ length: 72 }, (_, k) => {
            const a = (k * 5 * Math.PI) / 180;
            const r1 = k % 6 === 0 ? 92 : 99;
            return <line key={k} x1={+(Math.cos(a) * r1).toFixed(3)} y1={+(Math.sin(a) * r1).toFixed(3)} x2={+(Math.cos(a) * 104).toFixed(3)} y2={+(Math.sin(a) * 104).toFixed(3)} stroke="currentColor" strokeWidth="0.25" />;
          })}
        </svg>
      </div>

      <div className="relative mx-auto max-w-[1440px] hov-x py-28 md:py-40">
        <p className="mx-auto max-w-[22ch] text-center font-display text-[clamp(2.2rem,4.6vw,4.4rem)] leading-[1.08] tracking-[-0.015em]" data-stagger>
          {words(t("line1"), "inline-block")}
          {words(t("line2"), "inline-block italic text-plum dark:text-gold", l1)}
          {words(t("line3"), "inline-block", l1 + l2)}
        </p>
        <p className="hov-reveal mx-auto mt-10 max-w-md text-center text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <VenusCycler
          looks={looks}
          names={signs}
          archetypes={Object.fromEntries(SIGNS.map((s) => [s, tStyle(`${s}.archetype`)]))}
          prefix={t("cyclerPrefix")}
          cta={t("cyclerCta")}
        />
      </div>
    </section>
  );
}

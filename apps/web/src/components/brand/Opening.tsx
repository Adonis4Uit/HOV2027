import type { CSSProperties } from "react";
import { Mark } from "@/components/brand/Logo";
import { OpeningGuard } from "@/components/brand/OpeningGuard";
import { OPEN_WORDS, pick3, type OpenStyle, type Opening as OpeningCfg } from "@/lib/opening";

/**
 * The opening screen, drawn on the server so it covers the page from the very first frame (before, the home showed
 * for a moment and then the black curtain came down on it). A tiny script right after it decides at once:
 * browser → the «web» look on the first page of a visit; installed web app → the «installed» look at each launch.
 * It leaves as soon as the page is ready and the minimum time has passed. Only transform and opacity move.
 */
const GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

// Deterministic stars (same markup on server and client).
const STARS = Array.from({ length: 26 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 97.13 + n * 13.7) + 1) / 2);
  return { x: Math.round(r(1) * 100), y: Math.round(r(2) * 100), s: 1 + Math.round(r(3) * 2), d: Math.round(r(4) * 2600) };
});

const SCRIPT = `(function(){var e=document.getElementById("hov-open");if(!e)return;function off(){e.setAttribute("data-s","off")}try{var mm=window.matchMedia,ins=/HOV(App|Desktop)\\//.test(navigator.userAgent)||mm("(display-mode: standalone)").matches||mm("(display-mode: fullscreen)").matches||mm("(display-mode: minimal-ui)").matches||navigator.standalone===true,st=e.getAttribute(ins?"data-app":"data-web"),rm=mm("(prefers-reduced-motion: reduce)").matches,kd=e.getAttribute("data-k"),k=kd==="site"&&!ins?"hov-intro":"hov-open-"+kd+(ins?"-i":"");if(!st||(rm&&!ins)||sessionStorage.getItem(k)){off();return}sessionStorage.setItem(k,"1");e.setAttribute("data-s",ins?"app":"web");e.setAttribute("data-st",st);var ms=+e.getAttribute(ins?"data-msi":"data-ms")||2400,t0=Date.now(),done=0,run=0;if(ins)e.style.setProperty("--o-ms",ms+"ms");function out(){if(done)return;done=1;if(rm){off();return}e.classList.add("is-out");setTimeout(off,st==="classic"?1050:720)}function play(){if(run||done)return;run=1;e.classList.add("is-run");setTimeout(out,ms);setTimeout(out,ms+2600)}function go(){if(!ins){setTimeout(out,Math.max(0,ms-(Date.now()-t0)));return}requestAnimationFrame(function(){requestAnimationFrame(function(){setTimeout(play,160)})})}if(document.readyState==="complete")go();else addEventListener("load",go,{once:true});if(ins){setTimeout(play,4500);setTimeout(out,ms+14000)}else setTimeout(out,ms+2600)}catch(x){off()}})();`;

function Emblem({ kind, logo }: { kind: "site" | "app"; logo: string }) {
  const mark = logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} alt="" className="op-logo" />
  ) : (
    <Mark inline className="op-svg" />
  );
  if (kind === "app" && !logo)
    return (
      <span className="op-badge">
        <span className="op-badge__gloss" />
        {mark}
        <span className="op-badge__hov">HOV</span>
      </span>
    );
  return <span className="op-mark">{mark}</span>;
}

function Words({ title, tagline }: { title: string; tagline: string }) {
  return (
    <>
      <p className="op-title" aria-hidden>
        {Array.from(title).map((c, i) => (
          <span key={i} style={{ "--i": i } as CSSProperties}>{c === " " ? "\u00A0" : c}</span>
        ))}
      </p>
      {tagline && <p className="op-tag">{tagline}</p>}
    </>
  );
}

function Scene({ style, forWhom, kind, logo, title, tagline }: { style: Exclude<OpenStyle, "none">; forWhom: string; kind: "site" | "app"; logo: string; title: string; tagline: string }) {
  if (style === "classic")
    return (
      <div className="op-scene op-classic" data-for={forWhom}>
        <span className="op-classic__mark">{logo ? <Emblem kind={kind} logo={logo} /> : kind === "app" ? <Emblem kind="app" logo="" /> : <Mark inline className="op-svg" />}</span>
      </div>
    );
  return (
    <div className={`op-scene op-${style}`} data-for={forWhom}>
      {style === "aurora" && (
        <span className="op-aurora" aria-hidden>
          <i /><i /><i />
        </span>
      )}
      {(style === "zodiac" || style === "orbit") && (
        <span className="op-stars" aria-hidden>
          {STARS.map((s, i) => <i key={i} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}ms` }} />)}
        </span>
      )}
      <div className="op-center">
        <div className="op-emblem">
          {style === "orbit" && (
            <>
              <span className="op-ring op-ring--1"><i /></span>
              <span className="op-ring op-ring--2"><i /></span>
              <span className="op-ring op-ring--3"><i /></span>
            </>
          )}
          {style === "zodiac" && (
            <span className="op-wheel" aria-hidden>
              {GLYPHS.map((g, i) => <i key={g} style={{ "--a": `${i * 30}deg` } as CSSProperties}>{g + "\uFE0E"}</i>)}
            </span>
          )}
          {style === "aurora" && <span className="op-glow" aria-hidden />}
          <Emblem kind={kind} logo={logo} />
        </div>
        <Words title={title} tagline={tagline} />
      </div>
      <span className="op-bar" aria-hidden><i /></span>
    </div>
  );
}

export function Opening({ cfg, kind, locale, preview }: { cfg: OpeningCfg; kind: "site" | "app"; locale: string; /** Admin preview: the look to show, no script. */ preview?: "web" | "app" }) {
  const W = OPEN_WORDS[kind];
  const web = preview === "app" ? "none" : cfg.web;
  const inst = preview === "web" ? "none" : cfg.installed;
  if (web === "none" && inst === "none") return null;
  const title = pick3(cfg.title, locale) || W.name;
  const tagline = pick3(cfg.tagline, locale) || W.tagline[locale as keyof typeof W.tagline] || W.tagline.en;
  const looks = new Map<Exclude<OpenStyle, "none">, string[]>();
  if (web !== "none") looks.set(web, ["web"]);
  if (inst !== "none") looks.set(inst, [...(looks.get(inst) ?? []), "app"]);
  const ms = Math.round(cfg.seconds * 1000);
  const msi = Math.round(cfg.secondsApp * 1000);
  const style = { "--o-bg": cfg.bg || W.bg, "--o-cbg": cfg.bg || (kind === "app" ? W.bg : "#0C0B0D"), "--o-acc": cfg.accent || W.accent, "--o-ms": `${ms}ms` } as CSSProperties;
  return (
    <>
      <div
        id={preview ? undefined : "hov-open"}
        className={`hov-open hov-open--${kind}`}
        data-s={preview ?? "wait"}
        data-st={preview ? (preview === "web" ? web : inst) : undefined}
        data-k={kind}
        data-web={web === "none" ? "" : web}
        data-app={inst === "none" ? "" : inst}
        data-ms={ms}
        data-msi={msi}
        style={style}
        aria-hidden
        suppressHydrationWarning
      >
        {[...looks].map(([s, who]) => <Scene key={s} style={s} forWhom={who.join(" ")} kind={kind} logo={cfg.logo} title={title} tagline={tagline} />)}
      </div>
      {!preview && (
        <>
          <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
          <OpeningGuard />
          <noscript><style>{`#hov-open{display:none!important}`}</style></noscript>
        </>
      )}
    </>
  );
}

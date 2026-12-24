"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/Icon";
import { NavIcon } from "@/components/icons/NavIcon";
import type { MMRow, MMSub, MobileMenuCfg } from "@/lib/mobile-menu";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"];
const KEY = "hov-mm-tree";

/**
 * The entries of the phone menu with their sub-menus. Used by the menu itself and by the live preview in the dashboard
 * (there `link` only draws the row, without leaving the page).
 */
export function MenuTree({ rows, cfg, shown, link, onChange, openLabel }: {
  rows: MMRow[]; cfg: MobileMenuCfg; /** The menu is open: entries come in one after the other. */ shown: boolean;
  link: (href: string, className: string, children: ReactNode, style?: React.CSSProperties, tab?: number) => ReactNode;
  onChange?: () => void; openLabel: string;
}) {
  const first = () => Object.fromEntries(rows.filter((r) => r.start && r.children.length).map((r) => [r.id, true]));
  const [open, setOpen] = useState<Record<string, boolean>>(first);
  // With several effects on, each opening takes the next one.
  const [fx, setFx] = useState<Record<string, MMSub>>({});
  const turn = useRef(0);
  const [touched, setTouched] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!cfg.remember) return;
    try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && typeof v === "object") setOpen(v); } catch {}
  }, [cfg.remember]);
  const toggle = (id: string) => {
    const on = !open[id];
    const next = cfg.single ? { [id]: on } : { ...open, [id]: on };
    if (on) setFx((p) => ({ ...p, [id]: cfg.sub[turn.current++ % cfg.sub.length]! }));
    setTouched((p) => ({ ...p, [id]: (p[id] ?? 0) + 1 }));
    setOpen(next);
    if (cfg.remember) try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    window.setTimeout(() => onChange?.(), cfg.subMs + 60);
  };
  // The sub-menus inside a sub-menu: closed at first, one at a time when the menu is set so.
  const [inner, setInner] = useState<Record<string, boolean>>({});
  const flipIn = (id: string) => { setInner((p) => (cfg.single ? { [id]: !p[id] } : { ...p, [id]: !p[id] })); window.setTimeout(() => onChange?.(), cfg.subMs + 60); };
  const arrow = cfg.arrow === "plus" ? <i /> : <svg viewBox="0 0 12 8"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>;
  const face2 = (k: MMRow) => <>{cfg.childIcons && <NavIcon name={k.icon} url={k.iconUrl} className="hov-mt-kic" />}<span className="hov-mt-kt" style={{ fontSize: k.size ? `${k.size}px` : undefined, color: k.color || undefined }}>{k.label}</span></>;
  const box = (r: { icon?: MMRow["icon"]; iconUrl?: string }, k?: number) => (
    <span className="hov-mt-ic" data-shape={cfg.iconShape}>
      <span key={k} data-play={k ? cfg.icon : undefined} className="hov-mt-g"><NavIcon name={r.icon} url={r.iconUrl} className="h-full w-full" /></span>
    </span>
  );
  return (
    <ul className="hov-mt" data-shown={shown || undefined} data-lines={cfg.lines || undefined} data-align={cfg.align}>
      {rows.map((r, i) => {
        const on = !!open[r.id] && r.children.length > 0;
        const own = { fontSize: r.size ? `${r.size}px` : undefined, color: r.color || undefined };
        const face = (
          <>
            {cfg.icons && box(r, touched[r.id])}
            <span className="hov-mt-t" style={own}>{r.label}</span>
            {cfg.numerals && <span className="hov-mt-n">{NUMERALS[i]}</span>}
          </>
        );
        return (
          <li key={r.id} className="hov-mt-li" data-open={on || undefined} style={{ ["--i" as string]: i }}>
            {r.children.length ? (
              <button type="button" className="hov-mt-row" aria-expanded={on} aria-controls={`mmt-${r.id}`} onClick={() => toggle(r.id)}>
                {face}
                <span className="hov-mt-a" data-kind={cfg.arrow} aria-hidden>
                  {arrow}
                </span>
              </button>
            ) : link(r.href, "hov-mt-row", <>{face}<span className="hov-mt-a" data-kind="go" aria-hidden><Icon name="arrow" /></span></>, undefined, shown ? 0 : -1)}
            {r.children.length > 0 && (
              <div id={`mmt-${r.id}`} role="group" aria-label={`${openLabel}: ${r.label}`} className="hov-mt-sub" data-fx={fx[r.id] ?? cfg.sub[0]} inert={!on}>
                <div>
                  <ul data-cols={cfg.columns}>
                    {r.children.map((k, j) => {
                      const id = `${r.id}/${k.id}`, up = on && !!inner[id];
                      if (!k.children.length) return <li key={k.id} style={{ ["--j" as string]: j }}>{link(k.href, "hov-mt-kid", face2(k), undefined, shown && on ? 0 : -1)}</li>;
                      return (
                        <li key={k.id} className="hov-mt-grp" data-open={up || undefined} style={{ ["--j" as string]: j }}>
                          <button type="button" className="hov-mt-kid hov-mt-head" aria-expanded={up} aria-controls={`mmt-${r.id}-${k.id}`} tabIndex={shown && on ? 0 : -1} onClick={() => flipIn(id)}>{face2(k)}<span className="hov-mt-a" data-kind={cfg.arrow} aria-hidden>{arrow}</span></button>
                          <div id={`mmt-${r.id}-${k.id}`} role="group" aria-label={`${openLabel}: ${k.label}`} className="hov-mt-in" inert={!up}><div><ul className="hov-mt-deep">{k.children.map((g, n) => <li key={g.id} style={{ ["--j" as string]: n }}>{link(g.href, "hov-mt-kid", face2(g), undefined, shown && up ? 0 : -1)}</li>)}</ul></div></div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

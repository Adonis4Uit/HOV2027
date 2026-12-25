"use client";
import { useEffect } from "react";

const SUB = ".hov-hd-sub";
/**
 * The panels of the computer menu open with the mouse over them or with the keyboard (styles in SiteHeader). Here is the rest:
 *  - a page chosen from the menu closes its panel at once: it opens again when the mouse goes away and comes back;
 *  - on a touch screen the first tap opens the panel, the second one goes to the page, a tap outside closes;
 *  - Escape closes.
 */
export function MenuPanels() {
  useEffect(() => {
    const all = (sel: string) => document.querySelectorAll<HTMLElement>(sel);
    const subOf = (t: EventTarget | null) => (t as Element | null)?.closest?.<HTMLElement>(SUB) ?? null;
    const closeTaps = (but?: HTMLElement | null) => all(`${SUB}[data-open]`).forEach((s) => { if (s !== but) s.removeAttribute("data-open"); });
    /** Closed even with the mouse still on it; the link that was clicked gives the focus back. */
    const shut = (s: HTMLElement, byMouse: boolean) => {
      s.removeAttribute("data-open"); s.setAttribute("data-shut", "");
      const a = document.activeElement as HTMLElement | null;
      if (byMouse && a && s.contains(a)) a.blur();
    };
    let tap = false;
    const down = (e: PointerEvent) => {
      const s = subOf(e.target), a = (e.target as Element | null)?.closest?.("a");
      closeTaps(s);
      all(`${SUB} > a[data-nopage]`).forEach((x) => x.removeAttribute("data-nopage"));
      tap = e.pointerType === "touch";
      // data-nopage: this tap opens the panel, so the curtain of the page change (NavMotion) must not start.
      if (tap && s && a?.parentElement === s && !s.hasAttribute("data-open")) a.setAttribute("data-nopage", "");
    };
    // A closed panel lets the mouse through, so its place is measured: were it opened again there, it would be back over the page just chosen.
    // It opens again when the mouse is out of it, or comes back to the entry after leaving it.
    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const here = subOf(e.target), { clientX: x, clientY: y } = e;
      all(`${SUB}[data-shut]`).forEach((s) => {
        const r = s.querySelector(":scope > .hov-hd-mega > *, :scope > .hov-hd-drop")?.getBoundingClientRect();
        if (here === s) { if (s.dataset.shut === "left") s.removeAttribute("data-shut"); }
        else if (r && x >= r.left && x <= r.right && y >= 0 && y <= r.bottom) s.dataset.shut = "left";
        else s.removeAttribute("data-shut");
      });
    };
    const click = (e: MouseEvent) => {
      const s = subOf(e.target), a = (e.target as Element | null)?.closest?.("a");
      if (!s || !a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (tap && a.hasAttribute("data-nopage")) { tap = false; a.removeAttribute("data-nopage"); e.preventDefault(); e.stopImmediatePropagation(); s.removeAttribute("data-shut"); s.setAttribute("data-open", ""); return; }
      // The curtain of a page change holds the first click and gives it back: closing now is right for both.
      tap = false; shut(s, e.detail > 0);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      closeTaps(); all(SUB).forEach((s) => { if (s.matches(":hover") || s.contains(document.activeElement)) shut(s, true); });
    };
    const out = (e: FocusEvent) => { const s = subOf(e.target); if (s && !s.contains(e.relatedTarget as Node | null) && !s.matches(":hover")) s.removeAttribute("data-shut"); };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", over, { passive: true });
    window.addEventListener("click", click, true);
    window.addEventListener("keydown", key);
    window.addEventListener("focusout", out);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", over);
      window.removeEventListener("click", click, true);
      window.removeEventListener("keydown", key);
      window.removeEventListener("focusout", out);
    };
  }, []);
  return null;
}

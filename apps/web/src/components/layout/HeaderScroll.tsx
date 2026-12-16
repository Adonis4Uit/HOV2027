"use client";
import { useEffect } from "react";

/** Marks the header once the page is scrolled, for the shadow and the smaller logo chosen in Admin › Menus. */
export function HeaderScroll() {
  useEffect(() => {
    const h = document.getElementById("hov-header");
    if (!h) return;
    let on = false;
    const f = () => {
      const s = window.scrollY > 8;
      if (s === on) return;
      on = s;
      if (s) h.setAttribute("data-scrolled", "");
      else h.removeAttribute("data-scrolled");
    };
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return null;
}

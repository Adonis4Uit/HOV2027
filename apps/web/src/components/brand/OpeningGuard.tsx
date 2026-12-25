"use client";

import { useLayoutEffect } from "react";

/** When the browser draws the page by itself (a «not found» page), the tiny script of the opening never runs and its
    curtain stayed down for four seconds. If nobody decided for it, it goes away before the first frame. */
export function OpeningGuard() {
  useLayoutEffect(() => {
    const e = document.getElementById("hov-open");
    if (e?.getAttribute("data-s") === "wait") e.setAttribute("data-s", "off");
  }, []);
  return null;
}

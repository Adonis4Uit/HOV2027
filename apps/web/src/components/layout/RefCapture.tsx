"use client";
import { useEffect } from "react";

/** Keeps a code from a shared link (?ref=CODE or ?code=CODE) for the checkout, in this browser. */
export function RefCapture() {
  useEffect(() => {
    try {
      const q = new URLSearchParams(location.search);
      const c = (q.get("ref") ?? q.get("code") ?? "").toUpperCase();
      if (/^[A-Z0-9-]{3,32}$/.test(c)) localStorage.setItem("hov.code", c);
    } catch {
      /* storage blocked */
    }
  }, []);
  return null;
}

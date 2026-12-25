"use client";
/**
 * The visitor's cookie choice, on the device (cookie `hov_consent`, see lib/legal). Nothing optional is saved
 * or loaded before a yes; a choice made for an older version of the banner counts as no choice.
 */
import { useSyncExternalStore } from "react";
import { CONSENT_COOKIE, consentValue, parseConsent, type ConsentState, type OptionalCat } from "./legal";

const KEY: Record<OptionalCat, "p" | "a" | "e" | "m"> = { preferences: "p", analytics: "a", external: "e", marketing: "m" };
let version = 1;
let active = true;
let snap = "";
const subs = new Set<() => void>();
const emit = () => { snap = read(); subs.forEach((f) => f()); };
function read() {
  if (typeof document === "undefined") return "";
  const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${CONSENT_COOKIE}=([^;]+)`));
  return m ? decodeURIComponent(m[1]!) : "";
}

/** Called once by the banner with the settings: version and whether the banner is on at all. */
export function initConsent(v: number, on: boolean) {
  version = v; active = on; emit();
}
export function currentConsent(): ConsentState | null {
  const c = parseConsent(read());
  return c && c.v === version ? c : null;
}
/** True only after a yes for this category (and never while the banner is switched off). */
export function hasConsent(cat: OptionalCat): boolean {
  if (!active) return false;
  const c = currentConsent();
  return !!c && c[KEY[cat]];
}
export function newConsentId() {
  const a = new Uint8Array(9); crypto.getRandomValues(a);
  return Array.from(a, (b) => (b % 36).toString(36)).join("") + Date.now().toString(36).slice(-4);
}
/** Save the choice. Withdrawn categories have their files deleted at once. */
export function saveConsent(choice: Record<OptionalCat, boolean>, months: number): ConsentState {
  const old = parseConsent(read());
  const c: ConsentState = { v: version, p: choice.preferences, a: choice.analytics, e: choice.external, m: choice.marketing, id: old?.id ?? newConsentId(), ts: Math.floor(Date.now() / 1000) };
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(consentValue(c))}; Path=/; Max-Age=${Math.round(months * 30.44 * 86400)}; SameSite=Lax${secure}`;
  const kill = (n: string) => { document.cookie = `${n}=; Path=/; Max-Age=0; SameSite=Lax`; };
  if (!c.a) { kill("hov_ab"); try { localStorage.removeItem("hov.seen"); sessionStorage.removeItem("hov.seen"); localStorage.removeItem("hov.from"); } catch {} }
  if (!c.p) { kill("hov_cc"); try { localStorage.removeItem("hov.visit"); localStorage.removeItem("hov.trail"); } catch {} }
  emit();
  window.dispatchEvent(new CustomEvent("hov:consent", { detail: c }));
  return c;
}
export const openCookieSettings = () => window.dispatchEvent(new Event("hov:cookie-settings"));

/** React: re-renders when the choice changes. */
export function useConsent(cat: OptionalCat): boolean {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => snap, () => "");
  return typeof window !== "undefined" && hasConsent(cat);
}

"use client";
import { nativeShell } from "./native";
import { supabaseBrowser } from "./supabase/client";

/**
 * Notifications on the phone, also with the site closed (N45). Four cases:
 * - `web`     the browser can receive them (Android, computers, the iPhone app added to the Home Screen);
 * - `native`  the Android «HOV Venus App» 1.0.3 or newer: the phone itself rings at the hour of each reminder;
 * - `iphone`  Safari on the iPhone or iPad, not installed: Apple gives them only to the app on the Home Screen;
 * - `update`  the Android app before 1.0.3; `none` no way here (computer app, private windows, old browsers).
 * The addresses of the devices live in `push_devices`; the messages leave from supabase/functions/hov-push.
 */
export type PushWay = "web" | "native" | "iphone" | "update" | "none";
export type Device = { id: string; endpoint: string; name: string; everything: boolean; last_ok: string | null; created_at: string };

type LocalPlugin = {
  checkPermissions: () => Promise<{ display: string }>;
  requestPermissions: () => Promise<{ display: string }>;
  getPending: () => Promise<{ notifications: { id: number }[] }>;
  cancel: (o: { notifications: { id: number }[] }) => Promise<void>;
  schedule: (o: { notifications: Record<string, unknown>[] }) => Promise<unknown>;
  createChannel?: (o: Record<string, unknown>) => Promise<void>;
  addListener: (e: string, f: (x: { notification?: { extra?: { href?: string } } }) => void) => Promise<{ remove: () => void }>;
};
export const localPlugin = () => (window as Window & { Capacitor?: { Plugins?: { LocalNotifications?: LocalPlugin } } }).Capacitor?.Plugins?.LocalNotifications ?? null;

/** Kept on this device while the notifications are on: whose they are and the day of the last check. Necessary storage (she asked for it). */
const KEY = "hov.push";
type Kept = { u: string; at: string; all?: boolean };
export const readKept = (): Kept | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; } };
export const writeKept = (k: Kept | null) => { try { if (k) localStorage.setItem(KEY, JSON.stringify(k)); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } window.dispatchEvent(new Event("hov:push")); };

export function pushWay(): PushWay {
  if (typeof window === "undefined") return "none";
  const shell = nativeShell();
  if (shell === "android") return localPlugin() ? "native" : "update";
  if (shell === "desktop") return "none";
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "web";
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return ios ? "iphone" : "none";
}

const b64 = (b: ArrayBuffer | null) => (b ? btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "");
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** «Chrome · Android»: how she recognises the device in her list. */
export function deviceName() {
  const s = navigator.userAgent;
  const b = /Edg/.test(s) ? "Edge" : /SamsungBrowser/.test(s) ? "Samsung Internet" : /OPR|Opera/.test(s) ? "Opera" : /Firefox|FxiOS/.test(s) ? "Firefox" : /Chrome|CriOS/.test(s) ? "Chrome" : "Safari";
  const o = /iPhone/.test(s) ? "iPhone" : /iPad/.test(s) || (/Macintosh/.test(s) && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(s) ? "Android" : /Windows/.test(s) ? "Windows" : /Mac/.test(s) ? "Mac" : /CrOS/.test(s) ? "Chromebook" : "Linux";
  return `${b} · ${o}`;
}

/** The worker of the site, waiting for it at most eight seconds (the first visit registers it only once the page is loaded). */
async function worker(): Promise<ServiceWorkerRegistration | null> {
  try { if (!(await navigator.serviceWorker.getRegistration())) await navigator.serviceWorker.register("/sw.js"); } catch { return null; }
  return Promise.race([navigator.serviceWorker.ready, new Promise<null>((ok) => setTimeout(() => ok(null), 8000))]);
}

export type PushError = "denied" | "auth" | "net" | "blocked";
/** Is this device on? `denied` = she (or the browser) refused, only the settings of the browser can change it. */
export async function pushState(): Promise<"on" | "off" | "denied"> {
  const way = pushWay();
  if (way === "native") {
    const p = await localPlugin()!.checkPermissions().catch(() => ({ display: "prompt" }));
    return p.display === "denied" ? "denied" : p.display === "granted" && readKept() ? "on" : "off";
  }
  if (way !== "web") return "off";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted" || !readKept()) return "off";
  const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
  return (await reg?.pushManager.getSubscription().catch(() => null)) ? "on" : "off";
}

/** Switches this device on. Call it from a touch: the browser asks for the permission. `all` = also orders, messages and news. */
export async function pushOn(user: string, locale: string, all?: boolean): Promise<PushError | null> {
  const way = pushWay(), today = new Date().toISOString().slice(0, 10);
  if (way === "native") {
    const p = await localPlugin()!.requestPermissions().catch(() => ({ display: "denied" }));
    if (p.display !== "granted") return "denied";
    writeKept({ u: user, at: today });
    return null;
  }
  if (way !== "web") return "blocked";
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  const reg = await worker();
  if (!reg) return "blocked";
  const sb = supabaseBrowser();
  const { data, error } = await sb.functions.invoke("hov-push", { method: "GET" });
  const key = (data as { key?: string } | null)?.key;
  if (error || !key) return "net";
  try {
    let sub = await reg.pushManager.getSubscription();
    // Another key (the house made a new pair): the old address would never ring again.
    if (sub && b64(sub.options.applicationServerKey) !== key) { await sub.unsubscribe(); sub = null; }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
    const { error: e } = await sb.rpc("push_on" as never, { p_endpoint: sub.endpoint, p_p256dh: b64(sub.getKey("p256dh")), p_auth: b64(sub.getKey("auth")), p_name: deviceName(), p_locale: locale, p_everything: all ?? null } as never);
    if (e) return e.message.includes("auth") ? "auth" : "net";
  } catch (e) {
    return (e as Error).name === "NotAllowedError" ? "denied" : "blocked";
  }
  writeKept({ u: user, at: today, all });
  return null;
}

/** Switches this device off and forgets its address. */
export async function pushOff(): Promise<void> {
  writeKept(null);
  if (pushWay() === "native") { await clearNative(); return; }
  try {
    const reg = await navigator.serviceWorker.getRegistration(), sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await supabaseBrowser().from("push_devices" as never).delete().eq("endpoint", sub.endpoint);
    await sub.unsubscribe();
  } catch { /* already off */ }
}

/** The address of this device, to recognise it in the list. */
export async function thisEndpoint(): Promise<string | null> {
  try { return (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription())?.endpoint ?? null; } catch { return null; }
}

/** One notification on her own devices. */
export async function pushTest(card: boolean): Promise<"ok" | "wait" | "err"> {
  const { data, error } = await supabaseBrowser().functions.invoke("hov-push", { body: { op: "test", card } });
  if (error) return (error as { context?: { status?: number } }).context?.status === 429 ? "wait" : "err";
  return (data as { ok?: boolean } | null)?.ok ? "ok" : "err";
}

export async function clearNative() {
  const p = localPlugin();
  if (!p) return;
  try { const { notifications } = await p.getPending(); if (notifications.length) await p.cancel({ notifications: notifications.map((n) => ({ id: n.id })) }); } catch { /* nothing planned */ }
}

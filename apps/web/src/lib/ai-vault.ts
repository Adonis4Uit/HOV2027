"use client";
/**
 * Private vault of the AI studios. Private images live in the Storage bucket `ai-private` (not public) and are listed
 * only by the Edge Function hov-ai, for the owners of the vault (table ai_vault) and after the vault password.
 * «Private mode» (the lock switch next to the Create buttons): while it is on, every image created, uploaded, edited
 * or enlarged goes straight to the vault (ai-client and ai-library add `private` + the password to those calls).
 * The password is kept in memory only (asked again after a reload). Also: the gate password of AI Venus Studio.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";

export type VaultImg = { id: string; url: string; path: string; prompt?: string; model?: string; provider?: string; params?: Record<string, unknown>; width?: number | null; height?: number | null; favorite?: boolean; nsfw?: boolean; album?: string; kind?: string; source?: string | null; tags?: string[]; cost_usd?: number | null; est_usd?: number | null; at?: string; private: true };
type State = { owner: boolean | null; /** Both private (image and prompt). */ on: boolean; /** Images go to the vault. */ img?: boolean; /** Prompts are saved as private. */ prm?: boolean; unlocked: boolean; /** The owner of the house: only she gives access and changes the passwords. */ primary?: boolean };

let ST: State = { owner: null, on: false, unlocked: false };
let PW = "";
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { ST = { ...ST, ...p }; subs.forEach((f) => f()); };
const SERVER: State = { owner: null, on: false, unlocked: false };
export const useVault = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => ST, () => SERVER);

async function fn<T>(body: Record<string, unknown>, ms = 60_000): Promise<T | { ok: false; error: string }> {
  const ctl = new AbortController();
  const tm = window.setTimeout(() => ctl.abort(), ms);
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const tok = data.session?.access_token;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-ai`, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify(body) });
    return ((await r.json().catch(() => null)) ?? { ok: false, error: `http${r.status}` }) as T;
  } catch {
    return { ok: false, error: "net" };
  } finally {
    window.clearTimeout(tm);
  }
}

/** Is this account an owner of the vault? (asked once) */
let infoP: Promise<boolean> | null = null;
export function vaultInfo(): Promise<boolean> {
  infoP ??= fn<{ ok: boolean; owner?: boolean; primary?: boolean }>({ op: "vaultInfo" }, 20_000).then((r) => { const o = !!("owner" in r && r.owner); set({ owner: o, primary: !!("primary" in r && r.primary) }); return o; });
  return infoP;
}

/** Tries a password; on success the vault stays unlocked until the page is closed or locked by hand. */
export async function vaultUnlock(password: string): Promise<{ ok: boolean; error?: string }> {
  const r = await fn<{ ok: boolean; error?: string }>({ op: "vaultCheck", password }, 20_000);
  if (r.ok) { PW = password; set({ unlocked: true }); }
  return r;
}
export function vaultLock() { PW = ""; set({ unlocked: false, on: false, img: false, prm: !!ST.prm }); sync(); }

/** «Private» = image AND prompt; the two halves can also be switched on alone. `on` is true only when both are. */
const sync = () => set({ on: !!ST.img && !!ST.prm });
/** True while created images go to the vault (private image mode, vault unlocked). */
export const vaultOn = () => !!ST.img && !!PW;
/** True while the prompts used now are saved as private (prompt vault: only the author and the super admin see them). */
export const promptPrivOn = () => !!ST.prm;

/** Opens the password dialog (VaultHost) when the vault is locked. Resolves true once unlocked. */
export const VAULT_EVENT = "hov:vault-ask";
export function vaultEnsure(): Promise<boolean> {
  if (ST.unlocked && PW) return Promise.resolve(true);
  return new Promise((resolve) => window.dispatchEvent(new CustomEvent(VAULT_EVENT, { detail: { resolve } })));
}
/** Private mode on/off (asks the password when switching on). */
export async function vaultMode(on: boolean) {
  if (!on) { set({ img: false, prm: false }); sync(); return false; }
  if (!(await vaultEnsure())) return false;
  set({ img: true, prm: true }); sync();
  return true;
}
/** Only the image private (asks the vault password when switching on). */
export async function vaultImgMode(on: boolean) {
  if (on && !(await vaultEnsure())) return false;
  set({ img: on }); sync();
  return on;
}
/** Only the prompt private (no password: private prompts are protected by the database rules). */
export function vaultPromptMode(on: boolean) { set({ prm: on }); sync(); return on; }

/** Added by ai-client / ai-library to the calls that save an image, while private mode is on. */
const SAVE_OPS = new Set(["image", "upload", "saveImage", "upscale"]);
export function vaultExtra(body: unknown): Record<string, unknown> {
  const op = (body as { op?: string } | null)?.op ?? "";
  return ST.img && PW && SAVE_OPS.has(op) ? { private: true, password: PW } : {};
}

const withPw = async <T,>(body: Record<string, unknown>, ms?: number) => ((await vaultEnsure()) ? fn<T>({ ...body, password: PW }, ms) : ({ ok: false, error: "password" } as { ok: false; error: string }));
export const vaultList = (o: { q?: string; album?: string; fav?: boolean; kind?: string; source?: string } = {}) => withPw<{ ok: boolean; images?: VaultImg[]; error?: string }>({ op: "vaultList", ...o });
/** Moves a public image of the library into the vault. */
export const vaultAdd = (id: string) => withPw<{ ok: boolean; url?: string; error?: string }>({ op: "vaultAdd", id }, 120_000);
/** Moves a private image back to the shared library. */
export const vaultPublic = (id: string) => withPw<{ ok: boolean; url?: string; error?: string }>({ op: "vaultPublic", id }, 120_000);
/** Where the vault lives, and copying it between Supabase and the site server (password given by the File manager). */
export type VaultStore = { ok: boolean; server?: number; supabase?: number; backups?: number; moved?: number; left?: number; errors?: string[]; error?: string };
export const vaultStoreOp = (op: "vaultStore" | "vaultToServer" | "vaultToSupabase", password: string) => fn<VaultStore>({ op, password }, 180_000) as Promise<VaultStore>;
export const vaultDelete = (id: string) => withPw<{ ok: boolean; error?: string }>({ op: "vaultDelete", id });
export const vaultUpdate = (id: string, patch: { favorite?: boolean; album?: string; tags?: string[] }) => withPw<{ ok: boolean }>({ op: "vaultUpdate", id, ...patch });
export const vaultPass = (which: "vault" | "gate", next: string) => withPw<{ ok: boolean; error?: string }>({ op: "vaultPass", which, next }).then((r) => { if (r.ok && which === "vault") PW = next; return r; });
export const vaultOwners = (owners?: string[]) => withPw<{ ok: boolean; owners?: string[]; error?: string }>(owners ? { op: "vaultOwners", owners } : { op: "vaultCheck" });

/** Gate of AI Venus Studio: asked once per browser session when the switch is on. */
const GATE_KEY = "hov.ai.gate";
export const gatePassed = () => { try { return sessionStorage.getItem(GATE_KEY) === "1"; } catch { return false; } };
export async function gateTry(password: string): Promise<{ ok: boolean; error?: string }> {
  const r = await fn<{ ok: boolean; error?: string }>({ op: "gate", password }, 20_000);
  if (r.ok) { try { sessionStorage.setItem(GATE_KEY, "1"); } catch { /* private browsing */ } }
  return r;
}

/**
 * Master options: may this account use the private mode? The super admin always may; the others only if
 * «Private mode for the other admins» is on (default on). Read once per page.
 */
let PRIV: Promise<boolean> | null = null;
export function privAllowed(): Promise<boolean> {
  if (!PRIV)
    PRIV = (async () => {
      try {
        const sb = supabaseBrowser();
        const [{ data: m }, { data: u }] = await Promise.all([sb.from("site_settings").select("value").eq("key", "master").maybeSingle(), sb.auth.getUser()]);
        if ((m?.value as { priv?: boolean } | null)?.priv !== false) return true;
        if (!u.user) return false;
        const { data: pr } = await sb.from("profiles").select("super").eq("id", u.user.id).maybeSingle();
        return !!(pr as { super?: boolean } | null)?.super;
      } catch {
        return true;
      }
    })();
  return PRIV;
}
export function usePrivAllowed(): boolean {
  const [ok, setOk] = useState(true);
  useEffect(() => {
    void privAllowed().then(setOk);
  }, []);
  return ok;
}

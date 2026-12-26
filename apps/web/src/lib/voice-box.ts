"use client";
// Voices a visitor records for herself: they stay in this browser (IndexedDB), never sent anywhere.
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open("hov-voice", 1); r.onupgradeneeded = () => r.result.createObjectStore("v"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T | null> => { try { const db = await open(); return await new Promise<T | null>((ok, no) => { const r = f(db.transaction("v", mode).objectStore("v")); r.onsuccess = () => { ok((r.result as T) ?? null); db.close(); }; r.onerror = () => { no(r.error); db.close(); }; }); } catch { return null; } };
export const voiceGet = (k: string) => run<Blob>("readonly", (s) => s.get(k));
export const voicePut = async (k: string, b: Blob) => (await run<string>("readwrite", (s) => s.put(b, k))) !== null;
export const voiceDrop = (k: string) => run("readwrite", (s) => s.delete(k));
export const voiceKeys = async () => (await run<string[]>("readonly", (s) => s.getAllKeys())) ?? [];
const TYPES = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"];
export const canRecord = () => typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia && "indexedDB" in window;
/** Starts recording; `end` gets the voice when it is stopped (or after `max` seconds). Throws when the microphone is refused. */
export async function record(max: number, tick: (s: number) => void, end: (b: Blob) => void) {
  const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }), type = TYPES.find((x) => MediaRecorder.isTypeSupported?.(x)), r = new MediaRecorder(st, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 64_000 }), bits: Blob[] = [], t0 = Date.now();
  const every = window.setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); tick(s); if (s >= max && r.state !== "inactive") r.stop(); }, 250);
  r.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
  r.onstop = () => { window.clearInterval(every); st.getTracks().forEach((x) => x.stop()); end(new Blob(bits, { type: (r.mimeType || type || "audio/webm").split(";")[0] })); };
  r.start(500);
  return () => { if (r.state !== "inactive") r.stop(); };
}

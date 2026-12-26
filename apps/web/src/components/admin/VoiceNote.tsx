"use client";
/** E21: up to two minutes of voice with a written reading. Recorded here (computer or phone) or taken from a file; listened to, made again, then sent to the private bucket `reading-voice`. */
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { clock, VoicePlayer } from "@/components/readings/VoicePlayer";
import { setReadingVoice } from "@/lib/actions/admin";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary } from "./ui";

export const VOICE_MAX = 120;
const T = {
  pl: { title: "Dwie minuty głosu", lead: "Krótka wiadomość nagrana Twoim głosem. Klientka usłyszy ją na stronie czytania, przed tekstem.", rec: "Nagraj", stop: "Zatrzymaj", again: "Nagraj od nowa", file: "Wybierz plik", keep: "Dołącz do czytania", keeping: "Wysyłam…", kept: "Wiadomość dołączona", del: "Usuń wiadomość", sure: "Usunąć wiadomość głosową z tego czytania?", gone: "Wiadomość usunięta", left: "zostało", noMic: "Mikrofon nie jest dostępny. Pozwól na niego w ustawieniach przeglądarki albo wybierz plik.", long: "To nagranie trwa ponad dwie minuty.", big: "Plik jest za duży (najwyżej 15 MB) albo to nie jest dźwięk.", bad: "Nie udało się. Spróbuj jeszcze raz.", drop: "Odrzuć" },
  en: { title: "Two minutes of voice", lead: "A short message in your own voice. The client hears it on the page of the reading, before the text.", rec: "Record", stop: "Stop", again: "Record again", file: "Choose a file", keep: "Add to the reading", keeping: "Sending…", kept: "Message added", del: "Delete the message", sure: "Delete the voice message of this reading?", gone: "Message deleted", left: "left", noMic: "The microphone is not available. Allow it in the browser settings, or choose a file.", long: "This recording is longer than two minutes.", big: "The file is too large (15 MB at most), or it is not a sound.", bad: "It didn't work. Try again.", drop: "Discard" },
  it: { title: "Due minuti di voce", lead: "Un breve messaggio con la tua voce. La cliente lo ascolta nella pagina della lettura, prima del testo.", rec: "Registra", stop: "Ferma", again: "Registra di nuovo", file: "Scegli un file", keep: "Aggiungi alla lettura", keeping: "Invio…", kept: "Messaggio aggiunto", del: "Elimina il messaggio", sure: "Eliminare il messaggio vocale di questa lettura?", gone: "Messaggio eliminato", left: "rimasti", noMic: "Il microfono non è disponibile. Permettilo nelle impostazioni del browser, oppure scegli un file.", long: "Questa registrazione dura più di due minuti.", big: "Il file è troppo grande (massimo 15 MB) o non è un audio.", bad: "Non ha funzionato. Riprova.", drop: "Scarta" },
};
// MP4 first: it plays everywhere, also on an iPhone.
const TYPES = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"];
const EXT: Record<string, string> = { "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/webm": "webm", "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/aac": "aac", "audio/wav": "wav" };
const plain = (t: string) => { const x = t.split(";")[0]!.trim().toLowerCase(); return x === "audio/mp3" ? "audio/mpeg" : x === "audio/m4a" ? "audio/x-m4a" : x === "audio/x-wav" || x === "audio/wave" ? "audio/wav" : x; };
async function length(f: Blob) {
  const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext, c = new C();
  try { return (await c.decodeAudioData(await f.arrayBuffer())).duration; } finally { void c.close(); }
}

export function VoiceNote({ id, path, secs }: { id: string; path?: string | null; secs?: number | null }) {
  const t = T[adminLang(useLocale())], toast = useToast(), [have, setHave] = useState(path ? { path, secs: secs ?? 1 } : null), [rec, setRec] = useState<MediaRecorder | null>(null), [n, setN] = useState(0), [take, setTake] = useState<{ blob: Blob; url: string; secs: number } | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), file = useRef<HTMLInputElement>(null), level = useRef<HTMLSpanElement>(null);
  useEffect(() => () => { if (take) URL.revokeObjectURL(take.url); }, [take]);
  // Leaving the page: the microphone goes off.
  useEffect(() => () => { if (rec && rec.state !== "inactive") rec.stop(); }, [rec]);
  const start = async () => {
    setErr("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setErr(t.noMic); return; }
    let st: MediaStream; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { setErr(t.noMic); return; }
    const type = TYPES.find((x) => MediaRecorder.isTypeSupported?.(x)), r = new MediaRecorder(st, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 96_000 }), bits: Blob[] = [], t0 = Date.now(), ac = new AudioContext(), an = ac.createAnalyser(), d = new Uint8Array(256); let frame = 0;
    an.fftSize = 512; ac.createMediaStreamSource(st).connect(an);
    const tick = () => { an.getByteTimeDomainData(d); let top = 0; for (const v of d) top = Math.max(top, Math.abs(v - 128)); if (level.current) level.current.style.transform = `scaleX(${Math.min(1, top / 70)})`; frame = requestAnimationFrame(tick); }; tick();
    const every = window.setInterval(() => { const s = (Date.now() - t0) / 1000; setN(s); if (s >= VOICE_MAX && r.state !== "inactive") r.stop(); }, 200);
    r.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
    r.onstop = () => { window.clearInterval(every); cancelAnimationFrame(frame); void ac.close(); st.getTracks().forEach((x) => x.stop()); setRec(null); const s = Math.min(VOICE_MAX, Math.max(1, Math.round((Date.now() - t0) / 1000))), blob = new Blob(bits, { type: plain(r.mimeType || type || "audio/webm") }); if (blob.size > 800) setTake({ blob, url: URL.createObjectURL(blob), secs: s }); };
    setN(0); setTake(null); r.start(1000); setRec(r);
  };
  const pick = async (f?: File) => {
    setErr(""); if (!f) return;
    const type = plain(f.type || (/\.m4a$/i.test(f.name) ? "audio/x-m4a" : "")); if (!EXT[type] || f.size > 15_000_000) { setErr(t.big); return; }
    let s: number; try { s = await length(f); } catch { setErr(t.big); return; }
    if (s > VOICE_MAX + 2) { setErr(t.long); return; }
    const blob = f.slice(0, f.size, type); setTake({ blob, url: URL.createObjectURL(blob), secs: Math.max(1, Math.round(s)) });
  };
  const keep = async () => {
    if (!take) return; setBusy(true); setErr("");
    const db = supabaseBrowser().storage.from("reading-voice"), to = `${id}/${crypto.randomUUID()}.${EXT[take.blob.type] ?? "webm"}`, up = await db.upload(to, take.blob, { contentType: take.blob.type }), ok = !up.error && (await setReadingVoice(id, to, take.secs)).ok;
    if (ok) { if (have) void db.remove([have.path]); setHave({ path: to, secs: take.secs }); setTake(null); toast(t.kept, "ok"); } else { if (!up.error) void db.remove([to]); setErr(t.bad); }
    setBusy(false);
  };
  const drop = async () => { if (!have || !confirm(t.sure)) return; setBusy(true); const r = await setReadingVoice(id, null, null); if (r.ok) { void supabaseBrowser().storage.from("reading-voice").remove([have.path]); setHave(null); toast(t.gone, "ok"); } else setErr(t.bad); setBusy(false); };
  return (
    <section className="rounded-2xl border border-black/10 bg-white p-5 dark:border-white/12 dark:bg-white/[0.03]">
      <h3 className="text-[17px] font-medium">{t.title}</h3><p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{t.lead}</p>
      {rec ? (
        <div className="mt-5 flex flex-wrap items-center gap-4" role="status"><span className="h-3 w-3 animate-pulse rounded-full bg-red-600" /><span className="text-[20px] tabular-nums">{clock(n)}</span><span className="h-2 w-40 max-w-full overflow-hidden rounded-full bg-black/8 dark:bg-white/12"><span ref={level} className="block h-full origin-left rounded-full bg-[#B08D57]" style={{ transform: "scaleX(0)" }} /></span><span className="text-[14px] text-black/60 dark:text-white/60">{clock(Math.max(0, VOICE_MAX - n))} {t.left}</span><button type="button" onClick={() => rec.stop()} className={cn(btnPrimary, "min-h-11")}>{t.stop}</button></div>
      ) : take ? (
        <div className="mt-5 max-w-lg"><VoicePlayer src={take.url} secs={take.secs} /><div className="mt-4 flex flex-wrap gap-2.5"><button type="button" disabled={busy} onClick={() => void keep()} className={cn(btnPrimary, "min-h-11")}>{busy ? t.keeping : t.keep}</button><button type="button" disabled={busy} onClick={() => void start()} className={cn(btnGhost, "min-h-11")}>{t.again}</button><button type="button" disabled={busy} onClick={() => setTake(null)} className={cn(btnGhost, "min-h-11")}>{t.drop}</button></div></div>
      ) : (
        <>{have && <VoicePlayer path={have.path} secs={have.secs} className="mt-5 max-w-lg" />}
          <div className="mt-4 flex flex-wrap gap-2.5"><button type="button" disabled={busy} onClick={() => void start()} className={cn(have ? btnGhost : btnPrimary, "min-h-11")}>{have ? t.again : t.rec}</button><button type="button" disabled={busy} onClick={() => file.current?.click()} className={cn(btnGhost, "inline-flex min-h-11 items-center gap-2")}><Icon name="upload" className="h-4 w-4" />{t.file}</button>{have && <button type="button" disabled={busy} onClick={() => void drop()} className={btnDanger}>{t.del}</button>}</div></>
      )}
      <input ref={file} type="file" accept="audio/*,.m4a,.mp3" className="hidden" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
      {err && <p role="alert" className="mt-3 text-[15px] text-red-700 dark:text-red-300">{err}</p>}
    </section>
  );
}

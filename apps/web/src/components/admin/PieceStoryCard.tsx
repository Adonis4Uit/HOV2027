"use client";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import type { ProductInput } from "@/lib/actions/admin";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import type { PieceI18n } from "@/lib/piece-i18n";
import { supabaseBrowser } from "@/lib/supabase/client";
import { ImageUploader } from "./ImageUploader";
import { btnGhost, Card, inputClass, textareaClass } from "./ui";
import { uploadMedia } from "@/lib/files/upload";

const L = {
  pl: {
    title: "Historia rzeczy i głos atelier", lead: "Widać to na stronie rzeczy (gdy funkcja „Historia rzeczy” jest włączona). Puste pola się nie pokazują.",
    intro: "Pochodzenie", introPh: "Skąd przychodzi, kto ją nosił, co o niej wiemy…", timeline: "Oś czasu", year: "Rok", text: "Co się wydarzyło", add: "Dodaj etap",
    rest: "Renowacje", restPh: "Co naprawiłyśmy, czym, ile godzin pracy…", before: "Zdjęcie „przed”", after: "Zdjęcie „po”", upload: "Wgraj", uploading: "Wgrywanie…", help: "Jedno zdjęcie", setCover: "", dropHere: "Upuść tutaj",
    voice: "Głos atelier (do 30 s)", voiceHint: "Nagraj tutaj albo wgraj plik audio (mp3, m4a, webm). Na stronie pojawi się mały odtwarzacz.",
    rec: "Nagraj", stop: "Zatrzymaj", file: "Wgraj plik", remove: "Usuń nagranie", clear: "Wyczyść historię", saving: "Wysyłanie…", micErr: "Brak dostępu do mikrofonu.", upErr: "Nie udało się wgrać.",
  },
  en: {
    title: "Story of the piece and atelier voice", lead: "Shown on the piece page (when the “Story of the piece” feature is on). Empty fields stay hidden.",
    intro: "Provenance", introPh: "Where it comes from, who wore it, what we know…", timeline: "Timeline", year: "Year", text: "What happened", add: "Add a step",
    rest: "Restorations", restPh: "What we mended, with what, how many hours…", before: "“Before” photo", after: "“After” photo", upload: "Upload", uploading: "Uploading…", help: "One photo", setCover: "", dropHere: "Drop here",
    voice: "Atelier voice (up to 30 s)", voiceHint: "Record here or upload an audio file (mp3, m4a, webm). A small player appears on the page.",
    rec: "Record", stop: "Stop", file: "Upload a file", remove: "Remove the recording", clear: "Clear the story", saving: "Uploading…", micErr: "No access to the microphone.", upErr: "Upload failed.",
  },
  it: {
    title: "Storia del capo e voce dell'atelier", lead: "Si vede nella pagina del capo (con la funzione «Storia del capo» accesa). I campi vuoti non compaiono.",
    intro: "Provenienza", introPh: "Da dove viene, chi lo ha indossato, cosa sappiamo…", timeline: "Linea del tempo", year: "Anno", text: "Cosa è successo", add: "Aggiungi una tappa",
    rest: "Restauri", restPh: "Cosa abbiamo riparato, con cosa, quante ore di lavoro…", before: "Foto «prima»", after: "Foto «dopo»", upload: "Carica", uploading: "Caricamento…", help: "Una foto", setCover: "", dropHere: "Trascina qui",
    voice: "Voce dell'atelier (fino a 30 s)", voiceHint: "Registra qui o carica un file audio (mp3, m4a, webm). Nella pagina compare un piccolo lettore.",
    rec: "Registra", stop: "Ferma", file: "Carica un file", remove: "Togli la registrazione", clear: "Svuota la storia", saving: "Caricamento…", micErr: "Nessun accesso al microfono.", upErr: "Caricamento non riuscito.",
  },
};

type Set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => void;

/** Story of one piece (provenance, timeline, restorations, before/after) and its 30-second voice note. */
export function PieceStoryCard({ p, set }: { p: ProductInput; set: Set }) {
  const repairs = useFeature("pieceRepairs");
  const loc = useLocale();
  const T = L[(loc in L ? loc : "en") as keyof typeof L];
  const s = p.story ?? {};
  const put = (patch: Partial<NonNullable<ProductInput["story"]>>) => set("story", { ...s, ...patch });
  const tl = s.timeline ?? [];
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [left, setLeft] = useState(30);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const chunks = useRef<Blob[]>([]);

  useEffect(() => {
    if (!rec) return;
    const id = setInterval(() => setLeft((x) => {
      if (x <= 1) {
        rec.state === "recording" && rec.stop();
        return 0;
      }
      return x - 1;
    }), 1000);
    return () => clearInterval(id);
  }, [rec]);

  const upload = async (blob: Blob, ext: string) => {
    setBusy(true);
    setErr("");
    const sb = supabaseBrowser();
    const path = `voice/${p.slug || "piece"}-${Date.now()}.${ext}`;
    const up = await uploadMedia(path, blob);
    setBusy(false);
    if (!up.ok) return setErr(T.upErr);
    set("audio_url", up.url);
  };
  const start = async () => {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported?.(t)) ?? "";
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRec(null);
        const blob = new Blob(chunks.current, { type: r.mimeType || "audio/webm" });
        void upload(blob, (r.mimeType || "").includes("mp4") ? "m4a" : "webm");
      };
      r.start();
      setLeft(30);
      setRec(r);
    } catch {
      setErr(T.micErr);
    }
  };

  return (
    <Card title={T.title}>
      <p className="text-sm text-black/55 dark:text-white/55">{T.lead}</p>
      <label className="mt-4 block">
        <span className="text-xs font-medium">{T.intro}</span>
        <textarea value={s.intro ?? ""} onChange={(e) => put({ intro: e.target.value })} placeholder={T.introPh} rows={4} maxLength={3000} className={textareaClass} />
      </label>

      <p className="mt-5 text-xs font-medium">{T.timeline}</p>
      <div className="mt-2 space-y-2">
        {tl.map((x, i) => (
          <div key={i} className="flex items-start gap-2">
            <input value={x.year} onChange={(e) => put({ timeline: tl.map((y, j) => (j === i ? { ...y, year: e.target.value } : y)) })} placeholder={T.year} maxLength={20} className={cn(inputClass, "w-24 shrink-0")} />
            <input value={x.text} onChange={(e) => put({ timeline: tl.map((y, j) => (j === i ? { ...y, text: e.target.value } : y)) })} placeholder={T.text} maxLength={400} className={cn(inputClass, "min-w-0 flex-1")} />
            <button type="button" aria-label="×" onClick={() => { put({ timeline: tl.filter((_, j) => j !== i) }); if (p.i18n) set("i18n", Object.fromEntries(Object.entries(p.i18n).map(([k, v]) => [k, v && typeof v === "object" && "timeline" in v && v.timeline ? { ...v, timeline: v.timeline.filter((_: string, j: number) => j !== i) } : v])) as PieceI18n); }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/10 hover:border-red-400 hover:text-red-500 dark:border-white/15">
              <Icon name="trash" className="h-4 w-4" />
            </button>
          </div>
        ))}
        {tl.length < 12 && (
          <button type="button" onClick={() => put({ timeline: [...tl, { year: "", text: "" }] })} className={btnGhost}>
            <Icon name="plus" className="h-4 w-4" /> {T.add}
          </button>
        )}
      </div>

      {repairs && <>
      <label className="mt-5 block">
        <span className="text-xs font-medium">{T.rest}</span>
        <textarea value={s.restorations ?? ""} onChange={(e) => put({ restorations: e.target.value })} placeholder={T.restPh} rows={3} maxLength={2000} className={textareaClass} />
      </label>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {(["before", "after"] as const).map((k) => (
          <div key={k}>
            <p className="mb-2 text-xs font-medium">{T[k]}</p>
            <ImageUploader value={s[k] ? [s[k]!] : []} onChange={(v) => put({ [k]: v[0] ?? "" })} folder="stories" max={1} labels={{ upload: T.upload, uploading: T.uploading, help: T.help, setCover: T.setCover, dropHere: T.dropHere }} />
          </div>
        ))}
      </div>
      </>}

      <div className="mt-6 rounded-2xl border border-black/10 p-4 dark:border-white/10">
        <p className="text-xs font-medium">{T.voice}</p>
        <p className="mt-1 text-xs text-black/55 dark:text-white/55">{T.voiceHint}</p>
        {p.audio_url && <audio controls preload="none" src={p.audio_url} className="mt-3 w-full" />}
        <div className="mt-3 flex flex-wrap gap-2">
          {rec ? (
            <button type="button" onClick={() => rec.stop()} className="inline-flex h-11 items-center gap-2 rounded-full bg-red-600 px-5 text-sm text-white">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" /> {T.stop} · {left}s
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => void start()} className={btnGhost}>
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> {T.rec}
            </button>
          )}
          <button type="button" disabled={busy || !!rec} onClick={() => file.current?.click()} className={btnGhost}>
            <Icon name="upload" className="h-4 w-4" /> {T.file}
          </button>
          {p.audio_url && !rec && (
            <button type="button" onClick={() => set("audio_url", null)} className={btnGhost}>
              <Icon name="trash" className="h-4 w-4" /> {T.remove}
            </button>
          )}
          {busy && <span className="self-center text-xs text-black/55 dark:text-white/55">{T.saving}</span>}
        </div>
        {err && <p role="alert" className="mt-2 text-xs text-red-600">{err}</p>}
        <input ref={file} type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/webm,audio/ogg,audio/aac,audio/wav" hidden onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void upload(f, (f.name.split(".").pop() || "mp3").toLowerCase().slice(0, 5));
        }} />
      </div>

      {(s.intro || s.restorations || s.before || s.after || tl.length > 0) && (
        <button type="button" onClick={() => set("story", null)} className={cn(btnGhost, "mt-4")}>
          ↺ {T.clear}
        </button>
      )}
    </Card>
  );
}

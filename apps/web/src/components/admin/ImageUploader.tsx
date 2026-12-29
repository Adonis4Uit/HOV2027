"use client";
import { TakePhoto } from "@/components/ui/PhotoButtons";
import Image from "next/image";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useLocale } from "next-intl";
import { ZoomButton } from "./Lightbox";
import { libraryLabels, MediaLibrary } from "./MediaLibrary";
import { useToast } from "./Toaster";
import { uploadImage } from "@/lib/files/upload";
import { SourceBadge } from "./SourceBadge";
import { SlotInfo } from "./SlotInfo";

type Labels = { upload: string; uploading: string; help: string; setCover?: string; dropHere?: string };

/**
 * Uploads to the public "media" bucket and keeps an ordered list of URLs; the first is the cover.
 * Drag a photo onto another to reorder (mouse), or use the buttons, always visible on touch screens.
 * Files can be dropped or pasted anywhere on the zone.
 */
export function ImageUploader({ value, onChange, folder, labels, max = 12 }: { value: string[]; onChange: (v: string[]) => void; folder: string; labels: Labels; max?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const [lib, setLib] = useState(false);
  const [info, setInfo] = useState<number | null>(null);
  const libText = libraryLabels(useLocale()).open;
  const toast = useToast();

  const move = (i: number, j: number) => {
    if (j < 0 || j >= value.length || i === j) return;
    const next = [...value];
    const [x] = next.splice(i, 1);
    next.splice(j, 0, x!);
    onChange(next);
  };

  const upload = async (all: File[]) => {
    const files = all.filter((f) => f.type.startsWith("image/")).slice(0, max - value.length);
    if (!files.length) return;
    setBusy(files.length);
    setError("");
    const sb = supabaseBrowser();
    const urls: string[] = [];
    for (const f of files) {
      const ext = (f.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${folder}/${crypto.randomUUID()}.${ext}`;
      // Two versions (Admin › File manager › «New pictures»): the original or the light one as main + a light copy.
      const up = await uploadImage(path, f);
      if (!up.ok) {
        setError(up.error);
        toast(`${f.name}: ${up.error}`, "error");
      }
      else urls.push(up.url);
      setBusy((n) => n - 1);
    }
    onChange([...value, ...urls]);
    setBusy(0);
  };

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        if (e.dataTransfer.files.length) {
          e.preventDefault();
          void upload(Array.from(e.dataTransfer.files));
        }
      }}
      onPaste={(e) => {
        if (e.clipboardData.files.length) void upload(Array.from(e.clipboardData.files));
      }}
      className={cn("rounded-lg transition", over && "bg-[#B08D57]/10 ring-2 ring-[#B08D57] ring-offset-4 ring-offset-white dark:ring-offset-[#17151A]")}
    >
      <div className={max === 1 ? "grid max-w-[15rem] grid-cols-1 gap-3" : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5"}>
        {value.map((src, i) => (
          <div
            key={src}
            draggable
            onDragStart={() => setDragFrom(i)}
            onDragEnd={() => setDragFrom(null)}
            onDragOver={(e) => dragFrom !== null && e.preventDefault()}
            onDrop={(e) => {
              if (dragFrom === null) return;
              e.preventDefault();
              e.stopPropagation();
              move(dragFrom, i);
              setDragFrom(null);
            }}
            className={cn("group relative aspect-[3/4] cursor-grab overflow-hidden rounded-md bg-[#0C0B0D] ring-1 ring-black/5 active:cursor-grabbing", dragFrom === i && "opacity-40")}
          >
            <Image src={src} alt="" fill sizes="(min-width: 1024px) 200px, 45vw" className="pointer-events-none object-cover" />
            <SourceBadge src={src} />
            {i === 0 ? (
              <span className="absolute top-2 left-2 rounded bg-[#B08D57] px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-black uppercase">cover</span>
            ) : (
              <button type="button" onClick={() => move(i, 0)} className="absolute top-2 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-white uppercase opacity-100 transition hover:bg-[#B08D57] hover:text-black md:opacity-0 md:group-hover:opacity-100">
                {labels.setCover ?? "cover"}
              </button>
            )}
            <span className="absolute top-2 right-11 rounded bg-black/60 px-1.5 font-mono text-[10px] leading-5 text-white">{i + 1}</span>
            <ZoomButton images={value} index={i} className="absolute top-1.5 right-1.5" />
            <button type="button" onClick={() => setInfo(i)} aria-label="Info · ✦" title="Info · ✦" className="absolute top-11 right-1.5 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-xs text-white backdrop-blur hover:bg-[#B08D57]">✦</button>
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/75 to-transparent p-1.5 pt-6 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
              <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30 disabled:opacity-30" aria-label="←"><Icon name="arrow" className="h-3.5 w-3.5 rotate-180" /></button>
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-red-500/80" aria-label="remove"><Icon name="trash" className="h-3.5 w-3.5" /></button>
              <button type="button" disabled={i === value.length - 1} onClick={() => move(i, i + 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/30 disabled:opacity-30" aria-label="→"><Icon name="arrow" className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy > 0}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-md border border-dashed border-black/20 p-3 text-center text-xs text-black/55 transition hover:border-[#B08D57] hover:bg-[#B08D57]/5 hover:text-[#8A6A33] disabled:opacity-60 dark:border-white/20 dark:text-white/55"
          >
            {busy > 0 ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Icon name="upload" className="h-5 w-5" />}
            <span className="font-medium">{busy > 0 ? `${labels.uploading} ${busy}` : labels.upload}</span>
            {busy === 0 && labels.dropHere && <span className="hidden text-[10px] leading-snug opacity-70 md:block">{labels.dropHere}</span>}
          </button>
        )}
        {value.length < max && <TakePhoto disabled={busy > 0} cls="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-md border border-dashed border-black/20 p-3 text-center text-xs font-medium text-black/55 disabled:opacity-60 dark:border-white/20 dark:text-white/55" onFiles={(f) => void upload(f)} />}
        {value.length < max && (
          <button
            type="button"
            onClick={() => setLib(true)}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-md border border-black/10 bg-black/[0.02] p-3 text-center text-xs text-black/55 transition hover:border-[#B08D57] hover:text-[#8A6A33] dark:border-white/15 dark:text-white/55"
          >
            <Icon name="dashboard" className="h-5 w-5" />
            <span className="font-medium">{libText}</span>
          </button>
        )}
      </div>
      <MediaLibrary open={lib} onClose={() => setLib(false)} multiple={max > 1} onPick={(urls) => onChange([...value, ...urls.filter((u) => !value.includes(u))].slice(0, max))} />
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ""; void upload(fs); }} />
      {labels.help && <p className="mt-3 text-xs leading-relaxed text-black/50 dark:text-white/50">{labels.help}</p>}
      {error && <p className="mt-2 text-xs text-red-700 dark:text-red-300">{error}</p>}
      {info !== null && value[info] && <SlotInfo open onClose={() => setInfo(null)} src={value[info]!} title={value[info]!.split("/").pop() ?? ""} used={folder} onUse={(u) => onChange(value.map((x, k) => (k === info ? u : x)))} />}
    </div>
  );
}

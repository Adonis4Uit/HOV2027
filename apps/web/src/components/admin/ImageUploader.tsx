"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { supabaseBrowser } from "@/lib/supabase/client";
import { btnGhost } from "./ui";

/** Uploads to the public "media" bucket and keeps an ordered list of URLs; the first is the cover. */
export function ImageUploader({ value, onChange, folder, labels, max = 12 }: { value: string[]; onChange: (v: string[]) => void; folder: string; labels: { upload: string; uploading: string; help: string }; max?: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const move = (i: number, j: number) => {
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange(next);
  };
  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {value.map((src, i) => (
          <div key={src} className="group relative aspect-[3/4] overflow-hidden rounded-md bg-[#0C0B0D] ring-1 ring-black/5">
            <Image src={src} alt="" fill sizes="160px" className="object-cover" />
            {i === 0 && <span className="absolute top-1.5 left-1.5 rounded bg-[#B08D57] px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-black uppercase">cover</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 p-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
              <button type="button" onClick={() => move(i, i - 1)} className="rounded p-1 text-white hover:bg-white/20" aria-label="←"><Icon name="arrow" className="h-3.5 w-3.5 rotate-180" /></button>
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} className="rounded p-1 text-white hover:bg-red-500/60" aria-label="remove"><Icon name="trash" className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => move(i, i + 1)} className="rounded p-1 text-white hover:bg-white/20" aria-label="→"><Icon name="arrow" className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-md border border-dashed border-black/15 text-xs text-black/50 transition hover:border-[#B08D57] hover:text-[#B08D57] disabled:opacity-50 dark:border-white/20 dark:text-white/50"
          >
            <Icon name="upload" className="h-5 w-5" />
            {busy ? labels.uploading : labels.upload}
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        hidden
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []).slice(0, max - value.length);
          e.target.value = "";
          if (!files.length) return;
          setBusy(true);
          setError("");
          const sb = supabaseBrowser();
          const urls: string[] = [];
          for (const f of files) {
            if (f.size > 10 * 1024 * 1024) continue;
            const ext = (f.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
            const path = `${folder}/${crypto.randomUUID()}.${ext}`;
            const { error } = await sb.storage.from("media").upload(path, f, { contentType: f.type, cacheControl: "31536000" });
            if (error) setError(error.message);
            else urls.push(sb.storage.from("media").getPublicUrl(path).data.publicUrl);
          }
          onChange([...value, ...urls]);
          setBusy(false);
        }}
      />
      <p className="mt-2 text-xs text-black/45 dark:text-white/45">{labels.help}</p>
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
      <span className={`${btnGhost} hidden`} />
    </div>
  );
}

"use client";
import { TakePhoto } from "@/components/ui/PhotoButtons";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { Markdown, readingStats } from "@/lib/markdown";
import { supabaseBrowser } from "@/lib/supabase/client";
import { uploadImage } from "@/lib/files/upload";

export type EditorLabels = {
  h2: string; h3: string; bold: string; italic: string; quote: string; list: string; numbered: string; link: string;
  lead: string; divider: string; image: string; wide: string; gallery: string; uploading: string;
  write: string; split: string; preview: string; words: string; minutes: string; linkPrompt: string; captionPrompt: string;
};

/**
 * Text editor for the Journal and pages: a formatting toolbar over plain Markdown, photo uploads
 * straight into the text (single, wide or gallery), and a live preview beside it.
 */
export function RichEditor({ value, onChange, labels, folder = "journal", rows = 22 }: { value: string; onChange: (v: string) => void; labels: EditorLabels; folder?: string; rows?: number }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"write" | "split" | "preview">("split");
  const [busy, setBusy] = useState(false);
  const pending = useRef<"image" | "wide" | "gallery">("image");
  const stats = readingStats(value);

  const apply = (fn: (sel: string, before: string, after: string) => { text: string; cursor?: number }) => {
    const el = area.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const before = value.slice(0, a);
    const after = value.slice(b);
    const r = fn(value.slice(a, b), before, after);
    onChange(r.text);
    requestAnimationFrame(() => {
      el.focus();
      const pos = r.cursor ?? r.text.length - after.length;
      el.setSelectionRange(pos, pos);
    });
  };
  const wrap = (mark: string) => apply((sel, before, after) => ({ text: `${before}${mark}${sel || "…"}${mark}${after}` }));
  const block = (prefix: string) =>
    apply((sel, before, after) => {
      const lead = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
      const body = (sel || "").split("\n").map((l, i) => (prefix === "1. " ? `${i + 1}. ` : prefix) + l).join("\n") || prefix;
      return { text: `${before}${lead}${body}\n\n${after.replace(/^\n+/, "")}` };
    });
  const insert = (snippet: string) =>
    apply((_sel, before, after) => {
      const lead = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
      return { text: `${before}${lead}${snippet}\n\n${after.replace(/^\n+/, "")}` };
    });

  const upload = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    const sb = supabaseBrowser();
    const urls: string[] = [];
    for (const f of files.slice(0, pending.current === "gallery" ? 6 : 1)) {
      const ext = (f.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${folder}/${crypto.randomUUID()}.${ext}`;
      const up = await uploadImage(path, f);
      if (up.ok) urls.push(up.url);
    }
    setBusy(false);
    if (!urls.length) return;
    const caption = (window.prompt(labels.captionPrompt) ?? "").replace(/[\[\]]/g, "");
    const suffix = pending.current === "wide" ? ' "wide"' : "";
    insert(urls.map((u) => `![${caption}](${u}${suffix})`).join("\n"));
  };

  const tools: [string, React.ReactNode, () => void][] = [
    [labels.h2, <span key="h2" className="font-display text-[15px]">H2</span>, () => block("## ")],
    [labels.h3, <span key="h3" className="font-display text-[13px]">H3</span>, () => block("### ")],
    [labels.lead, <span key="lead" className="font-display text-[15px] italic">Aa</span>, () => block("^ ")],
    [labels.bold, <b key="b">B</b>, () => wrap("**")],
    [labels.italic, <i key="i" className="font-display">I</i>, () => wrap("*")],
    [labels.quote, <span key="q" className="font-display text-lg leading-none">”</span>, () => block("> ")],
    [labels.list, <span key="ul">•–</span>, () => block("- ")],
    [labels.numbered, <span key="ol" className="font-mono text-[11px]">1.</span>, () => block("1. ")],
    [labels.link, <Icon key="l" name="external" className="h-4 w-4" />, () => {
      const url = window.prompt(labels.linkPrompt, "https://");
      if (url) apply((sel, before, after) => ({ text: `${before}[${sel || "link"}](${url})${after}` }));
    }],
    [labels.divider, <span key="hr">—</span>, () => insert("---")],
    [labels.image, <Icon key="img" name="upload" className="h-4 w-4" />, () => { pending.current = "image"; file.current?.click(); }],
    [labels.wide, <span key="w" className="text-[10px] tracking-wider uppercase">Wide</span>, () => { pending.current = "wide"; file.current?.click(); }],
    [labels.gallery, <Icon key="g" name="dashboard" className="h-4 w-4" />, () => { pending.current = "gallery"; file.current?.click(); }],
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-black/10 dark:border-white/15">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-black/10 bg-black/[0.02] p-1.5 dark:border-white/15 dark:bg-white/[0.03]">
        {tools.map(([label, content, fn]) => (
          <button key={label} type="button" title={label} aria-label={label} onClick={fn} disabled={busy} className="flex h-8 min-w-8 items-center justify-center rounded px-2 text-sm text-black/70 transition hover:bg-black/5 hover:text-black disabled:opacity-40 dark:text-white/70 dark:hover:bg-white/10">
            {content}
          </button>
        ))}
        <TakePhoto icon disabled={busy} cls="flex h-8 min-w-8 items-center justify-center rounded px-2 text-black/70 hover:bg-black/5 disabled:opacity-40 dark:text-white/70 dark:hover:bg-white/10" onFiles={(f) => { pending.current = "image"; void upload(f); }} />
        {busy && <span className="ml-2 text-xs text-[#8A6A33]">{labels.uploading}</span>}
        <div className="ml-auto flex gap-0.5 text-xs">
          {(["write", "split", "preview"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded px-2.5 py-1.5", mode === m ? "bg-black/10 dark:bg-white/15" : "text-black/50 dark:text-white/50")}>
              {labels[m]}
            </button>
          ))}
        </div>
      </div>
      <div className={cn("grid", mode === "split" && "lg:grid-cols-2")}>
        {mode !== "preview" && (
          <textarea
            ref={area}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onPaste={(e) => {
              const imgs = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
              if (imgs.length) {
                e.preventDefault();
                pending.current = imgs.length > 1 ? "gallery" : "image";
                void upload(imgs);
              }
            }}
            onDrop={(e) => {
              const imgs = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
              if (imgs.length) {
                e.preventDefault();
                pending.current = imgs.length > 1 ? "gallery" : "image";
                void upload(imgs);
              }
            }}
            className="min-h-[420px] w-full resize-y bg-white p-4 font-mono text-[13px] leading-relaxed outline-none dark:bg-transparent"
          />
        )}
        {mode !== "write" && (
          <div className={cn("max-h-[720px] overflow-y-auto bg-[#FBF9F5] px-6 py-4 text-[16px] leading-[1.8] dark:bg-white/[0.02]", mode === "split" && "border-l border-black/10 dark:border-white/15")}>
            <Markdown source={value} />
          </div>
        )}
      </div>
      <div className="flex justify-between border-t border-black/10 px-3 py-1.5 font-mono text-[10px] text-black/45 dark:border-white/15 dark:text-white/45">
        <span>{stats.words} {labels.words}</span>
        <span>~{stats.minutes} {labels.minutes}</span>
      </div>
      <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ""; void upload(fs); }} />
    </div>
  );
}

"use client";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { deleteArticle, saveArticle, type ArticleInput } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { hereAdmin } from "@/lib/desks";
import { Markdown } from "@/lib/markdown";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { isScopeRole, roleOf } from "@/lib/team";
import { ArticleBundle } from "./ArticleBundle";
import { ReadWell } from "./ReadWell";
import { ImageUploader } from "./ImageUploader";
import { RichEditor } from "./RichEditor";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

const LANGS = ["it", "en", "pl"] as const;
const CATS = ["Transit", "Archive", "Elements", "Style", "Care", "Sourcing"];

export function ArticleEditor({ initial, d }: { initial: ArticleInput; d: AdminDict }) {
  const [a, setA] = useState<ArticleInput>(initial);
  const [lang, setLang] = useState<(typeof LANGS)[number]>("en");
  const [preview, setPreview] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const f = d.journal.fields;
  const setL = (k: "title" | "excerpt" | "body", v: string) => setA((s) => ({ ...s, [k]: { ...s[k], [lang]: v } }));
  const submit = (status: string) =>
    start(async () => {
      const r = await saveArticle({ ...a, status });
      if (r.ok) {
        setA((s) => ({ ...s, status }));
        setMsg(d.common.saved);
        if (!a.id && r.id) router.replace(hereAdmin(`/admin/journal/${r.id}`));
        else router.refresh();
      } else setMsg(`${d.common.error} (${r.error})`);
    });
  const bundle = useFeature("articleBundle"), ai = !isScopeRole(roleOf(useAuth().profile));
  return (
    <div className="space-y-4">
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_340px]">
      <Card>
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex gap-1">
            {LANGS.map((l) => (
              <button key={l} type="button" onClick={() => setLang(l)} className={cn("rounded-full px-3 py-1.5 text-xs font-medium uppercase transition", lang === l ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/55 hover:bg-black/5 dark:text-white/55")}>
                {l} {!a.title[l] && <span className="ml-1 text-[9px] opacity-60">· {d.journal.missing}</span>}
              </button>
            ))}
          </div>
          <div className="flex gap-1 text-xs">
            <button type="button" onClick={() => setPreview(false)} className={cn("rounded px-2.5 py-1", !preview && "bg-black/5 dark:bg-white/10")}>{d.journal.write}</button>
            <button type="button" onClick={() => setPreview(true)} className={cn("rounded px-2.5 py-1", preview && "bg-black/5 dark:bg-white/10")}>{d.journal.preview}</button>
          </div>
        </div>
        {preview ? (
          <article className="mx-auto max-w-[640px] py-4 text-[16px] leading-[1.8]">
            <h1 className="font-display text-4xl leading-tight">{a.title[lang]}</h1>
            {a.excerpt[lang] && <p className="mt-4 font-display text-lg text-black/60 italic dark:text-white/60">{a.excerpt[lang]}</p>}
            <Markdown source={a.body[lang] ?? ""} />
          </article>
        ) : (
          <div className="space-y-5">
            <Field label={f.title}><input value={a.title[lang] ?? ""} onChange={(e) => setL("title", e.target.value)} className={`${inputClass} h-12 font-display text-xl`} /></Field>
            <Field label={f.excerpt}><textarea rows={2} value={a.excerpt[lang] ?? ""} onChange={(e) => setL("excerpt", e.target.value)} className={textareaClass} /></Field>
            <Field label={f.body} help={d.journal.bodyHelp}><RichEditor value={a.body[lang] ?? ""} onChange={(v) => setL("body", v)} labels={d.editor} folder="journal" /></Field>
          </div>
        )}
      </Card>
      <div className="space-y-4 xl:sticky xl:top-[calc(var(--admin-top,0px)+1.5rem)] xl:self-start">
        <Card>
          <div className="space-y-5">
            <Field label={f.cover}>
              <ImageUploader value={a.cover ? [a.cover] : []} onChange={(v) => setA((s) => ({ ...s, cover: v[v.length - 1] ?? "" }))} folder="journal" max={1} labels={{ upload: d.common.upload, uploading: d.common.uploading, help: "" }} />
            </Field>
            <Field label={f.category}>
              <select value={a.category} onChange={(e) => setA((s) => ({ ...s, category: e.target.value }))} className={inputClass}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
            <Field label={f.slug}><input value={a.slug ?? ""} onChange={(e) => setA((s) => ({ ...s, slug: e.target.value }))} className={inputClass} /></Field>
            <Field label={f.author}><input value={a.author} onChange={(e) => setA((s) => ({ ...s, author: e.target.value }))} className={inputClass} /></Field>
            <Field label={f.publishedAt} help={d.journal.scheduleHelp}>
              <input
                type="datetime-local"
                value={a.published_at ? new Date(new Date(a.published_at).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""}
                onChange={(e) => setA((s) => ({ ...s, published_at: e.target.value ? new Date(e.target.value).toISOString() : null }))}
                className={inputClass}
              />
            </Field>
            <p className="text-xs text-black/50 dark:text-white/50">{f.status}: <b>{d.status[a.status as "draft" | "published"]}</b></p>
          </div>
        </Card>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={() => submit("published")} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {d.status.published}</button>
          <button type="button" disabled={pending} onClick={() => submit("draft")} className={btnGhost}>{d.status.draft}</button>
          {a.id && a.status === "published" && <Link href={`/journal/${a.slug}`} target="_blank" className={btnGhost}><Icon name="eye" className="h-4 w-4" /></Link>}
          {a.id && (
            <button type="button" className={btnDanger} onClick={() => confirm(d.common.deleteConfirm) && start(async () => { if ((await deleteArticle(a.id!)).ok) router.replace(hereAdmin("/admin/journal")); })}>
              <Icon name="trash" className="h-4 w-4" />
            </button>
          )}
        </div>
        {msg && <p role="status" className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</p>}
      </div>
    </div>
      <ReadWell title={a.title} body={a.body} onLang={(l) => { setPreview(false); setLang(l); }} />
      {bundle && <ArticleBundle article={a} ai={ai} />}
    </div>
  );
}

"use client";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link, useRouter } from "@/i18n/navigation";
import { savePage } from "@/lib/actions/admin";
import type { AdminDict } from "@/lib/admin-i18n";
import { cn } from "@/lib/cn";
import { useLocale } from "next-intl";
import { RichEditor } from "./RichEditor";
import { btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

type Page = { slug: string; title: Record<string, string>; body: Record<string, string>; updated_at?: string };
const LANGS = ["pl", "en", "it"] as const;

/** Text pages (shipping, terms, privacy…) in three languages with the Journal's editor. */
export function PagesEditor({ pages, d }: { pages: Page[]; d: AdminDict }) {
  const [sel, setSel] = useState(pages[0]?.slug ?? "");
  const [creating, setCreating] = useState(!pages.length);
  const current = pages.find((p) => p.slug === sel);
  const lang = useLocale();
  return (
    <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="space-y-1 lg:sticky lg:top-[calc(var(--admin-top,0px)+1.5rem)] lg:self-start">
        {pages.map((p) => (
          <button key={p.slug} type="button" onClick={() => { setSel(p.slug); setCreating(false); }} className={cn("block w-full truncate rounded-md px-3 py-2 text-left text-sm", sel === p.slug && !creating ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "hover:bg-black/5 dark:hover:bg-white/10")}>
            {p.title[lang] || p.title.en || p.title.pl || p.slug} <span className="block font-mono text-[10px] opacity-60">/{p.slug}</span>
          </button>
        ))}
        <button type="button" onClick={() => setCreating(true)} className={cn(btnGhost, "mt-2 w-full")}><Icon name="plus" className="h-4 w-4" /> {d.pagesA.add}</button>
      </aside>
      {creating ? (
        <Editor key="new" page={{ slug: "", title: { pl: "", en: "", it: "" }, body: { pl: "", en: "", it: "" } }} isNew d={d} />
      ) : current ? (
        <Editor key={current.slug} page={current} d={d} />
      ) : null}
    </div>
  );
}

function Editor({ page, isNew, d }: { page: Page; isNew?: boolean; d: AdminDict }) {
  const router = useRouter();
  const [p, setP] = useState(page);
  const [lang, setLang] = useState<(typeof LANGS)[number]>("pl");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <Card>
      <div className="space-y-5">
        {isNew && (
          <Field label={d.pagesA.slug}>
            <input value={p.slug} onChange={(e) => setP({ ...p, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} className={cn(inputClass, "font-mono")} placeholder="returns" />
          </Field>
        )}
        <div className="flex gap-1">
          {LANGS.map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} className={cn("rounded-full px-3 py-1.5 text-xs font-medium uppercase", lang === l ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/55 hover:bg-black/5 dark:text-white/55")}>
              {l}{!p.title[l] && <span className="ml-1 opacity-60">·</span>}
            </button>
          ))}
        </div>
        <Field label={d.journal.fields.title}>
          <input value={p.title[lang] ?? ""} onChange={(e) => setP({ ...p, title: { ...p.title, [lang]: e.target.value } })} className={cn(inputClass, "h-12 font-display text-xl")} />
        </Field>
        <Field label={d.journal.fields.body} help={d.journal.bodyHelp}>
          <RichEditor key={lang} value={p.body[lang] ?? ""} onChange={(v) => setP({ ...p, body: { ...p.body, [lang]: v } })} labels={d.editor} folder="pages" rows={18} />
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={pending || !p.slug} onClick={() => start(async () => { const r = await savePage(p); setMsg(r.ok ? d.common.saved : `${d.common.error} (${r.error})`); if (r.ok) router.refresh(); })} className={btnPrimary}>
            <Icon name="check" className="h-4 w-4" /> {pending ? d.common.saving : d.common.save}
          </button>
          {!isNew && <Link href={["shipping", "terms", "privacy"].includes(p.slug) ? `/${p.slug}` : `/p/${p.slug}`} target="_blank" className={btnGhost}><Icon name="eye" className="h-4 w-4" /> {d.pagesA.view}</Link>}
          {msg && <span className="text-sm text-[#8A6A33] dark:text-[#C6A15B]">{msg}</span>}
        </div>
      </div>
    </Card>
  );
}

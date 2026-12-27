"use client";
// Dashboard › a piece: duplicate it, print its label with the QR code, print its sheet (ideas 56, 57 and 13, 23/12).
import { hereAdmin } from "@/lib/desks";
import { useLocale } from "next-intl";
import { useTransition } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { useRouter } from "@/i18n/navigation";
import { saveProduct, type ProductInput } from "@/lib/actions/admin";
import { printLabels, printSheet } from "@/lib/admin-print";
import { adminLang, PRINT_TEXT } from "@/lib/admin-print-text";
import { useToast } from "./Toaster";
import { btnGhost, Card } from "./ui";

export function PieceTools({ piece, signNames }: { piece: ProductInput; signNames: Record<string, string> }) {
  const loc = useLocale(), tags = useFeature("pieceTags"), lang = adminLang(loc), t = PRINT_TEXT[lang], toast = useToast(), router = useRouter(), [busy, start] = useTransition();
  const slug = piece.slug ?? "", print = (ok: boolean) => { if (!ok) toast(t.blocked, "error"); };
  const copy = () => start(async () => {
    const title = `${piece.title} (${t.suffix})`.slice(0, 160);
    // A draft of its own: no sale, no code of the velvet room, an address nobody has.
    const r = await saveProduct({ ...piece, id: undefined, slug: `${slug.slice(0, 60)}-${Math.random().toString(36).slice(2, 6)}`, title, status: "draft", sale_price: null, sale_price_eur: null, sale_ends_at: null, sale_starts_at: null, sale_label: null, velvet: false, velvet_code: null, velvet_signs: [], velvet_until: null });
    if (!r.ok) return toast(r.error, "error");
    toast(t.copied); if (r.id) router.push(hereAdmin(`/admin/products/${r.id}`));
  });
  return (
    <Card title={t.title}>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={copy} title={t.copyHint} className={btnGhost}>{t.copy}</button>
        <button type="button" onClick={() => print(printLabels([{ ...piece, slug }], lang))} title={t.labelHint} className={btnGhost}>{t.label}</button>
        <button type="button" onClick={() => print(printSheet({ ...piece, slug }, lang, signNames))} title={t.sheetHint} className={btnGhost}>{t.sheet}</button>
        {tags && slug && <a href={`/${loc}${hereAdmin("/admin/products/tags")}?p=${encodeURIComponent(slug)}`} className={btnGhost}>{{ pl: "Metka do ubrania", en: "Tag for the garment", it: "Cartellino" }[lang]}</a>}
      </div>
      <p className="mt-3 text-sm text-black/55 dark:text-white/55">{t.copyHint} {t.labelHint} {t.unsaved}</p>
    </Card>
  );
}

import { NextRequest, NextResponse } from "next/server";
import { asLang, isLegalSlug } from "@/lib/legal-docs";
import { getLegalDoc } from "@/lib/legal-page";
import { markdownPdf } from "@/lib/pdf/markdown-pdf";

export const dynamic = "force-dynamic";

const KICKER = { pl: "Dokumenty House of Venus", en: "House of Venus documents", it: "Documenti House of Venus" };
const UPDATED = { pl: "Ostatnia aktualizacja", en: "Last updated", it: "Ultimo aggiornamento" };
const LOCALE = { pl: "pl-PL", en: "en-GB", it: "it-IT" };

/**
 * A legal document as PDF, made from the current text (so it is always up to date), or the file uploaded
 * in Admin › Legal & cookies when there is one. ?lang=pl|en|it, &dl=1 to download instead of opening.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isLegalSlug(slug)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const L = asLang(req.nextUrl.searchParams.get("lang") ?? "pl");
  const doc = await getLegalDoc(slug, L, { tableAsList: true });
  const own = doc.settings.legal.pdfs[slug]?.[L];
  if (own && req.nextUrl.searchParams.get("gen") !== "1") return NextResponse.redirect(new URL(own, req.nextUrl.origin), 302);
  const c = doc.settings.contact;
  const date = new Date(doc.updated).toLocaleDateString(LOCALE[L], { day: "numeric", month: "long", year: "numeric" });
  const bytes = await markdownPdf({
    title: doc.title,
    kicker: KICKER[L],
    subtitle: `${UPDATED[L]}: ${date}`,
    body: doc.body,
    lang: L,
    mono: req.nextUrl.searchParams.get("bw") === "1" || (doc.settings.legal.pdfColor === "bw" && req.nextUrl.searchParams.get("bw") !== "0"),
    footer: [c.company || "House of Venus", c.nip ? `NIP ${c.nip}` : "", "houseofvenus.pl"].filter(Boolean).join(" · "),
  });
  const name = `house-of-venus-${slug}-${L}${req.nextUrl.searchParams.get("bw") === "1" ? "-bw" : ""}.pdf`;
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `${req.nextUrl.searchParams.get("dl") === "1" ? "attachment" : "inline"}; filename="${name}"`,
      "cache-control": "public, max-age=300, s-maxage=300",
    },
  });
}

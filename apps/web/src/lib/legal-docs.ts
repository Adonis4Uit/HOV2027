/**
 * The legal documents of the house: privacy, cookies, terms, withdrawal, shipping, accessibility, legal notice.
 * Their text lives in site_pages (Admin › Pages, Admin › Legal & cookies); these are the templates used when a page
 * has not been written yet and by «Restore the template». {{…}} placeholders are filled from Settings › Contact.
 * Written on 19/12/2026 for Polish and EU law (GDPR, PKE art. 399, consumer rights act incl. the withdrawal
 * button of Directive 2023/2673, Omnibus, DSA, AI Act art. 50, EAA). Not legal advice: have them checked.
 */
import { EN } from "./legal-docs-en";
import { IT } from "./legal-docs-it";
import { PL } from "./legal-docs-pl";
import { cookieRows, pickL3, type LegalSettings } from "./legal";
import type { Contact } from "./settings";
import type { IconName } from "@/components/icons/Icon";

export const LEGAL_SLUGS = ["terms", "privacy", "cookies", "withdrawal", "shipping", "accessibility", "ai", "legal"] as const;
export type LegalSlug = (typeof LEGAL_SLUGS)[number];
export const LEGAL_ICON: Record<LegalSlug, IconName> = { terms: "journal", privacy: "shield", cookies: "eye", withdrawal: "arrow", shipping: "truck", accessibility: "users", ai: "star", legal: "reading" };
export const isLegalSlug = (s: string): s is LegalSlug => (LEGAL_SLUGS as readonly string[]).includes(s);

const SRC = { pl: PL, en: EN, it: IT } as const;
export type Lang = keyof typeof SRC;
export const LANGS: Lang[] = ["pl", "en", "it"];
export const asLang = (l: string): Lang => (l === "en" || l === "it" ? l : "pl");

export function legalTemplate(slug: LegalSlug): { title: Record<Lang, string>; body: Record<Lang, string> } {
  return {
    title: { pl: PL[slug]!.title, en: EN[slug]!.title, it: IT[slug]!.title },
    body: { pl: PL[slug]!.body, en: EN[slug]!.body, it: IT[slug]!.body },
  };
}

const PLACEHOLDER = /0{6,}|\[nazwa|\[company|\[adres/i;
/** Which contact data is still missing or a placeholder (shown as a warning in the dashboard). */
export function missingCompany(c: Contact): string[] {
  const out: string[] = [];
  if (!c.company || c.company === "House of Venus") out.push("company");
  if (!c.nip || PLACEHOLDER.test(c.nip)) out.push("nip");
  if (!c.address || c.address.length < 12) out.push("address");
  if (!c.email) out.push("email");
  return out;
}

export function fillLegal(text: string, c: Contact, lang: string, site = "houseofvenus.pl") {
  const L = asLang(lang);
  const lab = { pl: { regon: "REGON", phone: "tel." }, en: { regon: "REGON", phone: "phone" }, it: { regon: "REGON", phone: "tel." } }[L];
  const v: Record<string, string> = {
    company: c.company || "House of Venus",
    address: c.address || "—",
    nip: c.nip || "—",
    regon: c.regon || "",
    regon_line: c.regon ? `, ${lab.regon} ${c.regon}` : "",
    email: c.email || "hov@houseofvenus.pl",
    phone: c.phone || "",
    phone_line: c.phone ? `, ${lab.phone} ${c.phone}` : "",
    site,
  };
  return text.replace(/\{\{(\w+)\}\}/g, (m, k: string) => (k in v ? v[k]! : m));
}

/** The cookie list as Markdown lines (for the PDF and plain text; the page shows a real table). */
export function cookieListMd(s: LegalSettings, lang: string) {
  return cookieRows(s).map((r) => `- **${r.name}** · ${r.provider} · ${pickL3(r.purpose, lang)} · ${pickL3(r.duration, lang)}`).join("\n");
}

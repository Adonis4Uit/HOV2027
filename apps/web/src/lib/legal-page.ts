import { cookieListMd, fillLegal, legalTemplate, asLang, type LegalSlug } from "./legal-docs";
import { getPage } from "./pages";
import { getSettings } from "./settings";
import { SITE_URL } from "./site-url";

/** A legal document ready to show or print: the text written in the dashboard, else the template, with the company data filled in. */
export async function getLegalDoc(slug: LegalSlug, locale: string, opts: { tableAsList?: boolean } = {}) {
  const [page, s] = await Promise.all([getPage(`legal-${slug}`), getSettings()]);
  const L = asLang(locale);
  const tpl = legalTemplate(slug);
  const title = page?.title?.[L] || page?.title?.pl || tpl.title[L];
  let body = page?.body?.[L] || page?.body?.pl || tpl.body[L];
  const site = SITE_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");
  body = fillLegal(body, s.contact, L, site);
  if (opts.tableAsList) body = body.replace("{{cookie_table}}", cookieListMd(s.legal, L));
  return { slug, title: fillLegal(title, s.contact, L, site), body, updated: page?.updated_at ?? "2026-12-19T12:00:00Z", fromTemplate: !page?.body?.[L], settings: s };
}

"use client";
/** While the draft is open: on the site a small button that says so and leads back; in the dashboard a line at the top. Drawn only for who has opened it. */
import { useLocale } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { Link, usePathname } from "@/i18n/navigation";
import { adminLang } from "@/lib/admin-print-text";
import { cn } from "@/lib/cn";

const T = {
  pl: { on: "Szkic otwarty", what: "Teksty, obrazy i wygląd zapisują się w szkicu: na stronie widzisz je tylko Ty.", go: "Przejdź do szkicu", see: "Patrzysz na szkic" },
  en: { on: "Draft open", what: "Texts, pictures and look are saved in the draft: only you see them on the site.", go: "Go to the draft", see: "You are looking at the draft" },
  it: { on: "Bozza aperta", what: "Testi, immagini e aspetto si salvano nella bozza: sul sito li vedi solo tu.", go: "Vai alla bozza", see: "Stai guardando la bozza" },
};
export function DraftPill({ n, strip }: { n: number; strip?: boolean }) {
  const t = T[adminLang(useLocale())], path = usePathname();
  if (strip) return path.startsWith("/admin/drafts") ? null : (
    <div role="status" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#B08D57]/60 bg-[#B08D57]/10 px-5 py-3 text-[15px]"><b className="font-medium">{t.on}{n ? ` · ${n}` : ""}</b><span className="min-w-0 flex-1 basis-64">{t.what}</span><Link href="/admin/drafts" className="inline-flex min-h-11 items-center underline underline-offset-4">{t.go}</Link></div>
  );
  if (path.startsWith("/admin")) return null;
  return <Link href="/admin/drafts" data-print-hide className={cn("fixed bottom-24 left-3 z-[85] inline-flex min-h-11 max-w-[calc(100vw-7rem)] items-center gap-2 rounded-full border border-white/25 bg-[#111014] px-4 text-[15px] text-white shadow-xl hover:bg-[#2A1230] md:bottom-6 md:left-6 print:hidden")}><Icon name="edit" className="h-4 w-4 shrink-0" /><span className="truncate">{t.see}{n ? ` · ${n}` : ""}</span></Link>;
}

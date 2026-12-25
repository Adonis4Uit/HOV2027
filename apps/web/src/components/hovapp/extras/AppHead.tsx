import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** Title of an app extra page, with a way back to "More". */
export async function AppHead({ kicker, title, lead, back = "/hovapp/more" }: { kicker: string; title: string; lead?: string; back?: string }) {
  const t = await getTranslations("Extras.app");
  return (
    <header className="text-center">
      <Link href={back} className="inline-flex h-8 items-center gap-1 rounded-full border border-white/15 px-3 text-[11px] tracking-[0.16em] uppercase opacity-80 hover:opacity-100">‹ {t("back")}</Link>
      <p className="mt-3 text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{kicker}</p>
      <h1 className="mt-2 font-display text-[clamp(2.2rem,8vw,3.2rem)] leading-[0.95]">{title}</h1>
      {lead && <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed opacity-75">{lead}</p>}
    </header>
  );
}

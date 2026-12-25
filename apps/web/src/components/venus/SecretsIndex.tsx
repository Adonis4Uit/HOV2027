import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";
import { SECRET, type SecretKind } from "@/lib/secrets";
import type { SheetPics } from "./VenusSheet";

/** The door to the secrets of Venus: a big picture for each one that is open. */
export async function SecretsIndex({ open, pics, app }: { open: SecretKind[]; pics: SheetPics; app?: boolean }) {
  const t = await getTranslations("Secrets"), base = app ? "/hovapp/secrets" : "/venus/secrets";
  return (
    <div className="space-y-12 md:space-y-16">
      <header className="max-w-3xl"><h1 className="font-display text-[clamp(2.9rem,9vw,5.8rem)] leading-[0.92] text-balance">{t("title")}</h1><p className="mt-6 max-w-xl text-[18px] leading-relaxed opacity-85">{t("lead")}</p></header>
      <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-6">{open.map((k, i) => (
        <li key={k} className={cn(i % 5 < 2 ? "lg:col-span-3" : "lg:col-span-2", open.length === 6 && i === 5 && "lg:col-span-6")}>
          <Link href={`${base}/${k}`} className="group block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="block overflow-hidden rounded-[22px] bg-current/[0.05]"><img {...lightImg(pics[SECRET[k].sign][SECRET[k].pic], 828)} alt="" loading={i < 2 ? "eager" : "lazy"} className={cn("aspect-[4/3] w-full object-cover object-[50%_18%] transition-transform duration-700 group-hover:scale-[1.04]", i % 5 < 2 && "lg:aspect-[16/10]", open.length === 6 && i === 5 && "lg:aspect-[24/8]")} /></span>
            <span className="mt-4 flex items-start gap-3"><Icon name={SECRET[k].icon} className="mt-1 h-6 w-6 shrink-0 text-gold" /><span className="min-w-0"><span className="block font-display text-[clamp(1.6rem,4.4vw,2.2rem)] leading-tight group-hover:text-gold">{t(`k.${k}.t`)}</span><span className="mt-1 block max-w-md text-[16.5px] leading-snug opacity-75">{t(`k.${k}.n`)}</span></span></span>
          </Link>
        </li>
      ))}</ul>
    </div>
  );
}

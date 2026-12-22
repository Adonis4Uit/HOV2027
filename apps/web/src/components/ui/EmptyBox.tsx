import Image from "next/image";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** An empty list, always the same: a sign, one sentence, and where to go now. */
export function EmptyBox({ icon = "venus", image, title, text, href, cta, className, children }: { icon?: IconName; /** A picture in place of the sign. */ image?: string; title: React.ReactNode; text?: React.ReactNode; href?: string; cta?: React.ReactNode; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col items-center rounded-3xl border border-dashed border-hairline px-6 py-10 text-center md:py-14", className)}>
      {image ? (
        <span aria-hidden className="relative block h-32 w-32 overflow-hidden rounded-full ring-1 ring-hairline"><Image src={image} alt="" fill sizes="128px" className="object-cover" /></span>
      ) : (
        <span aria-hidden className="grid h-12 w-12 place-items-center rounded-full border border-gold/50 text-gold"><Icon name={icon} className="h-5 w-5" /></span>
      )}
      <p className="mt-5 max-w-md font-display text-2xl leading-snug text-balance">{title}</p>
      {text && <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{text}</p>}
      {href && cta && <Link href={href} className="mt-6 inline-flex min-h-12 items-center justify-center bg-ink px-7 text-[11px] tracking-[0.22em] text-bg uppercase transition-colors hover:bg-plum">{cta}</Link>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

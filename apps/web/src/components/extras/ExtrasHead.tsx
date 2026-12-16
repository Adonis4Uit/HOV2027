import { Icon, type IconName } from "@/components/icons/Icon";

/** The calm header of the extra pages (auctions, looks, care, birthday…). */
export function ExtrasHead({ kicker, title, lead, icon = "star", children }: { kicker: string; title: string; lead?: string; icon?: IconName; children?: React.ReactNode }) {
  return (
    <header className="mx-auto max-w-[1100px] px-6 pt-14 pb-10 md:pt-20">
      <p className="hov-rise flex items-center gap-2 text-[11px] tracking-[0.32em] text-gold uppercase"><Icon name={icon} className="h-4 w-4" /> {kicker}</p>
      <h1 className="mt-4 font-display text-[clamp(2.4rem,6vw,4.6rem)] leading-[0.95] tracking-[-0.02em] text-balance">
        <span className="hov-mask"><span>{title}</span></span>
      </h1>
      {lead && <p className="hov-rise mt-5 max-w-2xl text-[15px] leading-relaxed text-muted [animation-delay:160ms]">{lead}</p>}
      {children && <div className="hov-rise mt-7 flex flex-wrap gap-3 [animation-delay:240ms]">{children}</div>}
    </header>
  );
}

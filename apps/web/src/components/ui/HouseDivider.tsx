import { cn } from "@/lib/cn";

/**
 * The divider of the house: two golden threads that thin out towards the edges, a small seal with ♀ in the middle, a bead and a
 * lozenge on each side. `label` writes a short word under it. Used between big blocks of a page.
 */
export function HouseDivider({ className, label }: { className?: string; label?: string }) {
  const side = (flip: boolean) => (
    <span className={cn("flex min-w-0 flex-1 items-center", flip && "-scale-x-100")}>
      <span className="h-px flex-1 bg-[linear-gradient(90deg,transparent,#C9A46A)]" />
      <span className="mx-2 h-1 w-1 rounded-full bg-[#C9A46A]" />
      <span className="h-2 w-2 rotate-45 border border-[#C9A46A] bg-[radial-gradient(circle_at_35%_30%,#fff3cf,#C9A46A)]" />
      <span className="ml-2 h-px w-7 bg-[#C9A46A] sm:w-12" />
    </span>
  );
  return (
    <div role="separator" aria-label={label} className={cn("mx-auto w-full max-w-[1440px] hov-x", className)}>
      <div aria-hidden className="mx-auto flex max-w-[860px] items-center gap-3">
        {side(false)}
        <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#C9A46A] bg-bg font-display text-[22px] leading-none text-[#A8782F] shadow-[0_0_0_4px_var(--color-bg),0_0_0_5px_rgba(201,164,106,.45)] dark:text-[#E3C98F]">♀{"\uFE0E"}</span>
        {side(true)}
      </div>
      {label && <p className="mt-3 text-center text-[13px] tracking-[0.12em] text-muted">{label}</p>}
    </div>
  );
}

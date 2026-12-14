import { Button } from "@/components/ui/Button";
import { Kicker } from "@/components/ui/Kicker";

export function SectionHead({
  kicker,
  title,
  href,
  cta,
}: {
  kicker: string;
  title: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="mb-12 grid grid-cols-12 items-end gap-x-6 border-t border-ink pt-5">
      <div className="col-span-12 md:col-span-9">
        <Kicker>{kicker}</Kicker>
        <h2 className="hov-reveal mt-3 font-display text-[clamp(2.4rem,4.4vw,4rem)] leading-[1] tracking-[-0.015em]">{title}</h2>
      </div>
      {href && cta && (
        <div className="col-span-12 mt-6 md:col-span-3 md:mt-0 md:text-right">
          <Button href={href} variant="link">
            {cta} <span aria-hidden>→</span>
          </Button>
        </div>
      )}
    </div>
  );
}

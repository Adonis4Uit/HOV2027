import { cn } from "@/lib/cn";
import { LOGO_PATH, LOGO_VIEWBOX, MARK_PATH, MARK_VIEWBOX } from "./paths";

/** The full House of Venus logo. Inherits the text colour: ink on ivory, ivory on Nocturne. */
export function Logo({ className, title = "House of Venus" }: { className?: string; title?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} fill="currentColor" role="img" aria-label={title} className={cn("block", className)}>
      <path fillRule="evenodd" d={LOGO_PATH} />
    </svg>
  );
}

/** The mini logo: the S with the Venus glyph, taken from the full logo. Favicon, avatars, small spaces. */
export function Mark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox={MARK_VIEWBOX}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("block", className)}
    >
      <path fillRule="evenodd" d={MARK_PATH} />
    </svg>
  );
}

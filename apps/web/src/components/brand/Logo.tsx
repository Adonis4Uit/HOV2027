import { cn } from "@/lib/cn";
import { LOGO_VIEWBOX, MARK_PATH, MARK_VIEWBOX } from "./paths";

/**
 * The drawings live once in /brand/hov-logo-1.svg, kept by the browser: written inside every page they weighed 41 KB each
 * time (the tarot page, with the logo on the back of 22 cards, carried a megabyte of it). They still take the colour of the text.
 * If the drawing ever changes, give the file a new number: browsers keep the old one for a year.
 */
const FILE = "/brand/hov-logo-1.svg";

/** The full House of Venus logo. Inherits the text colour: ink on ivory, ivory on Nocturne. */
export function Logo({ className, title = "House of Venus" }: { className?: string; title?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} fill="currentColor" role="img" aria-label={title} className={cn("block", className)}>
      <use href={`${FILE}#logo`} />
    </svg>
  );
}

/** The mini logo: the S with the Venus glyph, taken from the full logo. `inline`: drawn in the page itself, for the very first frame. */
export function Mark({ className, title, inline }: { className?: string; title?: string; inline?: boolean }) {
  return (
    <svg
      viewBox={MARK_VIEWBOX}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("block", className)}
    >
      {inline ? <path fillRule="evenodd" d={MARK_PATH} /> : <use href={`${FILE}#mark`} />}
    </svg>
  );
}

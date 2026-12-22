/** Play / pause drawn as shapes: the text characters become coloured emoji on some phones. */
export function PlayMark({ on, className = "h-4 w-4" }: { on: boolean; className?: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden fill="currentColor" className={className}>{on ? <><rect x="5" y="4" width="5" height="16" rx="1.4" /><rect x="14" y="4" width="5" height="16" rx="1.4" /></> : <path d="M7 4.6v14.8c0 1 1.1 1.6 2 1.1l12-7.4c.8-.5.8-1.7 0-2.2L9 3.5c-.9-.5-2 .1-2 1.1Z" />}</svg>;
}

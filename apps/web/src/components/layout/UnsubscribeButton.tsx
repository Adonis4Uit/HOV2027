"use client";
import { useState } from "react";

export function UnsubscribeButton({ token, labels }: { token: string; labels: { button: string; done: string; invalid: string; wait: string } }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "invalid">(/^[0-9a-f-]{36}$/i.test(token) ? "idle" : "invalid");
  if (state === "done") return <p className="mt-10 border-l-2 border-gold py-2 pl-4 text-left">{labels.done}</p>;
  if (state === "invalid") return <p className="mt-10 text-sm text-muted">{labels.invalid}</p>;
  return (
    <button
      type="button"
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        const r = await fetch(`/api/unsubscribe?t=${encodeURIComponent(token)}`, { method: "POST" }).then((x) => x.json()).catch(() => null);
        setState(r?.ok ? (r.removed ? "done" : "invalid") : "idle");
      }}
      className="mt-10 inline-flex h-12 items-center bg-ink px-8 text-[11px] tracking-[0.25em] text-bg uppercase"
    >
      {state === "busy" ? labels.wait : labels.button}
    </button>
  );
}

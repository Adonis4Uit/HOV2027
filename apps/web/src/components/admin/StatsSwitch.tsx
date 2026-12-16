"use client";
import { useState, useTransition } from "react";
import { setSetting } from "@/lib/actions/admin";
import { useToast } from "./Toaster";

export function StatsSwitch({ initial, label, saved }: { initial: boolean; label: string; saved: string }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={on}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.checked;
          setOn(v);
          start(async () => {
            const r = await setSetting("analytics", { enabled: v });
            toast(r.ok ? saved : r.error ?? "error", r.ok ? "ok" : "error");
          });
        }}
      />
      {label}
    </label>
  );
}

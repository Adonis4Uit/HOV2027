"use client";
// The question the visitor is thinking of, shared by the parts of one page (N48, 26): written once, found again when she keeps the reading. Memory only.
import { useSyncExternalStore } from "react";
let q = "";
const ears = new Set<() => void>();
export const setQuestion = (v: string) => { q = v.slice(0, 240); ears.forEach((f) => f()); };
export const useQuestion = () => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => q, () => "");

"use client";
/** H45 (N102): writing by speaking. The browser's own speech service turns the voice into words; nothing is recorded and nothing passes from our server. */
import { useCallback, useEffect, useRef, useState } from "react";

type Alt = { transcript: string }; type Res = { isFinal: boolean; 0: Alt; length: number };
type Rec = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { resultIndex: number; results: ArrayLike<Res> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null; start: () => void; stop: () => void; abort: () => void };
const TAG: Record<string, string> = { pl: "pl-PL", en: "en-GB", it: "it-IT" };
const maker = () => { const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
/** A spoken sentence joined to what is already written: a space, and a capital letter after a full stop. */
export function joinSaid(before: string, said: string) {
  const s = said.trim(); if (!s) return before;
  const open = !before.trim() || /[.!?…]\s*$/.test(before) || /\n\s*$/.test(before);
  return `${before}${before && !/\s$/.test(before) ? " " : ""}${open ? s[0]!.toLocaleUpperCase() + s.slice(1) : s}`;
}
/** Only one field listens at a time. */
let live: (() => void) | null = null;
export function useDictate(locale: string, onSaid: (t: string) => void) {
  const [can, setCan] = useState(false), [on, setOn] = useState(false), [now, setNow] = useState(""), [bad, setBad] = useState<"" | "mic" | "net">(""), rec = useRef<Rec | null>(null), want = useRef(false), say = useRef(onSaid);
  useEffect(() => { setCan(!!maker()); }, []);
  useEffect(() => { say.current = onSaid; });
  const stop = useCallback(() => { want.current = false; rec.current?.stop(); setOn(false); setNow(""); if (live) live = null; }, []);
  const start = useCallback(() => {
    const R = maker(); if (!R) return;
    live?.(); live = stop; setBad(""); want.current = true;
    const go = () => {
      const r = new R(); rec.current = r; r.lang = TAG[locale] ?? "pl-PL"; r.continuous = true; r.interimResults = true;
      r.onresult = (e) => { let soft = ""; for (let k = e.resultIndex; k < e.results.length; k++) { const x = e.results[k]!; if (x.isFinal) say.current(x[0].transcript); else soft += x[0].transcript; } setNow(soft.trim()); };
      r.onerror = (e) => { if (["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"].includes(e.error)) { want.current = false; setBad("mic"); setOn(false); } else if (e.error === "network") { want.current = false; setBad("net"); setOn(false); } };
      // After a silence the browser closes by itself: it opens again until she says stop.
      r.onend = () => { if (want.current && rec.current === r) setTimeout(() => { if (want.current && rec.current === r) go(); }, 250); };
      try { r.start(); setOn(true); } catch { setBad("mic"); }
    };
    go();
  }, [locale, stop]);
  useEffect(() => () => { want.current = false; rec.current?.abort(); }, []);
  return { can, on, now, bad, start, stop };
}

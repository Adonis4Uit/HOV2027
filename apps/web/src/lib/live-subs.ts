"use client";
/**
 * H3 (N102): live subtitles at the table. The browser of whoever reads turns her voice into words (its own speech service, not ours) and the words go through the channel of the table:
 * nothing is kept in the database. The other side reads them, also in another language (function «hov-ask», op «line» with a text).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveMsg, LiveView } from "./live";
import { supabaseBrowser } from "./supabase/client";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase/config";
import type { Lang } from "./tarot";

export type Sub = { i: number; t: string; end: boolean; l: Lang; at: number };
type Alt = { transcript: string }; type Res = { isFinal: boolean; 0: Alt; length: number };
type Rec = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { resultIndex: number; results: ArrayLike<Res> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null; start: () => void; stop: () => void; abort: () => void };
const TAG: Record<Lang, string> = { pl: "pl-PL", en: "en-GB", it: "it-IT" };
const maker = () => { const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
export const canCaption = () => typeof window !== "undefined" && !!maker();

/** The side that speaks. `bad`: the browser refused the microphone, or does not know how. */
export function useCaptions(send: (m: LiveMsg) => void) {
  const [on, setOn] = useState(false), [bad, setBad] = useState(false), [said, setSaid] = useState(""), [lang, setLang] = useState<Lang>("pl"), rec = useRef<Rec | null>(null), want = useRef(false), n = useRef(Date.now() % 100_000), last = useRef(0), speak = useRef<Lang>("pl");
  const stop = useCallback(() => { want.current = false; rec.current?.stop(); rec.current = null; setOn(false); setSaid(""); send({ k: "sub", i: -1, t: "", end: true, l: speak.current }); }, [send]);
  const start = useCallback((l: Lang) => {
    const R = maker(); if (!R) { setBad(true); return; }
    rec.current?.abort(); speak.current = l; setLang(l); setBad(false); want.current = true;
    const go = () => {
      const r = new R(); rec.current = r; r.lang = TAG[l]; r.continuous = true; r.interimResults = true;
      r.onresult = (e) => { for (let k = e.resultIndex; k < e.results.length; k++) { const x = e.results[k]!, t = x[0].transcript.trim(); if (!t) continue; setSaid(t); if (x.isFinal || Date.now() - last.current > 280) { last.current = Date.now(); send({ k: "sub", i: n.current, t: t.slice(-400), end: x.isFinal, l }); } if (x.isFinal) n.current += 1; } };
      r.onerror = (e) => { if (["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"].includes(e.error)) { want.current = false; setBad(true); setOn(false); } };
      // The browser closes by itself after a silence: it opens again until she says stop.
      r.onend = () => { if (want.current && rec.current === r) setTimeout(() => { if (want.current && rec.current === r) go(); }, 250); };
      try { r.start(); setOn(true); } catch { setBad(true); }
    };
    go();
  }, [send]);
  useEffect(() => () => { want.current = false; rec.current?.abort(); }, []);
  return { on, bad, said, lang, start, stop };
}
/** The side that reads: the last sentences, the newest while it is being said. */
export function useSubs() {
  const [list, setList] = useState<Sub[]>([]), hear = useCallback((m: LiveMsg) => { if (m.k !== "sub") return; if (m.i < 0) { setList([]); return; } setList((o) => [...o.filter((x) => x.i !== m.i).slice(-5), { i: m.i, t: m.t, end: m.end, l: m.l, at: Date.now() }]); }, []);
  return { list, hear };
}
/** Words said aloud in another language; they are translated and forgotten. */
export async function sayIn(v: Pick<LiveView, "id" | "key">, text: string, lang: Lang): Promise<string | null> {
  try {
    const { data } = await supabaseBrowser().auth.getSession(), tok = data.session?.access_token; if (!tok) return null;
    const r = await fetch(`${SUPABASE_URL}/functions/v1/hov-ask`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${tok}` }, body: JSON.stringify({ op: "line", table: v.id, key: v.key, text, lang }), signal: AbortSignal.timeout(20_000) });
    const j = (await r.json()) as { ok?: boolean; text?: string }; return j.ok && j.text ? j.text : null;
  } catch { return null; }
}

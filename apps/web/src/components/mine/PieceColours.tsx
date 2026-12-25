"use client";
import { colourHex } from "@/lib/colour-names";
import { KeepColour } from "./KeepColour";

/** The colours written on a piece, each with its way into the drawer (C34). */
export function PieceColours({ text, from }: { text: string; from: string }) {
  const list = text.split(/[,;/&+]/).map((x) => x.trim()).map((n) => ({ n, hex: colourHex(n) })).filter((x): x is { n: string; hex: string } => !!x.hex).slice(0, 4);
  if (!list.length) return null;
  return <span className="mt-1.5 flex flex-wrap gap-x-4">{list.map((c) => <span key={c.n} className="flex items-center gap-2"><span aria-hidden className="h-7 w-7 rounded-full border border-current/20" style={{ background: c.hex }} /><KeepColour words hex={c.hex.toLowerCase()} name={c.n} from={from} /></span>)}</span>;
}

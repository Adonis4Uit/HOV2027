"use client";
import { colourHex } from "@/lib/colour-names";
import { KeepColour } from "./KeepColour";

/** The colours written on a piece, each with its way into the drawer (C34). */
export function PieceColours({ text, from }: { text: string; from: string }) {
  const list = text.split(/[,;/&+]/).map((x) => x.trim()).map((n) => ({ n, hex: colourHex(n) })).filter((x): x is { n: string; hex: string } => !!x.hex).slice(0, 4);
  if (!list.length) return null;
  return <span className="mt-2.5 mb-1 flex flex-wrap gap-2.5">{list.map((c) => <KeepColour key={c.n} words hex={c.hex.toLowerCase()} name={c.n} named={list.length > 1} from={from} />)}</span>;
}

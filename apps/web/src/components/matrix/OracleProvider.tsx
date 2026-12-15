"use client";
import { createContext, useContext } from "react";
import { meaningIn, NUMBERS } from "@/lib/numbers";
import { ARCANA, arcanumIn } from "@/lib/tarot";
import type { OracleData } from "@/lib/oracle";

const Ctx = createContext<OracleData>({ arcana: ARCANA, numbers: NUMBERS });

/** Hands the edited deck and number meanings to the Oracle's interactive pages. */
export function OracleProvider({ value, children }: { value: OracleData; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useOracle() {
  const o = useContext(Ctx);
  return { ...o, arcanum: (n: number) => arcanumIn(o.arcana, n), meaning: (n: number) => meaningIn(o.numbers, n) };
}

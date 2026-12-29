"use client";
import { useEffect, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { matrixPro } from "@/lib/matrix-pro";
/** The card at the centre of her Matrix, when the date of birth is known: the first one the desk card proposes. */
export function useMyBirth(): number | null {
  const b = useBirth(), [n, set] = useState<number | null>(null);
  useEffect(() => { if (b.ready && b.date) set(matrixPro(b.date).E); }, [b.ready, b.date]);
  return n;
}

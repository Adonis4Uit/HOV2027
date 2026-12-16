"use client";
import { DateNight } from "./DateNight";
import { VenusCompat } from "./VenusCompat";

/** The two Venus pickers with the couple styling under the verdict. */
export function DateNightStudio({ signs, cover, shop }: { signs: Record<string, string>; cover?: string; shop: boolean }) {
  return <VenusCompat signs={signs} cover={cover} extra={(a, b) => <DateNight a={a} b={b} signs={signs} shop={shop} />} />;
}

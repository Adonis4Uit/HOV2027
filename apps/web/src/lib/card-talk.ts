import "server-only";
import type { CardTalk } from "@/components/tarot/AskCard";
import { getEnergies } from "./energies";
import { pickLang } from "./tarot";

/** What the 22 arcana answer in «Ask the card», in one language (with the edits of Admin › Oracle › Energies). */
export async function cardTalk(locale: string): Promise<CardTalk> {
  const l = pickLang(locale), all = await getEnergies();
  return Object.fromEntries(Object.entries(all).map(([n, e]) => [Number(n), { plus: e.plus[l], minus: e.minus[l], love: e.love[l], money: e.money[l], aff: e.aff[l] }]));
}

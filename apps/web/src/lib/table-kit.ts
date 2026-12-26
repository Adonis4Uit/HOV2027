import "server-only";
import { signNames } from "./i18n-helpers";
import { libSheets } from "./library";
import { getSettings } from "./settings";
import type { Lang } from "./tarot";
import { openSpreads } from "./tarot-rooms";

/** What the astrologer's table needs: the names of the 78 cards and the spreads that are open. */
export async function tableKit(L: Lang) {
  const [{ tarotRooms }, { signs }] = await Promise.all([getSettings(), signNames()]);
  return {
    signs, cards: libSheets(L, signs).filter((x) => x.group === "tarot").map((x) => x.name),
    spreads: (["classic", "couture"] as const).flatMap((r) => (tarotRooms[r].on ? openSpreads(tarotRooms, r).filter((x) => !x.grow).map((x) => ({ id: x.id, room: r, name: x.name[L], n: x.pos.length, duo: !!x.duo })) : [])),
  };
}

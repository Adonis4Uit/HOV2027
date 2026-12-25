/** B29: the addresses of a member (member_items, kind «address»), used in the account, in the HOV APP and at the checkout. */
export const POINT_NETS = ["InPost", "ORLEN Paczka", "DPD Pickup", "DHL POP", "other"] as const;
export type PointNet = (typeof POINT_NETS)[number];
export type Address = {
  /** How she calls it. */ l: string;
  /** home = an address, point = a pick-up point or a parcel locker. */ t: "home" | "point";
  name?: string; phone?: string; line1?: string; line2?: string; city?: string; postcode?: string; country?: string;
  net?: string; code?: string; /** The one the checkout proposes first. */ fav?: boolean; /** A friend's address: a present. */ gift?: boolean;
};
export const MAX_ADDRESSES = 20;
/** An example of the code of each network, and the page where that network shows its points. */
export const NET_INFO: Record<PointNet, { code: string; map?: string }> = {
  InPost: { code: "WAW01A", map: "https://inpost.pl/znajdz-paczkomat" },
  "ORLEN Paczka": { code: "106088", map: "https://orlenpaczka.pl/pokaz-punkty" },
  "DPD Pickup": { code: "PL11033", map: "https://www.dpd.com/pl/pl/dpd-pickup/znajdz-punkt-dpd-pickup/" },
  "DHL POP": { code: "1020384", map: "https://www.dhl.com/pl-pl/parcel/dla-ciebie/odbior/punkt.html" },
  other: { code: "A-12" },
};
const s = (v: unknown, n = 160) => String(v ?? "").trim().slice(0, n);
export function cleanAddress(a: Partial<Address>): Address {
  const t = a.t === "point" ? "point" : "home", out: Address = { l: s(a.l, 40), t };
  for (const k of ["name", "phone", "city", "postcode", ...(t === "point" ? (["net", "code"] as const) : (["line1", "line2", "country"] as const))] as const) { const v = s(a[k as "name"]); if (v) out[k as "name"] = v; }
  if (a.fav) out.fav = true;
  if (a.gift) out.gift = true;
  return out;
}
export const addressReady = (a: Address) => (a.t === "point" ? !!a.code && !!a.city : !!a.line1 && !!a.city && !!a.postcode);
/** The first line as it is written on an order: the street, or the network with the code of the point. */
export const addressLine = (a: Address) => (a.t === "point" ? [a.net === "other" ? "" : a.net, a.code].filter(Boolean).join(" ") : [a.line1, a.line2].filter(Boolean).join(", "));
/** The fields of the checkout. */
export const orderFields = (a: Address): Record<string, string> => ({
  name: a.name ?? "", phone: a.phone ?? "", line1: a.t === "point" ? addressLine(a) : (a.line1 ?? ""), line2: a.t === "point" ? "" : (a.line2 ?? ""), city: a.city ?? "", postcode: a.postcode ?? "",
  country: a.country || (a.t === "point" ? "Polska" : ""), ...(a.t === "point" ? { point: a.code ?? "", net: a.net ?? "" } : {}),
});

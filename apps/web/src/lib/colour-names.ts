/** Colour names written on the pieces (Admin › Products › Colour), in any of the three languages, as hex. */
const NAMES: [RegExp, string][] = [
  [/black|czarn|nero|nera/, "#111114"], [/white|biał|bianc/, "#F7F6F2"], [/ivory|kość|avorio/, "#F1E9D6"], [/cream|krem|crema|panna/, "#EFE3C8"],
  [/champagne|szampan/, "#E6D3AE"], [/camel|wielbłąd|cammell/, "#B8885A"], [/cognac|koniak/, "#8E4A24"], [/brown|brąz|marron/, "#6B4430"],
  [/beige|beż|beige/, "#D8C4A6"], [/gold|złot|oro/, "#C9A24B"], [/silver|srebr|argent/, "#C4C6CC"], [/grey|gray|szar|grigi/, "#8C8D91"],
  [/dusty rose|pudrow|rosa antico/, "#C99A9E"], [/pink|róż|rosa/, "#E7A3B6"], [/lilac|liliow|lilla/, "#C3A6D4"], [/violet|fiolet|viola/, "#6B3F8E"],
  [/plum|śliw|prugna/, "#5E2A4A"], [/burgundy|bordo|bordeaux/, "#6E1F2B"], [/red|czerw|rosso|rossa/, "#B3202E"], [/coral|koral|corallo/, "#F07F6A"],
  [/orange|pomarańcz|arancio/, "#E07A2E"], [/yellow|żółt|giall/, "#E9C24A"], [/olive|oliwk|oliva/, "#6B7A2A"], [/emerald|szmaragd|smeraldo/, "#1F6B4A"],
  [/green|zielon|verde/, "#3E7A4F"], [/teal|morsk|petrolio/, "#2F6D6E"], [/turquoise|turkus|turchese/, "#3AAFA9"], [/navy|granat|blu notte|midnight/, "#1B2A4A"],
  [/blue|niebiesk|blu|azzurr/, "#3B6CB5"], [/sky|błękit|celeste/, "#8FB6DD"],
];
export function colourHex(name: string | null | undefined): string | null {
  const n = (name ?? "").toLowerCase();
  if (!n) return null;
  for (const [re, hex] of NAMES) if (re.test(n)) return hex;
  return null;
}

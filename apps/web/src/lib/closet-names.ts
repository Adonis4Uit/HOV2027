/**
 * The types of the wardrobe are short («da giorno», «na ramię») because their buttons stand under the kind («Abito», «Torebka»).
 * Alone, in a title, they need the noun in front: «Abito da giorno», «Torebka na ramię». English names are already whole.
 */
const NOUN: Record<string, Record<string, string>> = {
  it: { daydress: "abito", evening: "abito", knitdress: "abito", handbag: "borsa", shoulderbag: "borsa", crossbody: "borsa", travelbag: "borsa", hairpiece: "accessorio", shapewear: "intimo", skiwear: "completo" },
  pl: { daydress: "sukienka", evening: "sukienka", shirtdress: "sukienka", knitdress: "sukienka", slipdress: "sukienka", handbag: "torebka", shoulderbag: "torebka", travelbag: "torba", raincoat: "kurtka", hairpiece: "ozdoba", shapewear: "bielizna", coverup: "sukienka", skiwear: "strój" },
};
/** `text` is the short name in that language. If the owner already wrote the noun in Admin › Texts, it is not added twice. */
export const pieceName = (locale: string, type: string | null | undefined, text: string) => { const n = NOUN[locale]?.[type ?? ""]; return n && !text.toLowerCase().startsWith(n) ? `${n} ${text}` : text; };

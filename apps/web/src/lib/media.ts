import type { StaticImageData } from "next/image";
import heroTrenchEclipse from "../../public/media/hero/hero-trench-eclipse.jpg";
import p1987SilkCorsetGown from "../../public/media/products/1987-silk-corset-gown.jpg";
import p1996LeatherTrench from "../../public/media/products/1996-leather-trench.jpg";
import p1974FauxFurCoat from "../../public/media/products/1974-faux-fur-coat.jpg";
import p2003SatinSlip from "../../public/media/products/2003-satin-slip.jpg";
import p1969SpaceAgeShift from "../../public/media/products/1969-space-age-shift.jpg";
import p1985TuxedoBlazer from "../../public/media/products/1985-tuxedo-blazer.jpg";
import p1978CamelCashmereCoat from "../../public/media/products/1978-camel-cashmere-coat.jpg";
import p1992ChantillyLaceBlouse from "../../public/media/products/1992-chantilly-lace-blouse.jpg";
import p1965GraphicSilkScarf from "../../public/media/products/1965-graphic-silk-scarf.jpg";
import p1976SuedeSafariJacket from "../../public/media/products/1976-suede-safari-jacket.jpg";
import p1958TaffetaCocktailDress from "../../public/media/products/1958-taffeta-cocktail-dress.jpg";
import p1999LinenShirtDress from "../../public/media/products/1999-linen-shirt-dress.jpg";
import p1983GoldLameGown from "../../public/media/products/1983-gold-lame-gown.jpg";
import p1990CashmereTurtleneck from "../../public/media/products/1990-cashmere-turtleneck.jpg";
import p2001ChiffonMaxi from "../../public/media/products/2001-chiffon-maxi.jpg";
import aquarius from "../../public/media/venus/aquarius.jpg";
import aries from "../../public/media/venus/aries.jpg";
import cancer from "../../public/media/venus/cancer.jpg";
import capricorn from "../../public/media/venus/capricorn.jpg";
import gemini from "../../public/media/venus/gemini.jpg";
import leo from "../../public/media/venus/leo.jpg";
import libra from "../../public/media/venus/libra.jpg";
import pisces from "../../public/media/venus/pisces.jpg";
import sagittarius from "../../public/media/venus/sagittarius.jpg";
import scorpio from "../../public/media/venus/scorpio.jpg";
import taurus from "../../public/media/venus/taurus.jpg";
import virgo from "../../public/media/venus/virgo.jpg";

/**
 * Editorial imagery, stored in `public/media/` (generated on Higgsfield, job ids in
 * docs or commit history). Static imports give next/image the intrinsic size and an
 * automatic blur placeholder. Product images move to the CMS/DB once the catalogue is live.
 */
export const MEDIA = {
  hero: {
    // Higgsfield job 44a8277b-6ee3-47a1-bcd0-d50d5369f6e4: leather trench, champagne fur, eclipse halo.
    src: heroTrenchEclipse,
    alt: "Model in profile wearing a vintage leather trench with a champagne fur collar over a satin slip, against a dark plum eclipse halo",
  },
} as const;

/** Product photography keyed by product slug (stock photos from Unsplash, sample catalogue). */
export const PRODUCT_IMAGES: Record<string, StaticImageData> = {
  "1987-silk-corset-gown": p1987SilkCorsetGown,
  "1996-leather-trench": p1996LeatherTrench,
  "1974-faux-fur-coat": p1974FauxFurCoat,
  "2003-satin-slip": p2003SatinSlip,
  "1969-space-age-shift": p1969SpaceAgeShift,
  "1985-tuxedo-blazer": p1985TuxedoBlazer,
  "1978-camel-cashmere-coat": p1978CamelCashmereCoat,
  "1992-chantilly-lace-blouse": p1992ChantillyLaceBlouse,
  "1965-graphic-silk-scarf": p1965GraphicSilkScarf,
  "1976-suede-safari-jacket": p1976SuedeSafariJacket,
  "1958-taffeta-cocktail-dress": p1958TaffetaCocktailDress,
  "1999-linen-shirt-dress": p1999LinenShirtDress,
  "1983-gold-lame-gown": p1983GoldLameGown,
  "1990-cashmere-turtleneck": p1990CashmereTurtleneck,
  "2001-chiffon-maxi": p2001ChiffonMaxi,
};

export type PhotoCredit = { id: string; name: string; username: string };

/** Unsplash licence: credit the photographer and link back with referral UTM parameters. */
export const PRODUCT_CREDITS: Record<string, PhotoCredit> = {
  "1987-silk-corset-gown": { id: "PFcm5b3GApU", name: "Nkululeko Mayiyane", username: "nkuleesparx" },
  "1996-leather-trench": { id: "doRVAGPKNjA", name: "Kateryna Hliznitsova", username: "kate_gliz" },
  "1974-faux-fur-coat": { id: "af61XekUZ20", name: "sammy swae", username: "sammyswae" },
  "2003-satin-slip": { id: "ctSY7BQeRm8", name: "Süheyl Burak", username: "suheylburak" },
  "1969-space-age-shift": { id: "0il3QtHsC9E", name: "Margo Evardson", username: "stadinstudio" },
  "1985-tuxedo-blazer": { id: "RPFSfKvl7oI", name: "Farzin Yarahmadi", username: "farzinyar" },
  "1978-camel-cashmere-coat": { id: "0gS2Ia5a-Pw", name: "The AW Creative", username: "theawguide" },
  "1992-chantilly-lace-blouse": { id: "F0wrxg_M_bs", name: "Juan Daniel Guzmán Zapata", username: "juandaniel" },
  "1965-graphic-silk-scarf": { id: "JGl6nH5XhMU", name: "Siora Photography", username: "siora18" },
  "1976-suede-safari-jacket": { id: "Ix6V5YIKr3g", name: "Konstantin Mishchenko", username: "meduzakos" },
  "1958-taffeta-cocktail-dress": { id: "Rbi4rCmZQJg", name: "Oswaldo Ibáñez", username: "itsmeoswaldo" },
  "1999-linen-shirt-dress": { id: "2-P-dXuUYYM", name: "Alejandro Morelos", username: "adro" },
  "1983-gold-lame-gown": { id: "SfgsJ4KWvGA", name: "John Ekow", username: "jaughnekow_" },
  "1990-cashmere-turtleneck": { id: "mU88MlEFcoU", name: "Valna Studio", username: "valnastudio" },
  "2001-chiffon-maxi": { id: "pxfVpJFXcO4", name: "McFollis", username: "thisismcfollis" },
};

const UTM = "utm_source=house_of_venus&utm_medium=referral";
export const unsplashProfileUrl = (c: PhotoCredit) => `https://unsplash.com/@${c.username}?${UTM}`;
export const unsplashHomeUrl = `https://unsplash.com/?${UTM}`;

/** One portrait per Venus sign archetype. */
export const VENUS_PORTRAITS: Record<string, StaticImageData> = {
  aries, taurus, gemini, cancer, leo, virgo, libra, scorpio, sagittarius, capricorn, aquarius, pisces,
};

/** Transit Drop capsule images by the sign Venus enters (Higgsfield 8229cb07, 3c544b9a, 53f8c68c). */
export { DROP_CAPSULES as DROP_IMAGES, JOURNAL_COVERS as JOURNAL_IMAGES } from "./imagery";


/**
 * The image to show for a piece: the bundled photo (with blur placeholder) when the first image
 * is one of ours, otherwise the uploaded URL from storage. Null means "photos coming soon".
 */
export function productImage(p: { slug: string; images?: string[] }, index = 0): StaticImageData | string | null {
  const src = p.images?.[index];
  if (index === 0 && (!src || src === `/media/products/${p.slug}.jpg`)) return PRODUCT_IMAGES[p.slug] ?? src ?? null;
  return src ?? null;
}

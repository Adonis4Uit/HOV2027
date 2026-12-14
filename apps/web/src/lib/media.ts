import type { StaticImageData } from "next/image";
import dropSagittarius from "../../public/media/drops/sagittarius-capsule.jpg";
import heroTrenchEclipse from "../../public/media/hero/hero-trench-eclipse.jpg";
import jCorsetry from "../../public/media/journal/corsetry-archive.jpg";
import jEarthWool from "../../public/media/journal/earth-venus-wool.jpg";
import jScorpio from "../../public/media/journal/venus-in-scorpio-wardrobe.jpg";
import p1974FauxFur from "../../public/media/products/1974-faux-fur-coat.jpg";
import p1987SilkCorset from "../../public/media/products/1987-silk-corset-gown.jpg";
import p1996LeatherTrench from "../../public/media/products/1996-leather-trench.jpg";
import p2003SatinSlip from "../../public/media/products/2003-satin-slip.jpg";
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

/** Product photography keyed by product slug (mock catalogue). */
export const PRODUCT_IMAGES: Record<string, StaticImageData> = {
  "1987-silk-corset-gown": p1987SilkCorset,
  "1996-leather-trench": p1996LeatherTrench,
  "1974-faux-fur-coat": p1974FauxFur,
  "2003-satin-slip": p2003SatinSlip,
};

/** One portrait per Venus sign archetype. */
export const VENUS_PORTRAITS: Record<string, StaticImageData> = {
  aries, taurus, gemini, cancer, leo, virgo, libra, scorpio, sagittarius, capricorn, aquarius, pisces,
};

/** Transit Drop capsule images by the sign Venus enters (Higgsfield 8229cb07). */
export const DROP_IMAGES: Partial<Record<string, StaticImageData>> = {
  sagittarius: dropSagittarius,
};

/** Journal covers by article slug (Higgsfield 80469504, a33167d4, 159151af). */
export const JOURNAL_IMAGES: Partial<Record<string, StaticImageData>> = {
  "venus-in-scorpio-wardrobe": jScorpio,
  "corsetry-archive": jCorsetry,
  "earth-venus-wool": jEarthWool,
};

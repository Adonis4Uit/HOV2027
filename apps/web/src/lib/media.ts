import heroTrenchEclipse from "../../public/media/hero/hero-trench-eclipse.jpg";

/**
 * Editorial imagery, stored in `public/media/`. Static imports give next/image
 * the intrinsic size and an automatic blur placeholder.
 */
export const MEDIA = {
  hero: {
    // Higgsfield job 44a8277b-6ee3-47a1-bcd0-d50d5369f6e4: leather trench, champagne fur, eclipse halo.
    src: heroTrenchEclipse,
    alt: "Model in profile wearing a vintage leather trench with a champagne fur collar over a satin slip, against a dark plum eclipse halo",
  },
} as const;

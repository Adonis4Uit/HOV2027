/**
 * Editorial imagery. Served from the Higgsfield CDN for now (allowed in
 * next.config.ts `images.remotePatterns`); move files to `public/media/` or
 * our own CDN before launch and only this map needs to change.
 */
export const MEDIA = {
  hero: {
    // Higgsfield job 44a8277b-6ee3-47a1-bcd0-d50d5369f6e4: leather trench, champagne fur, eclipse halo.
    src: "https://d8j0ntlcm91z4.cloudfront.net/user_3HVmAU1eEvf24zQzw9xAybCkpbq/hf_20261214_205213_44a8277b-6ee3-47a1-bcd0-d50d5369f6e4.png",
    alt: "Model in a vintage leather trench with a champagne fur collar, lit against a black eclipse halo",
  },
} as const;

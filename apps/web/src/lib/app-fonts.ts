import { Cinzel, Cormorant_Garamond, Inter_Tight, Italiana, Jost, Manrope, Playfair_Display, Unbounded } from "next/font/google";

/**
 * Typefaces the HOV APP designs can use (Admin › HOV APP › Design). Not preloaded: a browser downloads a
 * family only when the chosen design actually shows it.
 */
const cormorant = Cormorant_Garamond({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--font-app-cormorant", display: "swap", preload: false });
const playfair = Playfair_Display({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--font-app-playfair", display: "swap", preload: false });
const cinzel = Cinzel({ subsets: ["latin", "latin-ext"], variable: "--font-app-cinzel", display: "swap", preload: false });
const italiana = Italiana({ subsets: ["latin"], weight: "400", variable: "--font-app-italiana", display: "swap", preload: false });
const unbounded = Unbounded({ subsets: ["latin", "latin-ext"], variable: "--font-app-unbounded", display: "swap", preload: false });
const jost = Jost({ subsets: ["latin", "latin-ext"], variable: "--font-app-jost", display: "swap", preload: false });
const manrope = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-app-manrope", display: "swap", preload: false });
const inter = Inter_Tight({ subsets: ["latin", "latin-ext"], variable: "--font-app-inter", display: "swap", preload: false });

export const appFontClass = [cormorant, playfair, cinzel, italiana, unbounded, jost, manrope, inter].map((f) => f.variable).join(" ");

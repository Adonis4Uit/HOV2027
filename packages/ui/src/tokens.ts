/** House of Venus — design tokens (source of truth, mirrored in tokens.css). */
export const color = {
  light: {
    bg: "#F4EFE6",        // Ivory Silk
    surface: "#EBE4D8",   // Bone
    ink: "#141113",       // Ink
    muted: "#6F665C",     // Taupe Smoke
    hairline: "#D6CCBD",  // 1px rules
  },
  dark: {
    bg: "#0C0B0D",        // Abyss
    surface: "#17151A",   // Onyx Velvet
    ink: "#EDE6DA",       // Pearl
    muted: "#9A929E",     // Smoke
    hairline: "#2B2730",
  },
  accent: {
    gold: "#A8834F",      // Brushed Gold (light mode)
    goldDark: "#C9A46A",  // Brushed Gold (dark mode)
    plum: "#5E3F52",      // Dusty Plum
    celeste: "#9DB0C3",   // Celestial Haze
    rose: "#C4A09A",      // Venus Rose (sparingly)
  },
} as const;

export const font = {
  display: '"Bodoni Moda", "Didot", "Times New Roman", serif',
  sans: '"Inter Tight", "Helvetica Neue", Arial, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
} as const;

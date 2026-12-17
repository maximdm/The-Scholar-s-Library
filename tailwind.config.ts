import type { Config } from "tailwindcss";

/**
 * Tokens are transcribed from DESIGN.md (§2 and the Stitch-resolved palette).
 * Do not add ad-hoc hex values to components — add a named token here instead.
 *
 * ADR-0022: the material names are kept for component compatibility, but their
 * values are now the aged-paper palette. `ink` is the light page and `parchment`
 * is the dark text; a semantic-token migration is separate work.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#ece1c8",
        "ink-deep": "#e0d2b3",
        shelf: "#f3ead6",
        desk: "#fbf6e9",
        wood: "#e4d6b8",
        frame: "#d5c4a1",
        "surface-bright": "#c8b58c",
        parchment: "#26211d",
        faded: "#4f4639",
        outline: "#6e614b",
        "outline-quiet": "#c8b998",
        gold: "#755014",
        "gold-leaf": "#5d3f0c",
        "ink-on-gold": "#fbf6e9",
        "on-primary-container": "#fbf6e9",
        sand: "#e7d7b4",
        "sand-container": "#e4d3ae",
        blue: "#33507f",
        "blue-container": "#dbe4f5",
        rose: "#9e2b24",
        "rose-container": "#f4d9d5",
        green: "#3f6b3a",
        "green-container": "#dfe9d4",
      },
      fontFamily: {
        headline: ["var(--font-playfair)", "Georgia", "serif"],
        body: ["var(--font-source-serif)", "Georgia", "serif"],
        label: ["var(--font-public-sans)", "Arial", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.5rem",
        xl: "0.75rem",
        full: "9999px",
      },
    },
  },
  plugins: [],
};

export default config;

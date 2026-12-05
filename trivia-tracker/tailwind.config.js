import { readFileSync } from 'node:fs';

// Brand colours come from src/palette.json, synced from the toolkit's
// brand/palette.json before each build (scripts/sync-palette.mjs).
const palette = JSON.parse(readFileSync(new URL('./src/palette.json', import.meta.url), 'utf8'));

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        espresso: palette.dark,
        cream: palette.background,
        card: palette.surface,
        teal: palette.primary,
        gold: palette.highlight,
        coral: palette.alert,
        muted: palette.muted,
      },
      fontFamily: {
        display: ['Fraunces', 'serif'],
        body: ['Manrope', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

import { readFileSync } from 'node:fs';

// Brand colours come from src/palette.json, synced from the toolkit's
// brand/palette.json before each build (scripts/sync-palette.mjs).
const palette = JSON.parse(readFileSync(new URL('./src/palette.json', import.meta.url), 'utf8'));

// Mixes a colour with black (amount < 0) or white (amount > 0), from -1 to 1.
// Same formula as the toolkit's brand/palette.py.
const shade = (hex, amount) => {
  const target = amount > 0 ? 255 : 0;
  return '#' + [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16))
    .map((c) => Math.round(c + (target - c) * Math.abs(amount)).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Named by role, not by colour, so a palette change never makes a name wrong.
        dark: palette.dark,
        header: palette.header,
        cream: palette.background,
        card: palette.surface,
        primary: { DEFAULT: palette.primary, ink: shade(palette.primary, -0.3) },
        // `ink` is a darker tone for text and icons on cream or card,
        // where the bright colour alone is too faint to read.
        highlight: { DEFAULT: palette.highlight, ink: shade(palette.highlight, -0.45) },
        alert: { DEFAULT: palette.alert, ink: shade(palette.alert, -0.3) },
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

// Copies the brand colours from the toolkit site into src/palette.json.
// Runs before every dev start and build. If the site can't be reached,
// the app keeps the colours already saved in src/palette.json.
import { readFileSync, writeFileSync } from 'node:fs';

const PALETTE_URL = 'https://gimonschtur.github.io/tigutiguay_toolkit/brand/palette.json';
const ROLES = ['dark', 'header', 'background', 'surface', 'primary', 'highlight', 'alert', 'muted', 'highlightLight', 'border'];
const target = new URL('../src/palette.json', import.meta.url);

try {
  const response = await fetch(`${PALETTE_URL}?t=${Date.now()}`, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const raw = await response.json();
  const palette = {};
  for (const role of ROLES) {
    const hex = String(raw[role]?.hex ?? '').trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error(`"${role}" is missing or is not a 6-digit hex code`);
    palette[role] = hex.toUpperCase();
  }
  const next = JSON.stringify(palette, null, 2) + '\n';
  if (next !== readFileSync(target, 'utf8')) {
    writeFileSync(target, next);
    console.log('Palette updated from the toolkit site.');
  } else {
    console.log('Palette already up to date.');
  }
} catch (error) {
  console.warn(`Palette not synced (${error.message}). Using the saved colours in src/palette.json.`);
}

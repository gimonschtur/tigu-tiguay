# Trivia Score Tracker — Visual Design System

Reference for the app's visual identity. It uses the Tigu-Tiguay brand
palette (December 2026), which replaced the earlier Barako Coastal palette.
Use this to keep future mockups and UI decisions consistent.

The colours live in one file, `brand/palette.json` in the
[tigutiguay_toolkit](https://github.com/gimonschtur/tigutiguay_toolkit)
repo. The app, the toolkit site, the category icons, and the Google tools
all read from it. Change a colour there, not here.

---

## Color Palette

| Role | Hex | Name | Use |
|---|---|---|---|
| `dark` | `#253E35` | Forest green | Text — headings and body text on light backgrounds |
| `header` | `#264C78` | Deep blue | Header bars — top bar, persistent pane, bottom action bars |
| `background` | `#F5EBD7` | Warm cream | Primary background |
| `surface` | `#FBF6EC` | Light cream | Cards and panels on the cream background |
| `primary` | `#E94F37` | Tomato red | Primary action — "add point" button, positive scoring actions, links |
| `highlight` | `#F2B544` | Mustard | Highlight/emphasis — leaderboard #1 spot, top-team badges, key callouts |
| `alert` | `#E94F37` | Tomato red | Deduction/alert actions — point deduction button, warnings, delete |
| `muted` | `#5A6B80` | Slate blue | Secondary text — question counters, timestamps, helper labels |
| `highlightLight` | `#FCEDD0` | Pale mustard | Cells you type in (Google tools) |
| `border` | `#D9DEE5` | Pale slate | Card borders and dividers |

### Text tones for light backgrounds

Tomato and mustard are too bright to read as small text on cream. For text
and icons on `background` or `surface`, the app uses darker tones made from
the same colours:

| Token | Made from | Hex | Contrast on cream |
|---|---|---|---|
| `primary-ink` | Tomato red, 30% darker | `#A33727` | 5.7:1 |
| `highlight-ink` | Mustard, 45% darker | `#856425` | 4.6:1 |
| `alert-ink` | Tomato red, 30% darker | `#A33727` | 5.7:1 |

In the persistent pane, the leader's score chip uses a mustard fill with
forest-green text, and the active tab uses a light overlay.

### Semantic usage rules
- **Tomato red** = adding points / primary confirming actions, and also deductions (see the note below).
- **Tomato red** = deducting points / destructive or warning actions.

> **Open issue:** `primary` and `alert` are both tomato red, so adding and
> deducting points share a colour. The audit trail shows added points in forest
> green to keep the two apart.
- **Mustard** = status/rank highlight only (leaderboard leader, badges). Not a button colour. Put forest-green text on a mustard fill, never cream.
- **Deep blue** = header bars only, not buttons.
- **Forest green** = text and selected-tab fills, not buttons.
- Avoid using more than one accent (mustard/tomato) in the same interactive control — each colour maps to one meaning throughout the app.

### Contrast check

| Pair | Ratio | Result |
|---|---|---|
| Forest green text on cream | 9.8:1 | Pass |
| Slate blue text on cream | 4.6:1 | Pass |
| Cream text on deep blue (header bars) | 7.4:1 | Pass |
| Forest green text on mustard | 6.3:1 | Pass |
| Cream text on tomato red (buttons) | 3.2:1 | Large or bold text only |
| Mustard text on tomato red | 2.0:1 | Fail — don't use |

---

## Typography

| Role | Typeface | Notes |
|---|---|---|
| Display / headers | Fraunces | Warm serif with personality — round titles, category names, leaderboard headings |
| Body / UI / numerals | Manrope | Clean geometric sans — team names, labels, buttons, and all score numbers |

**Numerals rule:** All score values must use tabular figures (fixed-width
digits) so numbers don't visually shift as they update live — this matters
for legibility during fast-paced scoring.

---

## Layout Principles

- Warm cream base, with deep blue reserved for header bars (top bar, bottom persistent pane, bottom action bars) — not full-screen backgrounds. Display mode for the projector uses a full forest-green screen.
- Cards (team rows, question cards) sit on the cream background using the lighter `surface` colour, with soft rounded corners (~12px).
- One accent colour per interactive element — no gradients, no mixed accent buttons.
- Icons: simple outline style, no filled/decorative icon sets, to match the flat/clean aesthetic.

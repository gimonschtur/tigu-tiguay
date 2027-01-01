# Tech stack

All tools are free and open source (NFR-M07). Versions are the ranges in
`trivia-tracker/package.json`.

```mermaid
flowchart TB
    host["<b>Hosting</b><br/>Netlify: app site + docs site<br/>MkDocs Material builds these docs"]
    build["<b>Build</b><br/>Vite 8 + @vitejs/plugin-react<br/>Tailwind CSS 3 via PostCSS + Autoprefixer<br/>vite-plugin-pwa (Workbox)"]
    quality["<b>Quality</b><br/>oxlint · Node data-layer tests<br/>Playwright browser checks"]
    runtime["<b>Browser runtime</b><br/>React 19 · React Router 7 · lucide-react<br/>service worker + web manifest<br/>localStorage"]
    host -->|"runs the build on each push"| build
    quality -.->|"checks"| build
    build -->|"emits dist/ served to"| runtime
```

## Runtime libraries

| Package | Version | Job in this app |
|---|---|---|
| `react`, `react-dom` | ^19.2 | Components, state (`useState`, `useEffect`), rendering |
| `react-router-dom` | ^7.18 | `BrowserRouter`, route table in `App.jsx`, `useNavigate`, URL params, navigation state |
| `lucide-react` | ^1.41 | Outline icons (Home, Compass, Trophy, Users, MonitorPlay, …) |
| `vite-plugin-pwa` | ^1.3 | Generates `manifest.webmanifest` and a Workbox service worker (`registerType: autoUpdate`) |

## Build and quality tools

| Package | Version | Job |
|---|---|---|
| `vite` | ^8.2 | Dev server (`npm run dev`) and production bundle (`npm run build` → `dist/`) |
| `@vitejs/plugin-react` | ^6.1 | JSX transform and fast refresh |
| `tailwindcss` | ^3.4 | Utility classes; brand colours from `src/palette.json` |
| `postcss`, `autoprefixer` | ^8.5, ^10.5 | Run Tailwind and add vendor prefixes |
| `oxlint` | ^1.79 | Linting (`npm run lint`), config in `.oxlintrc.json` |
| `playwright` | ^1.63 | Headless browser checks during development |

## Browser platform features

| Feature | Used for |
|---|---|
| `localStorage` | The active session, past sessions, editor and upload tokens, and the last viewed session |
| Service worker + Cache Storage | Offline start and instant reloads |
| Web App Manifest | Home-screen install, standalone window, theme colors |
| `navigator.vibrate` | 60 ms buzz when a new category begins (where supported) |
| Google Fonts | Fraunces (display) and Manrope (body) |

## Design tokens

The colours come from `brand/palette.json` in the
[tigutiguay_toolkit](https://github.com/gimonschtur/tigutiguay_toolkit) repo,
which sets the palette for every Tigu-Tiguay tool. Before each `dev` and
`build`, `scripts/sync-palette.mjs` copies it from the toolkit site into
`src/palette.json`. If the site can't be reached, the build keeps the saved
copy. `tailwind.config.js` maps each palette role to a token, used as class
names such as `bg-header` and `text-primary`. Tokens are named by role, so a
palette change never makes a class name wrong. `vite.config.js` uses the same
file for the manifest colours.

| Token | Palette role | Default hex | Meaning |
|---|---|---|---|
| `dark` | `dark` | `#253E35` | Text; selected tabs; display-mode background |
| `header` | `header` | `#264C78` | Header bars: top bar, persistent pane, bottom action bars |
| `cream` | `background` | `#F5EBD7` | Page background |
| `card` | `surface` | `#FBF6EC` | Card surfaces |
| `primary` | `primary` | `#E94F37` | Add points, primary actions, "staged/on" state |
| `highlight` | `highlight` | `#F2B544` | Leader highlight, editing-scored-question badge, Custom entry |
| `primary-ink` | `primary`, 30% darker | `#A33727` | Primary text and icons on cream or card |
| `highlight-ink` | `highlight`, 45% darker | `#856425` | Highlight text and icons on cream or card |
| `alert` | `alert` | `#A33727` | Deductions, destructive actions, errors |
| `alert-ink` | `alert`, 30% darker | `#72271B` | Alert text and icons on cream or card |
| `muted` | `muted` | `#5A6B80` | Secondary text |

A palette change reaches the app at its next Netlify build. The app icons in
`public/` are images and keep their colours.

# Inter Inventario

Browser app for counting a bar: weigh open liquor bottles, count beer by size, compare one count to the previous one, and estimate days of stock left. Screen copy is Spanish. Nothing is stored on a server.

The calculation, session keys, and dashboard rules are in [docs/inventory.md](docs/inventory.md).

## Run locally

```bash
npm install
npm run dev
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Static build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run deploy` | `gh-pages -d dist` (leftover; see Deploy) |

Stack: Preact 10 (`@preact/preset-vite` aliases `react` to Preact), Vite 6, React Router 7, Tailwind CSS 4 (`@tailwindcss/vite`), Recharts, `date-fns`, `lucide-react`. Use a current Node LTS (20 or 22).

## Routes

Defined in `src/app.jsx` with `BrowserRouter`.

| Path | Component | Role |
| --- | --- | --- |
| `/` | `src/Tracker.jsx` | Liquor count (`LiquorInventoryCalculator`) |
| `/beer-tracker` | `src/BeerTracker.jsx` | Beer count |
| `/dashboard` | `src/Dashboard.jsx` | Low stock, reorder estimates, charts |

Navigation is in-app only (`useNavigate`). There is no shared layout component.

## Where data lives

All persistence is `localStorage` on this origin. A new browser, a private window, or clearing site data starts empty. There is no account and no sync.

| Key | Written by | Read by |
| --- | --- | --- |
| `inventoryHistory` | Liquor "Terminar y Guardar" | Tracker, Dashboard |
| `allBottleData` | Liquor "Guardar Nueva Botella" | Dashboard. Tracker does not read it back on load. |
| `beerCatalog` | Beer tracker (seed on first visit, then new beers) | Beer tracker, Dashboard (loaded, not shown) |
| `beerInventoryHistory` | Beer "Terminar y Guardar" | Beer tracker, Dashboard |

`src/apiService.js` exports `getLiquorBottleDefinitions`. The function body is commented out, so it returns `undefined`. Tracker imports it and never calls it. No Strapi (or other) API is active.

## Deploy

`netlify.toml` builds with `npm run build` and publishes `dist/`. It also sets `functions = "netlify/functions"`, and that directory is not in the repo.

The SPA fallback in `netlify.toml` is commented out. Opening `/` works. Refreshing or pasting `/dashboard` or `/beer-tracker` on Netlify returns the host 404, because those paths exist only in the client router.

GitHub Pages is no longer the deploy target. Commit `0e2c63e` removed `package.json` `homepage` and Vite `base: '/Inter_inventario'`. `gh-pages` and `npm run deploy` are still in `package.json`.

## Reset a browser

DevTools → Application → Local Storage, and delete the four keys above. There is no reset button. CSV export does not include the liquor catalog, so custom bottles are not in the export.

## Source map

```
src/main.jsx          Preact render into #app
src/app.jsx           Routes
src/Tracker.jsx       Liquor catalog, weigh-in, history, CSV
src/BeerTracker.jsx   Beer catalog, unit counts, history, CSV
src/Dashboard.jsx     Alerts, purchase estimates, charts
src/apiService.js     Unused Strapi stub
```

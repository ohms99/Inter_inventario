# Inter Inventario

Browser app for a bar count: weigh open liquor bottles, count beer by size, compare a saved count with the previous one, and estimate days of stock left. Screen copy is mostly Spanish. Catalogs and history stay in that browser. The running app does not call a server.

Fill math, session keys, dashboard rules, and the checks that surprise operators are in [docs/inventory.md](docs/inventory.md).

## Run locally

Vite 6.3.4 expects Node `^18.0.0 || ^20.0.0 || >=22.0.0`.

```bash
npm install
npm run dev
```

The dev server prints its URL (default `http://localhost:5173`). Direct opens of `/dashboard` and `/beer-tracker` work there, and in `npm run preview`, because Vite serves `index.html` for client routes.

| Script | Result |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Production files in `dist/` |
| `npm run preview` | Serve `dist/` locally |
| `npm run deploy` | `predeploy` builds, then `gh-pages -d dist` |

## Routes

`src/app.jsx` registers these paths with `BrowserRouter`. `src/main.jsx` renders `<App />` into `#app`. The document title in `index.html` is still `Vite + Preact`.

| Path | Screen | Source |
| --- | --- | --- |
| `/` | Liquor count | `src/Tracker.jsx` (`LiquorInventoryCalculator`) |
| `/beer-tracker` | Beer count | `src/BeerTracker.jsx` |
| `/dashboard` | Low stock, reorder estimates, charts | `src/Dashboard.jsx` |

The liquor screen links to the other two. The beer screen and the dashboard each link back to `/`. The dashboard has no control that opens the beer screen. Navigation uses buttons and `useNavigate`, not anchors.

An unsaved count lives only in the open page. Leaving the screen, or reloading, drops every bottle or beer that has not been saved with **Terminar y Guardar**.

## Where data lives

All persistence is `localStorage` on this origin. Another browser, a private window, or cleared site data starts empty. There is no account and no sync. Two tabs do not share in-memory history: each save writes the history that tab loaded, so the later save can replace a session the other tab already stored.

| Key | Written by | Read by |
| --- | --- | --- |
| `inventoryHistory` | Liquor **Terminar y Guardar** | Tracker and dashboard. Parsed with `JSON.parse` and no `try/catch`. |
| `allBottleData` | A successful liquor **Guardar Nueva Botella** | Dashboard. The tracker does not read it on load. |
| `beerCatalog` | Beer screen on first visit, and **Guardar Cerveza** | Beer screen. Dashboard loads it and does not render it. |
| `beerInventoryHistory` | Beer **Terminar y Guardar** | Beer screen and dashboard. |

`src/apiService.js` exports `getLiquorBottleDefinitions`. The function body is commented out, so a call resolves to `undefined`. The tracker imports it and does not call it. No Strapi API is active.

Invalid `inventoryHistory` JSON throws in the mount effect. The liquor screen then shows an empty history. On the dashboard that parse runs first, so the same bad value also skips the reads of `allBottleData`, `beerCatalog`, and `beerInventoryHistory`.

## Stack

- Preact 10, bundled by Vite 6 and `@preact/preset-vite` (screens import hooks from `react`; the preset aliases that to Preact)
- `react-router-dom` 7
- Tailwind CSS 4 through `@tailwindcss/vite` in `vite.config.js`
- Recharts, `date-fns`, and `lucide-react` on the dashboard and toolbars

`chart.js` and `react-chartjs-2` are dependencies and are not imported under `src/`. `tailwind.config.js` starts with a bare `@type` line, so Node cannot parse it, and neither stylesheet references it with `@config`. Theme edits in that file do not change the built CSS. `src/app.css` is the stylesheet that imports Tailwind.

## Deploy

`netlify.toml` builds with `npm run build` and publishes `dist`. It also sets `functions = "netlify/functions"`. That directory is not in the repo.

The `/*` → `/index.html` redirect in `netlify.toml` is commented out. On a host that does not fall back to `index.html`, opening or refreshing `/dashboard` or `/beer-tracker` returns the host 404. In-app navigation still works, because the router does not ask the server for those paths.

GitHub Pages is not a working publish path for the current source. Commit `0e2c63e` removed `package.json` `homepage` and Vite `base: '/Inter_inventario'`. `gh-pages` and `npm run deploy` are still defined. The site at `https://ohms99.github.io/Inter_inventario/` is an older build (last modified 7 May 2025). It loads, then renders an empty `#app` because the router matches `/`, `/dashboard`, and `/beer-tracker`, and the browser path is `/Inter_inventario/`. The console warning is `No routes matched location "/Inter_inventario/"`.

## Reset a browser

DevTools → Application → Local Storage, then delete the four keys above. The UI has no reset, and saved sessions cannot be edited or deleted there. CSV export does not include either catalog.

## Source map

```
src/main.jsx          Preact render into #app
src/app.jsx           Routes
src/Tracker.jsx       Liquor catalog, weigh-in, history, CSV
src/BeerTracker.jsx   Beer catalog, unit counts, history, CSV
src/Dashboard.jsx     Alerts, purchase estimates, charts
src/apiService.js     Unused Strapi stub
```

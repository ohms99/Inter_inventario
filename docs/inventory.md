# Inventory workflows

How a count is calculated, saved, and compared. Behavior below matches `src/Tracker.jsx`, `src/BeerTracker.jsx`, and `src/Dashboard.jsx`.

## Liquor count

1. **Iniciar Inventario** clears the in-progress list, stores `startDate` as an ISO timestamp, and opens the form. It does not touch saved history.
2. Choose a type and a bottle. The bottle menu label is `{label} ({volume}ml)`. When the selected bottle has numeric tare and full weights, those grams are shown under the form.
3. Enter **Peso Actual (g)** and press **Calcular**.
4. **Confirmar y Agregar** copies the preview onto the in-progress list and clears the weight. The same bottle can be added more than once.
5. **Terminar y Guardar** folds that list into one session and appends it to `inventoryHistory`.

**Terminar y Guardar** accepts an empty list. That writes a session whose `items` object is `{}`.

### Fill math

Constants in `calculateRemaining`: `ML_PER_FL_OZ = 29.5735`, one serving = `1.5` fl oz. Servings use `Math.floor`.

```
liquidWeight = fullWeight - emptyWeight          # must be > 0
net          = clamp(currentWeight - emptyWeight, 0, liquidWeight)
percent      = net / liquidWeight * 100
remainingMl  = volumeMl * percent / 100
remainingOz  = remainingMl / 29.5735
servings     = floor(remainingOz / 1.5)
```

`percentage` and `remainingFlOz` are stored as strings (`toFixed(1)` and `toFixed(2)`). `servings` is an integer. `currentWeight_g` is the typed weight as a number, before clamping.

Weights outside the tare–full range still save. They clamp to 0% or 100%. A weight at or below tare is 0 oz. A weight at or above full weight is 100%.

Example, seed Patrón (`volume` 750, `emptyWeight` 480, `fullWeight` 1072, liquid weight 592 g):

| Scale (g) | % | fl oz | Servings | `currentWeight_g` stored |
| --- | --- | --- | --- | --- |
| 776 | 50.0 | 12.68 | 8 | 776 |
| 400 (below tare) | 0.0 | 0.00 | 0 | 400 |
| 1200 (above full) | 100.0 | 25.36 | 16 | 1200 |

Calcular fails, and clears the preview, when the bottle has no label or any weight/volume is not a number, and when `fullWeight <= emptyWeight`.

Catalog `volume`, `emptyWeight`, and `fullWeight` are stored with `parseInt`, so `1072.5` becomes `1072`. The live scale reading uses `parseFloat`.

### Seed catalog

`bottleData` in `src/Tracker.jsx` is the catalog on every page load. Whiskey and brandy are present with no bottles, so they show in the type menu and have nothing in the bottle menu.

| Type | Key | Label | ml | Empty g | Full g |
| --- | --- | --- | --- | --- | --- |
| tequila | `patron` | Patrón | 750 | 480 | 1072 |
| vodka | `oso_negro` | Oso Negro | 1000 | 665 | 1620 |
| ginebra | `oso_negro` | Oso Negro | 1000 | 665 | 1620 |
| mezcal | `Apaluz` | Apaluz | 750 | 485 | 1190 |
| ron | `antillano` | Antillano | 1000 | 625 | 1580 |
| licor | `flamingo_blue` | Flamingo Blue Curacao | 1000 | 635 | 1700 |
| licor | `sangrita_viuda_sanchez` | Sangrita Viuda Sanchez | 1000 | 640 | 1695 |

Vodka and ginebra share a label and the same weights. They stay distinct because the session key includes the type.

### Adding a bottle

**Agregar Nueva Botella** → **Guardar Nueva Botella**:

- Type comes from the existing type list, or from **Otro (Especificar)...** (`__NEW_TYPE__`). The type string is trimmed and lowercased.
- Catalog key: trim the name, lowercase, turn runs of spaces into `_`, delete every character outside `a-z0-9_`. `Don Julio 70` → `don_julio_70`. A name that slugs to an empty string is rejected and the form stays open.
- The key must be new inside that type. The saved record is `{ label, volume, emptyWeight, fullWeight }`. `label` keeps the typed capitalization.
- The whole catalog object is written to `localStorage` key `allBottleData`.

Tracker never reads `allBottleData` on startup (that load, and the Strapi fetch, are commented out). After a refresh the dropdown is `bottleData` again. The localStorage catalog is still what Dashboard uses for its bottle menu.

A duplicate key does not save. The check calls `setError` from inside the `setAllBottleData` updater, while the click handler always closes the form and clears `error` before that updater runs. The updater then sets the duplicate message on the next render. That string is rendered inside the new-bottle form (now closed) and inside the open count panel. With no count in progress, nothing on screen shows the message.

### What a saved liquor session contains

```js
{
  startDate,   // ISO, set at Iniciar
  endDate,     // ISO, set at Terminar
  items: {
    "tequila_Patrón": {
      type, name, volume,
      percentage,       // string, 1 decimal
      remainingFlOz,    // string, 2 decimals
      servings,         // integer
      currentWeight_g   // number, only on counts saved after this field existed
    }
  }
}
```

The item key is `` `${type}_${name}` `` where `name` is the bottle **label**, not the catalog key. Patrón is `tequila_Patrón`.

Two in-progress rows with the same type and label become one item: `remainingFlOz` is summed and `servings` is summed. `percentage`, `volume`, and `currentWeight_g` stay as they were on the first row. Servings are not recomputed from the summed ounces, so two bottles at 1.4 oz each (0 servings each) save as 2.80 oz and 0 servings.

History rows are append-only. The UI has no delete.

### Cambio columns

On an expanded history row, each item is compared to the session at the previous array index under the same item key. Positive means the remaining amount went down.

| Situation | Cambio (oz) | Cambio (g) |
| --- | --- | --- |
| First session in the array | `-` | `-` |
| Key missing on the previous session | `Nuevo` | `Nuevo` |
| Both sides have `currentWeight_g` | `(prevOz - oz).toFixed(2) + " oz"` | `(prevG - g).toFixed(2) + " g"` |
| Oz can be compared, either side lacks `currentWeight_g` | the oz delta | `Dato Viejo` |

Sessions saved before `currentWeight_g` existed show **Dato Viejo** in the grams column. Grams use the stored scale weight of the **first** row that was merged into that key, so a second physical bottle does not change Cambio (g).

**Exportar CSV** writes `inventario_licores.csv` with header `Fecha Inicio, Fecha Fin, Tipo, Nombre, Volumen, % Restante, Oz Restante, Bebidas`. Dates are the raw ISO strings. Weight and cambio are not included. Fields are joined with commas and not quoted. An empty history still downloads a file that contains only the header.

## Beer count

1. **Iniciar Inventario Cervezas** clears the working list and stores a start timestamp.
2. Pick a catalog beer (menu shows `label (category)`) and a unit count greater than 0. **Agregar al Inventario** appends a row. It does not merge duplicates yet. **Total Unidades** is the sum of the working rows.
3. **Terminar y Guardar** requires a start timestamp and at least one row. Otherwise it sets the English error `No items in current inventory or start date missing.` and does not write history.

On save, rows with the same catalog `key` sum their `count`. Label and category stay from the first row. The session is appended to `beerInventoryHistory`.

### Catalog keys and sizes

Seed list in `INITIAL_BEER_CATALOG` (`src/BeerTracker.jsx`):

| Key | Label | Category |
| --- | --- | --- |
| `miller_high_life_media` | Miller High Life | Media |
| `miller_high_life_caguama` | Miller High Life | Caguama |
| `XX_Lager_media` | XX Lager | Media |
| `XX_ultra_media` | XX Ultra | Media |
| `indio_media` | Indio | Media |
| `carta_blanca_caguamita` | Carta Blanca | Caguamita |
| `amstel_ultra_media` | Amstel Ultra | Media |

The same beer in two categories is two items. History aggregation uses the catalog key, so Media and Caguama stay apart.

**Agregar Nueva Cerveza al Catálogo** builds the key as `{label slug}_{category slug}`: trim, lowercase, spaces to `-`. Other characters are kept. `Corona Extra` + `Lata` → `corona-extra_lata`. The stored `label` and `category` keep the typed text. If that key already exists, the form shows `This beer with this size/category already exists in the catalog.`

Seed keys are hand-written and do not follow that slug. Adding **Miller High Life** / **Media** through the form creates `miller-high-life_media`, a second SKU next to `miller_high_life_media`. Same for `XX Lager` (`xx-lager_media` vs `XX_Lager_media`). Counts on those two keys never merge.

First visit with no `beerCatalog` in localStorage writes the seed catalog into localStorage.

### Cambio (Unidades)

Same index rule as liquor: previous array entry, same item key.

| Situation | Cell |
| --- | --- |
| First session | `-` |
| Key absent on the previous session | `Nuevo` |
| Key present | `previousCount - count` as an integer string |

`6` means six fewer units than the previous count. A negative number means the count went up. The working-list duplicates are already summed, so the delta uses the saved total.

**Exportar CSV Cervezas** downloads `beer_inventory_history.csv` with header `Inventory Start, Inventory End, Beer Name, Category, Count`. Dates are `toLocaleString()`, so they follow the browser locale. Cambio is not a column. Empty history calls `alert("No inventory history to export.")` and does not download.

## Dashboard

`src/Dashboard.jsx` reads the four localStorage keys on mount. It does not subscribe to later writes in other tabs.

### Low stock

From the latest liquor session only. A line is listed when `servings < 5` or `percentage < 15` (`LOW_SERVINGS_THRESHOLD`, `LOW_PERCENTAGE_THRESHOLD`). The cutoff is strict: 5 servings or 15% is not low. `reason` is `Servings`, `Percentage`, or `Servings & Percentage`, shown as "Bajo en …". Beer has no low-stock list.

### Purchase estimates

Liquor needs at least two saved sessions. Lines are grouped by `` `${type}__${name}` `` (two underscores). That grouping key is only inside the estimator; it is not the session item key.

For each consecutive pair, `date-fns` `differenceInDays` is the calendar-day gap in local time. The pair counts only when the gap is greater than 0 **and** remaining ounces decreased. Increases, flat counts, and two sessions on the same calendar day are skipped.

```
avgDailyOz = totalOzDropped / totalDays
daysLeft   = latestRemainingOz / avgDailyOz
```

If no pair qualifies, `avgDailyOzConsumption` is `0`, `daysLeft` is `Infinity`, and the note is `No consumption data or stock stable/increased.` Cards sort by `daysLeft` ascending, then name. Infinity sorts last. Under 7 days the card is red and marked **¡CRÍTICO!** Under 30 days it is yellow.

Beer uses the same rules on unit counts, with one grouping difference: the series key is `item.label` only. **Miller High Life Media** and **Miller High Life Caguama** fall in one series, and the category shown is whichever entry is last after sorting by date. The history screen keeps those sizes apart; the beer prediction does not. Beer still needs two sessions. Under 7 days is **¡CRÍTICO!**; styling matches liquor.

### Charts

- **Servings & % Restante por Sesión** — one point per liquor session: sum of `servings`, and the mean of `percentage`. An empty session (allowed by liquor save) divides by zero and produces `NaN` for the average.
- **Total Oz Acumulado por Tipo (Histórico)** — sum of `remainingFlOz` across every session, per `type`. A bottle counted in three sessions contributes three times. This is not the latest on-hand total.
- **Gráficos de Inventario por Artículo** — liquor only. The lookup key is `` `${selectedType}_${label}` `` from the catalog object Dashboard has loaded. A point exists only when that exact key is on a session. Dates are sorted by `endDate`.

Dashboard's bottle menu is `allBottleData` from localStorage when that value parses as JSON. When the key is missing, the menu is `initialBottleDataReference` inside `Dashboard.jsx` (Herradura, Patrón, Jack Daniel's, Jameson), which is not the tracker seed list. Patrón can still match tracker history (`tequila_Patrón`). Oso Negro, Apaluz, Antillano, and the licores match only after a **Guardar Nueva Botella** has written the full tracker catalog into `allBottleData`.

`initialBeerCatalogReference` in the dashboard (Corona, Modelo, Heineken, Stella, Guinness) is a fallback if `beerCatalog` is present but not a plain object. It is not rendered. Beer predictions do not use it.

## Operator checks

| What you see | What the code is doing |
| --- | --- |
| Custom liquor bottle gone after refresh | Tracker reloads `bottleData`. The custom bottle is still in `allBottleData` for the dashboard. |
| Dashboard bottle list is Herradura / Jack Daniel's | `allBottleData` has never been written. Add any bottle once on the tracker (that writes the whole in-memory catalog) or accept the fallback list. |
| Cambio (g) is `Dato Viejo` | That session, or the one before it, has no `currentWeight_g`. |
| Cambio is `Nuevo` | That item key was not in the previous saved session. A renamed bottle or a second SKU for the same product does this. |
| Beer history splits sizes, the beer forecast does not | History keys are catalog keys. Forecasts group by label. |
| Two Miller High Life Media rows in the catalog | The seed key uses underscores (`miller_high_life_media`). The form would create `miller-high-life_media`. |
| Reorder card says there is not enough data | Fewer than two sessions, or every interval was the same calendar day, or the remaining amount never fell. |
| `/dashboard` 404 on Netlify | The redirect to `index.html` in `netlify.toml` is commented out. In-app navigation still works. |
| New bottle form closes and nothing was added | That type already has the slugged key. The duplicate message is stored after the form closes, and it is only rendered while a count is in progress. |

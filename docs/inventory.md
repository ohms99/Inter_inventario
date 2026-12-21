# Inventory workflows

How a count is calculated, saved, and compared. Behavior below matches `src/Tracker.jsx`, `src/BeerTracker.jsx`, and `src/Dashboard.jsx` on the current source.

## Liquor count

1. **Iniciar Inventario** clears the in-progress list, stores `startDate` as an ISO timestamp, and opens the form. Saved history stays as it is.
2. Choose a type and a bottle. The bottle menu reads `{label} ({volume}ml)`. When the selected bottle has numeric tare and full weights, those grams are shown under the form.
3. Enter **Peso Actual (g)** and press **Calcular**. Editing the weight, the type, or the bottle does not recalculate and does not clear the preview.
4. **Confirmar y Agregar** copies the current preview onto the in-progress list and clears the weight. The same bottle can be added more than once. The trash control removes one open row.
5. **Terminar y Guardar** folds that list into one session and appends it to `inventoryHistory`.

**Terminar y Guardar** accepts an empty list. That writes a session whose `items` object is `{}`. The history row says `0 botellas`. **Resumen del Último Inventario Guardado** then shows `No hay historial de inventarios para mostrar resumen.`, because an empty `items` object produces no type totals.

If the weight was 776 g, **Calcular** showed 50.0% and 12.68 oz, and the weight field was then changed to 700 without pressing **Calcular** again, **Confirmar y Agregar** still stored the 776 g result.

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

A weight outside the tare–full range still saves. It clamps to 0% or 100%. The form does not say the scale was out of range.

Example, seed Patrón (`volume` 750, `emptyWeight` 480, `fullWeight` 1072, liquid weight 592 g):

| Scale (g) | % | fl oz | Servings | `currentWeight_g` stored |
| --- | --- | --- | --- | --- |
| 776 | 50.0 | 12.68 | 8 | 776 |
| 400 (below tare) | 0.0 | 0.00 | 0 | 400 |
| 1200 (above full) | 100.0 | 25.36 | 16 | 1200 |

**Calcular** fails, and clears the preview, when the bottle has no label or any weight or volume is not a number, and when `fullWeight <= emptyWeight`.

Catalog `volume`, `emptyWeight`, and `fullWeight` are stored with `parseInt`, so `1072.5` becomes `1072`. The live scale reading uses `parseFloat`.

### Seed catalog

`bottleData` in `src/Tracker.jsx` is the catalog on every page load. Whiskey and brandy are present with no bottles, so they appear in the type menu and the bottle menu stays empty.

| Type | Key | Label | ml | Empty g | Full g |
| --- | --- | --- | --- | --- | --- |
| tequila | `patron` | Patrón | 750 | 480 | 1072 |
| vodka | `oso_negro` | Oso Negro | 1000 | 665 | 1620 |
| ginebra | `oso_negro` | Oso Negro | 1000 | 665 | 1620 |
| mezcal | `Apaluz` | Apaluz | 750 | 485 | 1190 |
| ron | `antillano` | Antillano | 1000 | 625 | 1580 |
| licor | `flamingo_blue` | Flamingo Blue Curacao | 1000 | 635 | 1700 |
| licor | `sangrita_viuda_sanchez` | Sangrita Viuda Sanchez | 1000 | 640 | 1695 |

Vodka and ginebra share a label and the same weights. They stay distinct because the session key includes the type. The mezcal key keeps the capital `A`.

### Adding a bottle

**Agregar Nueva Botella**, then **Guardar Nueva Botella**:

- Every field is required. A blank field sets `Por favor, complete todos los campos para la nueva botella, incluyendo el peso llena.` and leaves the form open. Zero passes that check. `fullWeight` does not have to exceed `emptyWeight` here; **Calcular** rejects that bottle later.
- Type comes from the existing type list, or from **Otro (Especificar)...** (`__NEW_TYPE__`). The type string is trimmed and lowercased. A blank custom type sets `Por favor, especifique el nuevo tipo de licor.`
- Catalog key: trim the name, lowercase, turn runs of spaces into `_`, delete every character outside `a-z0-9_`. `Don Julio 70` becomes `don_julio_70`. Accented letters are removed, so `Patrón` becomes `patrn`. A name that slugs to an empty string is rejected and the form stays open.
- The saved record is `{ label, volume, emptyWeight, fullWeight }`. `label` keeps the typed capitalization.
- A successful save writes the in-memory catalog to `localStorage` key `allBottleData`.

The duplicate check compares that slug with keys already in memory for the type. The seed tequila key is `patron`, and the slug of the label `Patrón` is `patrn`, so saving the name **Patrón** again adds a second tequila row with the same label. Both rows show as `Patrón (750ml)`.

Saving the unaccented name **Patron** does hit `patron`. The bottle is not added. The handler still closes the form and clears the error after the duplicate check runs, and the duplicate message is rendered only inside the new-bottle form or while a count is open. With the form closed and no count in progress, the page shows no error. Re-open the type menu to see whether the bottle was stored.

The tracker never reads `allBottleData` on startup. After a refresh the dropdown is `bottleData` again. A custom bottle added in the previous visit disappears from the tracker and remains available to the dashboard, which does read `allBottleData`.

That in-memory catalog is the seed plus bottles added since this page load. Saving another bottle after a refresh writes that smaller object over `allBottleData`. A custom bottle saved on the earlier visit is then gone from storage as well. Adding `Alpha Bottle`, reloading, and saving `Beta Bottle` left tequila keys `patron` and `beta_bottle`.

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
      currentWeight_g   // number
    }
  }
}
```

The item key is `` `${type}_${name}` ``. `name` is the bottle **label**, not the catalog key. Patrón is `tequila_Patrón`.

Two in-progress rows with the same type and label become one item: `remainingFlOz` is summed and `servings` is summed. `percentage`, `volume`, and `currentWeight_g` stay as they were on the first row. Servings are not recomputed from the summed ounces, so two bottles at 1.4 oz each (0 servings each) save as 2.80 oz and 0 servings.

History rows are append-only. The UI has no delete. Comparison uses array order, which is save order.

### Cambio columns

On an expanded history row, each item is compared with the session at the previous array index, under the same item key. A positive value means the remaining amount went down.

| Situation | Cambio (oz) | Cambio (g) |
| --- | --- | --- |
| First session in the array | `-` | `-` |
| Key missing on the previous session | `Nuevo` | `Nuevo` |
| Both sides have `currentWeight_g` | `(prevOz - oz).toFixed(2) + " oz"` | `(prevG - g).toFixed(2) + " g"` |
| Oz can be compared, and either side lacks `currentWeight_g` | the oz delta | `Dato Viejo` |

Grams use the stored scale weight of the first row that was merged into that key, so a second physical bottle does not change Cambio (g).

**Exportar CSV** writes `inventario_licores.csv` with header `Fecha Inicio, Fecha Fin, Tipo, Nombre, Volumen, % Restante, Oz Restante, Bebidas`. Dates are the raw ISO strings. Weight and cambio are not included. Fields are joined with commas and are not quoted. An empty history still downloads a file that contains only the header.

## Beer count

1. **Iniciar Inventario Cervezas** clears the working list and stores a start timestamp.
2. Pick a catalog beer (the menu shows `label (category)`) and a unit count. **Agregar al Inventario** appends a row. It does not merge duplicates yet. **Total Unidades** is the sum of the working rows.
3. **Terminar y Guardar** requires a start timestamp and at least one row. Otherwise it sets `No items in current inventory or start date missing.` and does not write history.

The count must be an integer greater than 0. Zero sets `Please enter a valid count (greater than 0).` A sold-out beer cannot be written as 0. Leaving it off the session writes no row.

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

**Agregar Nueva Cerveza al Catálogo** builds the key as `{label slug}_{category slug}`: trim, lowercase, spaces to `-`. Other characters stay. `Corona Extra` + `Lata` becomes `corona-extra_lata`. The stored `label` and `category` keep the typed text. A missing name or category sets `Beer name and category are required.` An existing key sets `This beer with this size/category already exists in the catalog.` and leaves the form open.

Seed keys are hand-written and do not follow that slug. Adding **Miller High Life** / **Media** through the form creates `miller-high-life_media`, a second row next to `miller_high_life_media`. **XX Lager** / **Media** creates `xx-lager_media`, next to `XX_Lager_media`. Counts on those two keys never merge.

The first visit with no `beerCatalog` writes the seed catalog into localStorage. A browser that already has `beerCatalog` does not pick up beers added later to `INITIAL_BEER_CATALOG`. If the stored catalog parses but is not a plain object, the seed replaces it. Invalid JSON is caught, the seed is used in memory, and the bad value stays in storage.

### Cambio (Unidades)

Same index rule as liquor: previous array entry, same catalog key.

| Situation | Cell |
| --- | --- |
| First session | `-` |
| Key absent on the previous session | `Nuevo` |
| Key present | `previousCount - count` as an integer string |

`6` means six fewer units than the previous count. A negative number means the count went up.

**Exportar CSV Cervezas** downloads `beer_inventory_history.csv` with header `Inventory Start, Inventory End, Beer Name, Category, Count`. Dates are `toLocaleString()` with no locale argument. In `en-US` that value looks like `12/21/2026, 4:07:06 PM` and already contains a comma. Fields are not quoted, so one saved beer becomes eight comma-separated fields under a five-column header. Cambio is not a column. An empty history calls `alert("No inventory history to export.")` and does not download.

## Dashboard

`src/Dashboard.jsx` reads the four localStorage keys once on mount. A count saved in another tab is invisible until reload. **Ir al Tracker** goes to `/`.

### Low stock

From the latest liquor session only. A line is listed when `servings < 5` or `percentage < 15` (`LOW_SERVINGS_THRESHOLD`, `LOW_PERCENTAGE_THRESHOLD`). The cutoff is strict: 5 servings or 15% is not low. `reason` is `Servings`, `Percentage`, or `Servings & Percentage`, shown as `Bajo en …`. Beer has no low-stock list. An empty latest liquor session produces no alerts, including when the session before it had low bottles.

### Purchase estimates

Liquor needs at least two saved sessions. Lines are grouped by `` `${type}__${name}` `` (two underscores). That grouping key is only inside the estimator. The session item key uses one underscore.

For each consecutive pair, `date-fns` `differenceInDays` is the calendar-day gap in local time. The pair counts only when the gap is greater than 0 **and** remaining ounces decreased. Increases, flat counts, and two sessions on the same calendar day are skipped. A bottle left out of a later session adds no point, so its latest ounces stay at the last session that included it.

```
avgDailyOz = totalOzDropped / totalDays
daysLeft   = latestRemainingOz / avgDailyOz
```

If no pair qualifies, `avgDailyOzConsumption` is `0`, `daysLeft` is `Infinity`, and the note is `No consumption data or stock stable/increased.` Cards sort by `daysLeft` ascending, then name. Infinity sorts last. Under 7 days the card is red and marked **¡CRÍTICO!** Under 30 days it is yellow.

On a liquor card with no rate, the note is in the paragraph. The help icon is a child of the Recharts `Tooltip`, which does not render `children`, so that icon is not on the page. The beer card renders `HelpCircle` directly and sets the HTML `title`.

Beer uses the same day and decrease rules on unit counts. The series key is `item.label` only. **Miller High Life Media** and **Miller High Life Caguama** fall in one series. A session that contains both appends two points with the same timestamp, `differenceInDays` between those two is 0, and that pair is skipped. The category printed on the card is the category of the last point after the date sort. The history screen keeps those sizes apart.

### Charts

- **Servings & % Restante por Sesión** — one point per liquor session: sum of `servings`, and the mean of `percentage`. An empty session divides by zero items, and that average is `NaN`.
- **Total Oz Acumulado por Tipo (Histórico)** — sum of `remainingFlOz` across every session, per `type`. A bottle counted in three sessions contributes three times. This is the historical sum of remaining ounces, not the latest on-hand total.
- **Gráficos de Inventario por Artículo** — liquor only. The lookup key is `` `${selectedType}_${label}` `` from the catalog object the dashboard has loaded. A point exists only when that exact key is on a session. Dates are sorted by `endDate`.

When `allBottleData` is missing, the bottle menu is `initialBottleDataReference` inside `Dashboard.jsx`:

| Type | Label |
| --- | --- |
| tequila | Herradura, Patrón |
| whiskey | Jack Daniel's, Jameson |

That list is not the tracker seed. Patrón can still match tracker history (`tequila_Patrón`). Oso Negro, Apaluz, Antillano, and the licores can be selected only after a successful **Guardar Nueva Botella** has written the tracker catalog into `allBottleData`. Herradura, Jack Daniel's, and Jameson can be selected from the fallback and show `No hay datos históricos para la botella seleccionada.` unless a session stored that exact type and label.

`initialBeerCatalogReference` (Corona Extra, Modelo Especial, Heineken, Stella Artois, Guinness Draught) is a fallback when `beerCatalog` is missing, invalid, or not a plain object. It is not rendered. Beer predictions read `beerInventoryHistory`.

## Operator checks

| What you see | What the code is doing |
| --- | --- |
| Custom liquor bottle gone after refresh | The tracker reloads `bottleData`. The bottle can still be in `allBottleData` for the dashboard. |
| Saving one new bottle removed an older custom bottle | The save writes the seed plus bottles added since this page load. |
| A second Patrón appeared in the tequila menu | The seed key is `patron`. The form slug of `Patrón` is `patrn`. |
| The new-bottle form closed and the menu did not change | The slug already existed. The duplicate message is cleared as the form closes. |
| Confirmar y Agregar stored the previous weight | The preview updates only when **Calcular** runs. |
| Dashboard bottle list is Herradura, Jack Daniel's, and Jameson | `allBottleData` has never been written, so the dashboard fallback is in use. |
| Counted bottle has no graph | The selector label must equal the saved `name`, and the type must match. |
| Cambio (g) is `Dato Viejo` | That session, or the one before it, has no `currentWeight_g`. |
| Same bottle twice, and percent or grams look like only the first pour | Save keeps the first row's percentage and weight, and sums ounces and servings. |
| History shows `0 botellas`, and the summary says there is no history | Liquor save accepts an empty list. The summary ignores a session with no items. |
| Low-stock alerts disappeared after a save | Alerts use only the latest liquor session. An empty save is a latest session with no items. |
| Two counts on the same calendar day produced no estimate | `differenceInDays` is 0, so the pair is skipped. |
| Stock went up and days left is blank or infinite | Only a decrease counts as consumption. |
| A sold-out beer still shows a previous count | Beer counts must be greater than 0. Omitting the beer leaves the last saved count. |
| Beer history splits sizes, the beer forecast does not | History keys are catalog keys. Forecasts group by label. |
| Two Miller High Life Media rows, or a second XX Lager | New keys are lowercased and hyphenated. Seed keys use underscores, and the XX keys keep capitals. |
| Beer CSV dates split into extra columns | `toLocaleString()` contains a comma, and fields are not quoted. |
| A count saved in another tab disappeared | Each save writes the history that tab loaded on mount. |
| The open count vanished after opening the dashboard | The in-progress list is not written to `localStorage`. |
| Liquor history is empty after a storage edit | `inventoryHistory` is not valid JSON. The mount effect throws and keeps the empty list. |
| Dashboard beer estimates also disappeared after that edit | The dashboard parses liquor history before the beer keys. |
| `/dashboard` returns 404 on the deployed host | The SPA redirect in `netlify.toml` is commented out. The Vite dev server still serves the route. |
| GitHub Pages shows a blank inventory app | The published build is from May 2025 and the router does not match `/Inter_inventario/`. |

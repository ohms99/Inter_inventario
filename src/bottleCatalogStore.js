const STORAGE_KEY = 'allBottleData';

function isCatalog(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function mergeBottleCatalogs(base, overlay) {
  const merged = { ...(isCatalog(base) ? base : {}) };
  if (!isCatalog(overlay)) return merged;

  for (const [type, bottles] of Object.entries(overlay)) {
    merged[type] = {
      ...(isCatalog(merged[type]) ? merged[type] : {}),
      ...(isCatalog(bottles) ? bottles : {}),
    };
  }
  return merged;
}

export function readStoredBottleCatalog(fallbackCatalog, storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return mergeBottleCatalogs(fallbackCatalog, null);
    const parsed = JSON.parse(raw);
    if (!isCatalog(parsed)) return mergeBottleCatalogs(fallbackCatalog, null);
    return mergeBottleCatalogs(fallbackCatalog, parsed);
  } catch {
    return mergeBottleCatalogs(fallbackCatalog, null);
  }
}

export function addBottleToStoredCatalog({
  fallbackCatalog,
  liquorType,
  bottleKey,
  bottle,
  storage = globalThis.localStorage,
}) {
  const catalog = readStoredBottleCatalog(fallbackCatalog, storage);
  const bottlesForType = isCatalog(catalog[liquorType]) ? catalog[liquorType] : {};

  if (bottlesForType[bottleKey]) {
    return { catalog, duplicate: true };
  }

  const nextCatalog = {
    ...catalog,
    [liquorType]: {
      ...bottlesForType,
      [bottleKey]: bottle,
    },
  };
  storage.setItem(STORAGE_KEY, JSON.stringify(nextCatalog));
  return { catalog: nextCatalog, duplicate: false };
}

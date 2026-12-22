function isCatalogObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readStoredBeerCatalog(fallbackCatalog = {}) {
  const fallback = isCatalogObject(fallbackCatalog) ? fallbackCatalog : {};
  try {
    const raw = localStorage.getItem('beerCatalog');
    if (raw == null) return { ...fallback };
    const parsed = JSON.parse(raw);
    return isCatalogObject(parsed) ? parsed : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

export function addBeerToStoredCatalog(beerKey, entry, fallbackCatalog = {}) {
  const current = readStoredBeerCatalog(fallbackCatalog);
  if (current[beerKey]) {
    return { catalog: current, duplicate: true };
  }
  const catalog = { ...current, [beerKey]: entry };
  localStorage.setItem('beerCatalog', JSON.stringify(catalog));
  return { catalog, duplicate: false };
}

export const LIQUOR_DRAFT_KEY = 'liquorInventoryDraft';
export const BEER_DRAFT_KEY = 'beerInventoryDraft';

export function readDraft(storage, key) {
  const raw = storage.getItem(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeDraft(storage, key, draft) {
  storage.setItem(key, JSON.stringify(draft));
}

export function clearDraft(storage, key) {
  storage.removeItem(key);
}

export function isLiquorDraft(draft) {
  return Boolean(
    draft &&
    draft.tracking === true &&
    typeof draft.startDate === 'string' &&
    draft.startDate &&
    Array.isArray(draft.inventoryList)
  );
}

export function isBeerDraft(draft) {
  return Boolean(
    draft &&
    draft.isTrackingBeer === true &&
    typeof draft.beerInventoryStartDate === 'string' &&
    draft.beerInventoryStartDate &&
    Array.isArray(draft.currentBeerInventory)
  );
}

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BEER_DRAFT_KEY,
  LIQUOR_DRAFT_KEY,
  clearDraft,
  isBeerDraft,
  isLiquorDraft,
  readDraft,
  writeDraft,
} from './inventoryDraft.js';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
    removeItem(key) {
      delete data[key];
    },
  };
}

test('restores an in-progress liquor count after the tracker remounts', () => {
  const storage = memoryStorage();
  const draft = {
    tracking: true,
    startDate: '2026-12-19T11:03:24.000Z',
    inventoryList: [
      {
        type: 'tequila',
        name: 'Patrón',
        volume: 750,
        percentage: '50.0',
        remainingFlOz: '12.68',
        servings: 8,
        currentWeight_g: 776,
      },
    ],
  };

  writeDraft(storage, LIQUOR_DRAFT_KEY, draft);
  const restored = readDraft(storage, LIQUOR_DRAFT_KEY);

  assert.equal(isLiquorDraft(restored), true);
  assert.equal(restored.inventoryList.length, 1);
  assert.equal(restored.inventoryList[0].name, 'Patrón');
  assert.equal(restored.inventoryList[0].remainingFlOz, '12.68');
});

test('clears the liquor draft after the session is saved', () => {
  const storage = memoryStorage();
  writeDraft(storage, LIQUOR_DRAFT_KEY, {
    tracking: true,
    startDate: '2026-12-19T11:03:24.000Z',
    inventoryList: [],
  });

  clearDraft(storage, LIQUOR_DRAFT_KEY);

  assert.equal(readDraft(storage, LIQUOR_DRAFT_KEY), null);
});

test('ignores a corrupt liquor draft instead of throwing', () => {
  const storage = memoryStorage({ [LIQUOR_DRAFT_KEY]: '{not-json' });
  assert.equal(readDraft(storage, LIQUOR_DRAFT_KEY), null);
  assert.equal(isLiquorDraft(readDraft(storage, LIQUOR_DRAFT_KEY)), false);
});

test('restores an in-progress beer count and rejects an incomplete draft', () => {
  const storage = memoryStorage();
  writeDraft(storage, BEER_DRAFT_KEY, {
    isTrackingBeer: true,
    beerInventoryStartDate: '2026-12-19T11:04:00.000Z',
    currentBeerInventory: [
      { key: 'miller_high_life_media', label: 'Miller High Life', category: 'Media', count: 6 },
    ],
  });

  const restored = readDraft(storage, BEER_DRAFT_KEY);
  assert.equal(isBeerDraft(restored), true);
  assert.equal(restored.currentBeerInventory[0].count, 6);
  assert.equal(isBeerDraft({ isTrackingBeer: true, currentBeerInventory: [] }), false);
});

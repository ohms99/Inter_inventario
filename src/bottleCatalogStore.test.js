import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  addBottleToStoredCatalog,
  readStoredBottleCatalog,
} from './bottleCatalogStore.js';

function createMemoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
  };
}

const seedCatalog = {
  tequila: {
    patron: { label: 'Patrón', volume: 750, emptyWeight: 480, fullWeight: 1072 },
  },
};

const donJulio = { label: 'Don Julio 70', volume: 750, emptyWeight: 500, fullWeight: 1200 };
const herradura = { label: 'Herradura Reposado', volume: 750, emptyWeight: 500, fullWeight: 1200 };

describe('bottle catalog storage', () => {
  let storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('adds a bottle onto the seed catalog when nothing is stored yet', () => {
    const result = addBottleToStoredCatalog({
      fallbackCatalog: seedCatalog,
      liquorType: 'tequila',
      bottleKey: 'don_julio_70',
      bottle: donJulio,
      storage,
    });

    assert.equal(result.duplicate, false);
    assert.equal(result.catalog.tequila.patron.label, 'Patrón');
    assert.equal(result.catalog.tequila.don_julio_70.label, 'Don Julio 70');
    assert.deepEqual(JSON.parse(storage.getItem('allBottleData')), result.catalog);
  });

  it('keeps a bottle saved by another tab when this tab adds a different bottle', () => {
    storage.setItem('allBottleData', JSON.stringify({
      tequila: {
        patron: seedCatalog.tequila.patron,
        don_julio_70: donJulio,
      },
    }));

    const staleTabCatalog = seedCatalog;
    const result = addBottleToStoredCatalog({
      fallbackCatalog: staleTabCatalog,
      liquorType: 'tequila',
      bottleKey: 'herradura_reposado',
      bottle: herradura,
      storage,
    });

    assert.equal(result.duplicate, false);
    assert.equal(result.catalog.tequila.don_julio_70.label, 'Don Julio 70');
    assert.equal(result.catalog.tequila.herradura_reposado.label, 'Herradura Reposado');
    const stored = JSON.parse(storage.getItem('allBottleData'));
    assert.equal(stored.tequila.don_julio_70.label, 'Don Julio 70');
    assert.equal(stored.tequila.herradura_reposado.label, 'Herradura Reposado');
  });

  it('rejects a duplicate against the stored catalog even if this tab never loaded it', () => {
    storage.setItem('allBottleData', JSON.stringify({
      tequila: {
        patron: seedCatalog.tequila.patron,
        don_julio_70: donJulio,
      },
    }));

    const result = addBottleToStoredCatalog({
      fallbackCatalog: seedCatalog,
      liquorType: 'tequila',
      bottleKey: 'don_julio_70',
      bottle: donJulio,
      storage,
    });

    assert.equal(result.duplicate, true);
    const stored = JSON.parse(storage.getItem('allBottleData'));
    assert.equal(stored.tequila.don_julio_70.label, 'Don Julio 70');
    assert.equal(stored.tequila.herradura_reposado, undefined);
  });

  it('falls back to the in-memory catalog when stored JSON is corrupt', () => {
    storage.setItem('allBottleData', '{not json');
    const catalog = readStoredBottleCatalog(seedCatalog, storage);
    assert.equal(catalog.tequila.patron.label, 'Patrón');
  });
});

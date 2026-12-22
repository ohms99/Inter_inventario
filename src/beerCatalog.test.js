import test from 'node:test';
import assert from 'node:assert/strict';
import { addBeerToStoredCatalog, readStoredBeerCatalog } from './beerCatalog.js';

function installMemoryStorage() {
  const store = new Map();
  globalThis.localStorage = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

const seedCatalog = {
  miller_high_life_media: { label: 'Miller High Life', category: 'Media' },
};

test('adding a beer keeps a catalog entry another tab already saved', () => {
  installMemoryStorage();
  localStorage.setItem('beerCatalog', JSON.stringify({
    ...seedCatalog,
    'corona-extra_media': { label: 'Corona Extra', category: 'Media' },
  }));

  const staleTabCatalog = { ...seedCatalog };
  const result = addBeerToStoredCatalog(
    'modelo-especial_media',
    { label: 'Modelo Especial', category: 'Media' },
    staleTabCatalog,
  );

  assert.equal(result.duplicate, false);
  assert.equal(result.catalog['corona-extra_media'].label, 'Corona Extra');
  assert.equal(result.catalog['modelo-especial_media'].label, 'Modelo Especial');
  assert.deepEqual(readStoredBeerCatalog(), result.catalog);
});

test('duplicate check uses the catalog already stored by another tab', () => {
  installMemoryStorage();
  localStorage.setItem('beerCatalog', JSON.stringify({
    ...seedCatalog,
    'corona-extra_media': { label: 'Corona Extra', category: 'Media' },
  }));

  const result = addBeerToStoredCatalog(
    'corona-extra_media',
    { label: 'Corona Extra', category: 'Media' },
    seedCatalog,
  );

  assert.equal(result.duplicate, true);
  assert.equal(result.catalog['corona-extra_media'].label, 'Corona Extra');
  assert.equal(Object.keys(readStoredBeerCatalog()).includes('corona-extra_media'), true);
});

test('unreadable stored catalog falls back to the in-memory catalog', () => {
  installMemoryStorage();
  localStorage.setItem('beerCatalog', '{bad json');

  const result = addBeerToStoredCatalog(
    'corona-extra_media',
    { label: 'Corona Extra', category: 'Media' },
    seedCatalog,
  );

  assert.equal(result.duplicate, false);
  assert.equal(result.catalog.miller_high_life_media.label, 'Miller High Life');
  assert.equal(result.catalog['corona-extra_media'].label, 'Corona Extra');
});

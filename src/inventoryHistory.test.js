import test from 'node:test';
import assert from 'node:assert/strict';
import { appendInventorySession, readStoredHistory } from './inventoryHistory.js';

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

test('append keeps a session another tab already saved', () => {
  installMemoryStorage();
  const first = { startDate: '2026-12-21T10:00:00.000Z', items: { patron: { currentWeight_g: 776 } } };
  const second = { startDate: '2026-12-21T11:00:00.000Z', items: { patron: { currentWeight_g: 700 } } };

  appendInventorySession('inventoryHistory', first, []);
  const staleTabHistory = [];
  const updated = appendInventorySession('inventoryHistory', second, staleTabHistory);

  assert.equal(updated.length, 2);
  assert.equal(updated[0].items.patron.currentWeight_g, 776);
  assert.equal(updated[1].items.patron.currentWeight_g, 700);
  assert.deepEqual(readStoredHistory('inventoryHistory'), updated);
});

test('append falls back to in-memory history when stored JSON is unreadable', () => {
  installMemoryStorage();
  localStorage.setItem('beerInventoryHistory', '{bad json');
  const fallback = [{ startDate: '2026-12-20T10:00:00.000Z', items: {} }];
  const session = { startDate: '2026-12-21T10:00:00.000Z', items: { miller: { count: 4 } } };

  const updated = appendInventorySession('beerInventoryHistory', session, fallback);

  assert.equal(updated.length, 2);
  assert.equal(updated[1].items.miller.count, 4);
});

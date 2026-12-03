import assert from 'node:assert/strict';
import test from 'node:test';
import config from '../vite.config.js';
import { APP_BASENAME } from './appBase.js';

test('GitHub Pages project path is the router basename and the asset base', () => {
  assert.equal(APP_BASENAME, '/Inter_inventario');
  assert.equal(config.base, '/Inter_inventario/');
});

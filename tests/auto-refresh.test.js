import test from 'node:test';
import assert from 'node:assert/strict';
import { startAutoRefresh } from '../integrations/board/auto-refresh.js';

test('board refreshes every 30 seconds while visible and on return', () => {
  let tick, visibilityChange, reads = 0;
  const document = { hidden: false, addEventListener: (_, callback) => { visibilityChange = callback; }, removeEventListener: () => {} };
  startAutoRefresh({ document, refresh: () => { reads++; }, setInterval: (callback, delay) => {
    assert.equal(delay, 30000); tick = callback; return 1;
  } });
  tick(); assert.equal(reads, 1);
  document.hidden = true; tick(); visibilityChange(); assert.equal(reads, 1);
  document.hidden = false; visibilityChange(); assert.equal(reads, 2);
});

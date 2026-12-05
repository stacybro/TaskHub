import test from 'node:test';
import assert from 'node:assert/strict';
import { dueDisplay, startDisplay, startsLater } from '../integrations/board/due-display.js';

test('date-only deadlines keep calendar-day meaning', () => {
  const now = new Date(2026, 11, 2, 12, 0);
  assert.equal(dueDisplay({ dueDate: null, dueTime: null }, now), null);
  assert.deepEqual(dueDisplay({ dueDate: '2026-12-02', dueTime: null }, now), { overdue: false, label: 'Today' });
  assert.deepEqual(dueDisplay({ dueDate: '2026-12-04', dueTime: null }, now), { overdue: false, label: '2d left' });
  assert.deepEqual(dueDisplay({ dueDate: '2026-12-01', dueTime: null }, now), { overdue: true, label: '1d' });
});

test('timed deadline badge changes across hour and day boundaries', () => {
  const task = { dueDate: '2026-12-02', dueTime: '12:00' };
  assert.deepEqual(dueDisplay(task, new Date(2026, 11, 2, 11, 1)), { overdue: false, label: '<1h left' });
  assert.deepEqual(dueDisplay(task, new Date(2026, 11, 2, 11, 0)), { overdue: false, label: '1h left' });
  assert.deepEqual(dueDisplay(task, new Date(2026, 11, 2, 12, 0)), { overdue: false, label: 'Due now' });
  assert.deepEqual(dueDisplay(task, new Date(2026, 11, 2, 12, 1)), { overdue: true, label: '<1h' });
  assert.deepEqual(dueDisplay(task, new Date(2026, 11, 3, 12, 1)), { overdue: true, label: '2d' });
});

test('future start badge uses compact days and hours', () => {
  const now = new Date(2026, 11, 2, 8, 0);
  assert.equal(startDisplay({ startDate: '2026-12-04', startTime: null }, now), '2d');
  assert.equal(startDisplay({ startDate: '2026-12-02', startTime: '10:00' }, now), '2h');
  assert.equal(startDisplay({ startDate: '2026-12-02', startTime: '08:30' }, now), '<1h');
  assert.equal(startDisplay({ startDate: '2026-12-02', startTime: '08:00' }, now), null);
});

test('future start changes to active at local date or time', () => {
  const before = new Date(2026, 11, 2, 8, 59);
  const at = new Date(2026, 11, 2, 9, 0);
  assert.equal(startsLater({ startDate: null, startTime: null }, before), false);
  assert.equal(startsLater({ startDate: '2026-12-02', startTime: null }, before), false);
  assert.equal(startsLater({ startDate: '2026-12-03', startTime: null }, before), true);
  assert.equal(startsLater({ startDate: '2026-12-02', startTime: '09:00' }, before), true);
  assert.equal(startsLater({ startDate: '2026-12-02', startTime: '09:00' }, at), false);
});

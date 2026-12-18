import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { TaskHub } from '../packages/core/tasks.js';
import { JsonFileStore } from '../packages/core/json-file-store.js';
import { TaskHubError } from '../packages/core/validation.js';

async function fixture(t) {
  const root = join(process.cwd(), '.taskhub', 'test');
  await mkdir(root, { recursive: true });
  const dir = await mkdtemp(join(root, 'run-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, 'tasks.json');
  const store = new JsonFileStore(path);
  const hub = new TaskHub(store, { now: () => '2026-11-07T12:00:00.000Z' });
  return { hub, store, path };
}

test('recurrence advances atomically and preserves completed occurrences', async t => {
  const { hub, path } = await fixture(t);
  const operationId = randomUUID();
  const original = await hub.create({ operationId: randomUUID(), title: 'Water plants',
    startDate: '2026-11-06', dueDate: '2026-11-07', dueTime: '09:00',
    recurrence: { kind: 'daily' } });
  const completed = await hub.complete({ operationId, id: original.id, expectedRevision: 1 });
  const tasks = await hub.list();
  assert.equal(tasks.length, 2);
  assert.equal(completed.completedAt, '2026-11-07T12:00:00.000Z');
  assert.equal(tasks[1].dueDate, '2026-11-08');
  assert.equal(tasks[1].startDate, '2026-11-07');
  assert.equal(tasks[1].dueTime, '09:00');
  assert.deepEqual(await hub.complete({ operationId, id: original.id, expectedRevision: 1 }), completed);
  assert.equal((await hub.list()).length, 2);
  assert.equal((await new TaskHub(new JsonFileStore(path)).list()).length, 2);
  const reopened = await hub.reopen({ operationId: randomUUID(), id: original.id, expectedRevision: 2 });
  assert.equal(reopened.recurrence, null);
});

test('recurrence rules skip missed dates and reject invalid schedules', async t => {
  const { hub } = await fixture(t);
  for (const [rule, expected] of [
    [{ kind: 'weekdays' }, '2026-11-09'],
    [{ kind: 'weekly', days: [1, 3] }, '2026-11-09'],
    [{ kind: 'monthly', days: [5, 15] }, '2026-11-15']
  ]) {
    const task = await hub.create({ operationId: randomUUID(), title: 'Cycle', dueDate: '2026-11-01', recurrence: rule });
    await hub.complete({ operationId: randomUUID(), id: task.id, expectedRevision: 1 });
    const next = (await hub.list()).find(item => item.status === 'open' && item.id !== task.id &&
      item.title === 'Cycle' && item.dueDate === expected);
    assert.ok(next);
  }
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'No date', recurrence: { kind: 'daily' } }), { code: 'INVALID_INPUT' });
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'Bad days', dueDate: '2026-11-07', recurrence: { kind: 'weekly', days: [7] } }), { code: 'INVALID_INPUT' });
});

test('version 7 tasks migrate to a null recurrence and version 8 validates rules', async t => {
  const { hub, path } = await fixture(t);
  const task = await hub.create({ operationId: randomUUID(), title: 'Legacy' });
  const document = JSON.parse(await readFile(path, 'utf8'));
  document.version = 7;
  delete document.tasks[0].recurrence;
  await writeFile(path, JSON.stringify(document));
  assert.equal((await hub.list())[0].recurrence, null);
  const updated = await hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, notes: 'migrated' });
  assert.equal(updated.recurrence, null);
  const migrated = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(migrated.version, 8);
  migrated.tasks[0].recurrence = { kind: 'weekly', days: [8] };
  await writeFile(path, JSON.stringify(migrated));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
});

test('create, list, update, complete, backup, and restart', async t => {
  const { hub, path } = await fixture(t);
  const created = await hub.create({ operationId: randomUUID(), title: ' Buy milk ', dueDate: '2026-11-09' });
  assert.equal(created.title, 'Buy milk');
  assert.equal(created.revision, 1);
  assert.equal(created.status, 'open');
  const updated = await hub.update({ operationId: randomUUID(), id: created.id, expectedRevision: 1, notes: '2 percent' });
  assert.equal(updated.revision, 2);
  const completed = await hub.complete({ operationId: randomUUID(), id: created.id, expectedRevision: 2 });
  assert.equal(completed.status, 'completed');
  assert.equal(completed.revision, 3);
  assert.equal(completed.completedAt, '2026-11-07T12:00:00.000Z');
  assert.deepEqual(await new TaskHub(new JsonFileStore(path)).list(), [completed]);
  assert.equal(JSON.parse(await readFile(path, 'utf8')).version, 8);
  assert.equal((await readFile(path + '.bak', 'utf8')).includes('2 percent'), true);
});

test('completion date survives edits and clears when reopened', async t => {
  const { store } = await fixture(t);
  let stamp = '2026-12-05T10:00:00.000Z';
  const hub = new TaskHub(store, { now: () => stamp });
  const created = await hub.create({ operationId: randomUUID(), title: 'Cycle' });
  assert.equal(created.completedAt, null);
  stamp = '2026-12-05T11:00:00.000Z';
  const completed = await hub.complete({ operationId: randomUUID(), id: created.id, expectedRevision: 1 });
  assert.equal(completed.completedAt, stamp);
  stamp = '2026-12-06T12:00:00.000Z';
  const edited = await hub.update({ operationId: randomUUID(), id: created.id, expectedRevision: 2, notes: 'Later edit' });
  assert.equal(edited.completedAt, completed.completedAt);
  const reopened = await hub.reopen({ operationId: randomUUID(), id: created.id, expectedRevision: 3 });
  assert.equal(reopened.completedAt, null);
  stamp = '2026-12-07T13:00:00.000Z';
  const completedAgain = await hub.complete({ operationId: randomUUID(), id: created.id, expectedRevision: 4 });
  assert.equal(completedAgain.completedAt, stamp);
});

test('version 6 completed tasks migrate with unknown dates and preserve old retries', async t => {
  const { hub, path } = await fixture(t);
  const created = await hub.create({ operationId: randomUUID(), title: 'Older completed task' });
  const operationId = randomUUID();
  await hub.complete({ operationId, id: created.id, expectedRevision: 1 });
  const old = JSON.parse(await readFile(path, 'utf8'));
  old.version = 6;
  for (const task of old.tasks) delete task.completedAt;
  for (const entry of Object.values(old.operations)) delete entry.result.completedAt;
  await writeFile(path, JSON.stringify(old));
  assert.equal((await hub.list())[0].completedAt, null);
  assert.equal(JSON.parse(await readFile(path, 'utf8')).version, 6);
  const prior = await hub.complete({ operationId, id: created.id, expectedRevision: 1 });
  assert.equal(Object.hasOwn(prior, 'completedAt'), false);
  const edited = await hub.update({ operationId: randomUUID(), id: created.id, expectedRevision: 2, notes: 'Migrated' });
  assert.equal(edited.completedAt, null);
  assert.equal(JSON.parse(await readFile(path, 'utf8')).version, 8);
});

test('version 7 rejects missing or invalid completion dates', async t => {
  const { hub, path } = await fixture(t);
  await hub.create({ operationId: randomUUID(), title: 'Validate completion' });
  const doc = JSON.parse(await readFile(path, 'utf8'));
  delete doc.tasks[0].completedAt;
  await writeFile(path, JSON.stringify(doc));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
  doc.tasks[0].completedAt = '2026-12-05T12:00:00.000Z';
  await writeFile(path, JSON.stringify(doc));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
  doc.tasks[0].completedAt = 'not a date';
  await writeFile(path, JSON.stringify(doc));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
});

test('every write is idempotent and rejects operation ID reuse with different arguments', async t => {
  const { hub } = await fixture(t);
  const createId = randomUUID();
  const first = await hub.create({ operationId: createId, title: ' Task ' });
  assert.deepEqual(await hub.create({ operationId: createId, title: 'Task' }), first);
  assert.deepEqual(await hub.create({ operationId: createId.toUpperCase(), title: 'Task' }), first);
  await assert.rejects(hub.create({ operationId: createId, title: 'Different' }), { code: 'OPERATION_ID_REUSED' });
  const updateId = randomUUID();
  const updated = await hub.update({ operationId: updateId, id: first.id, expectedRevision: 1, notes: 'hi' });
  assert.deepEqual(await hub.update({ operationId: updateId, id: first.id, expectedRevision: 1, notes: 'hi' }), updated);
  await assert.rejects(hub.update({ operationId: updateId, id: first.id, expectedRevision: 1, notes: 'bye' }), { code: 'OPERATION_ID_REUSED' });
  const completeId = randomUUID();
  const done = await hub.complete({ operationId: completeId, id: first.id, expectedRevision: 2 });
  assert.deepEqual(await hub.complete({ operationId: completeId, id: first.id, expectedRevision: 2 }), done);
  await assert.rejects(hub.complete({ operationId: completeId, id: first.id, expectedRevision: 3 }), { code: 'OPERATION_ID_REUSED' });
  assert.equal((await hub.list()).length, 1);
  assert.equal((await hub.list())[0].revision, 3);
});

test('delete removes a task and its order, survives restart, and retries safely', async t => {
  const { hub, path } = await fixture(t);
  const first = await hub.create({ operationId: randomUUID(), title: 'Keep' });
  const doomed = await hub.create({ operationId: randomUUID(), title: 'Delete' });
  const operationId = randomUUID();
  await assert.rejects(hub.delete({ operationId: randomUUID(), id: doomed.id, expectedRevision: 2 }), { code: 'CONFLICT' });
  const deleted = await hub.delete({ operationId, id: doomed.id, expectedRevision: 1 });
  assert.deepEqual(deleted, doomed);
  assert.deepEqual((await hub.snapshot()).tasks, [first]);
  const restarted = new TaskHub(new JsonFileStore(path));
  assert.deepEqual(await restarted.delete({ operationId, id: doomed.id, expectedRevision: 1 }), doomed);
  assert.deepEqual((await restarted.snapshot()).tasks, [first]);
  await assert.rejects(restarted.delete({ operationId, id: first.id, expectedRevision: 1 }), { code: 'OPERATION_ID_REUSED' });
  await assert.rejects(restarted.delete({ operationId: randomUUID(), id: doomed.id, expectedRevision: 1 }), { code: 'NOT_FOUND' });
});

test('named lists group tasks and migrate version 4 data', async t => {
  const { hub, path } = await fixture(t);
  const task = await hub.create({ operationId: randomUUID(), title: 'Existing task' });
  const original = JSON.parse(await readFile(path, 'utf8'));
  await writeFile(path, JSON.stringify({ ...original, version: 4, lists: undefined,
    tasks: original.tasks.map(({ listId: _listId, ...rest }) => rest) }));
  assert.deepEqual((await hub.snapshot()).lists, []);
  assert.equal((await hub.list())[0].listId, null);
  const operationId = randomUUID();
  const created = await hub.createList({ operationId, name: ' Errands ' });
  assert.equal(created.name, 'Errands');
  assert.deepEqual(await hub.createList({ operationId, name: 'Errands' }), created);
  await assert.rejects(hub.createList({ operationId, name: 'Other' }), { code: 'OPERATION_ID_REUSED' });
  await assert.rejects(hub.createList({ operationId: randomUUID(), name: 'errands' }), { code: 'ALREADY_EXISTS' });
  await assert.rejects(hub.createList({ operationId: randomUUID(), name: ' ' }), { code: 'INVALID_INPUT' });
  const assigned = await hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: task.revision, listId: created.id });
  assert.equal(assigned.listId, created.id);
  const second = await hub.create({ operationId: randomUUID(), title: 'Other', listId: created.id });
  assert.equal(second.listId, created.id);
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'Bad list', listId: randomUUID() }), { code: 'NOT_FOUND' });
  await assert.rejects(hub.update({ operationId: randomUUID(), id: second.id, expectedRevision: 1, listId: randomUUID() }), { code: 'NOT_FOUND' });
  const unassigned = await hub.update({ operationId: randomUUID(), id: second.id, expectedRevision: 1, listId: null });
  assert.equal(unassigned.listId, null);
  const restarted = new TaskHub(new JsonFileStore(path));
  assert.deepEqual((await restarted.snapshot()).lists, [created]);
  assert.deepEqual((await restarted.list()).map(item => item.listId), [created.id, null]);
  assert.equal(JSON.parse(await readFile(path, 'utf8')).version, 8);
  const invalid = JSON.parse(await readFile(path, 'utf8'));
  invalid.lists.push({ id: randomUUID(), name: 'ERRANDS' });
  await writeFile(path, JSON.stringify(invalid));
  await assert.rejects(restarted.snapshot(), { code: 'DATA_CORRUPT' });
  invalid.lists.pop(); invalid.tasks[0].listId = randomUUID();
  await writeFile(path, JSON.stringify(invalid));
  await assert.rejects(restarted.snapshot(), { code: 'DATA_CORRUPT' });
});

test('intermediate version 5 tasks without listId load as No list', async t => {
  const { hub, path } = await fixture(t);
  const task = await hub.create({ operationId: randomUUID(), title: 'Existing task' });
  const stored = JSON.parse(await readFile(path, 'utf8'));
  stored.version = 5;
  delete stored.tasks[0].startDate;
  delete stored.tasks[0].startTime;
  delete stored.tasks[0].listId;
  delete stored.operations[Object.keys(stored.operations)[0]].result.listId;
  await writeFile(path, JSON.stringify(stored));
  assert.equal((await hub.list())[0].listId, null);
  assert.equal(JSON.parse(await readFile(path, 'utf8')).tasks[0].listId, undefined);
  await hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, notes: 'Migrated' });
  assert.equal(JSON.parse(await readFile(path, 'utf8')).tasks[0].listId, null);
});

test('start date and time persist, update, clear, and migrate version 5', async t => {
  const { hub, path } = await fixture(t);
  const task = await hub.create({ operationId: randomUUID(), title: 'Future', startDate: '2026-12-20', startTime: '09:30' });
  assert.equal(task.startDate, '2026-12-20');
  assert.equal(task.startTime, '09:30');
  assert.equal((await new TaskHub(new JsonFileStore(path)).list())[0].startTime, '09:30');
  const dateOnly = await hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, startTime: null });
  assert.equal(dateOnly.startDate, '2026-12-20');
  assert.equal(dateOnly.startTime, null);
  const cleared = await hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 2, startDate: null });
  assert.equal(cleared.startDate, null);
  assert.equal(cleared.startTime, null);
  const saved = JSON.parse(await readFile(path, 'utf8'));
  saved.version = 5;
  for (const item of saved.tasks) { delete item.startDate; delete item.startTime; }
  for (const entry of Object.values(saved.operations)) {
    delete entry.result.startDate; delete entry.result.startTime;
  }
  await writeFile(path, JSON.stringify(saved));
  assert.equal((await hub.list())[0].startDate, null);
  assert.equal(JSON.parse(await readFile(path, 'utf8')).version, 5);
  await hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 3, notes: 'Migrated' });
  const migrated = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(migrated.version, 8);
  assert.equal(migrated.tasks[0].startDate, null);
  assert.equal(migrated.tasks[0].startTime, null);
});

test('start fields reject invalid inputs and corrupt version 6 records', async t => {
  const { hub, path } = await fixture(t);
  for (const startDate of ['2026-02-30', '2026-1-02', 'tomorrow'])
    await assert.rejects(hub.create({ operationId: randomUUID(), title: 'Bad', startDate }), { code: 'INVALID_INPUT' });
  for (const startTime of ['24:00', '9:00', '12:60'])
    await assert.rejects(hub.create({ operationId: randomUUID(), title: 'Bad', startDate: '2026-12-20', startTime }), { code: 'INVALID_INPUT' });
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'Bad', startTime: '09:00' }), { code: 'INVALID_INPUT' });
  const task = await hub.create({ operationId: randomUUID(), title: 'Valid', startDate: '2026-12-20', startTime: '09:00' });
  await assert.rejects(hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, startDate: null, startTime: '09:00' }), { code: 'INVALID_INPUT' });
  const doc = JSON.parse(await readFile(path, 'utf8'));
  delete doc.tasks[0].startDate;
  await writeFile(path, JSON.stringify(doc));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
  doc.tasks[0].startDate = '2026-12-20'; doc.tasks[0].startTime = '25:30';
  await writeFile(path, JSON.stringify(doc));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
});

test('stale revisions conflict without overwriting and missing IDs fail', async t => {
  const { hub } = await fixture(t);
  const task = await hub.create({ operationId: randomUUID(), title: 'A' });
  await hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, title: 'B' });
  await assert.rejects(hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, title: 'C' }),
    error => error.code === 'CONFLICT' && error.details.current.title === 'B');
  await assert.rejects(hub.complete({ operationId: randomUUID(), id: randomUUID(), expectedRevision: 1 }), { code: 'NOT_FOUND' });
  assert.equal((await hub.list())[0].title, 'B');
});

test('manual order survives restart, completion, reopening, and stale reorder attempts', async t => {
  const { hub, path } = await fixture(t);
  const a = await hub.create({ operationId: randomUUID(), title: 'A' });
  const b = await hub.create({ operationId: randomUUID(), title: 'B' });
  const c = await hub.create({ operationId: randomUUID(), title: 'C' });
  const before = await hub.snapshot();
  const operationId = randomUUID();
  const input = { operationId, id: c.id, beforeId: a.id, expectedStoreRevision: before.storeRevision };
  assert.equal((await hub.reorder(input)).id, c.id);
  assert.deepEqual((await hub.list()).map(task => task.title), ['C', 'A', 'B']);
  assert.equal((await hub.reorder(input)).id, c.id);
  await assert.rejects(hub.reorder({ ...input, beforeId: b.id }), { code: 'OPERATION_ID_REUSED' });
  await assert.rejects(hub.reorder({ operationId: randomUUID(), id: b.id, beforeId: c.id,
    expectedStoreRevision: before.storeRevision }), { code: 'CONFLICT' });
  assert.deepEqual((await new TaskHub(new JsonFileStore(path)).list()).map(task => task.title), ['C', 'A', 'B']);
  const completed = await hub.complete({ operationId: randomUUID(), id: a.id, expectedRevision: a.revision });
  await assert.rejects(hub.reorder({ operationId: randomUUID(), id: a.id, beforeId: b.id,
    expectedStoreRevision: (await hub.snapshot()).storeRevision }), { code: 'INVALID_INPUT' });
  await hub.reopen({ operationId: randomUUID(), id: a.id, expectedRevision: completed.revision });
  assert.deepEqual((await hub.list()).map(task => task.title), ['C', 'A', 'B']);
  assert.equal((await hub.list()).find(task => task.id === c.id).revision, c.revision);
});

test('version 4 rejects missing or duplicate task order', async t => {
  const { hub, path } = await fixture(t);
  const task = await hub.create({ operationId: randomUUID(), title: 'A' });
  const doc = JSON.parse(await readFile(path, 'utf8'));
  await writeFile(path, JSON.stringify({ ...doc, taskOrder: [] }));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
  await writeFile(path, JSON.stringify({ ...doc, taskOrder: [task.id, task.id] }));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
});

test('version 3 gains the previous Board order on the next write', async t => {
  const { hub, path } = await fixture(t);
  const stamp = '2026-11-07T10:00:00.000Z';
  const later = { id: randomUUID(), title: 'Later', notes: '', dueDate: '2026-12-20', dueTime: null,
    status: 'open', revision: 1, createdAt: stamp, updatedAt: stamp };
  const sooner = { ...later, id: randomUUID(), title: 'Sooner', dueDate: '2026-12-10' };
  const original = { version: 3, storeRevision: 0, tasks: [later, sooner], operations: {} };
  await writeFile(path, JSON.stringify(original));
  assert.deepEqual((await hub.list()).map(task => task.title), ['Sooner', 'Later']);
  assert.equal(JSON.parse(await readFile(path, 'utf8')).version, 3);
  await hub.update({ operationId: randomUUID(), id: later.id, expectedRevision: 1, notes: 'edited' });
  const stored = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(stored.version, 8);
  assert.deepEqual(stored.taskOrder, [sooner.id, later.id]);
  assert.equal(JSON.parse(await readFile(path + '.bak', 'utf8')).version, 3);
});

test('version 1 is read and migrated on first successful write, preserving fields', async t => {
  const { hub, path } = await fixture(t);
  const old = { id: randomUUID(), title: 'Old', notes: '', dueDate: null, status: 'open',
    createdAt: '2026-11-07T10:00:00.000Z', updatedAt: '2026-11-07T10:00:00.000Z' };
  const source = JSON.stringify({ version: 1, tasks: [old] });
  await writeFile(path, source);
  assert.deepEqual(await hub.list(), [{ ...old, dueTime: null, startDate: null, startTime: null, completedAt: null, recurrence: null, listId: null, revision: 1 }]);
  assert.equal(await readFile(path, 'utf8'), source);
  await hub.complete({ operationId: randomUUID(), id: old.id, expectedRevision: 1 });
  const stored = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(stored.version, 8);
  assert.equal(stored.tasks[0].id, old.id);
  assert.equal(stored.tasks[0].createdAt, old.createdAt);
  assert.equal(JSON.parse(await readFile(path + '.bak', 'utf8')).version, 1);
});

test('version 2 migration preserves date-only task and operation retry', async t => {
  const { hub, path } = await fixture(t);
  const operationId = randomUUID();
  const task = { id: randomUUID(), title: 'Old due date', notes: '', dueDate: '2026-12-02',
    status: 'open', revision: 1, createdAt: '2026-11-07T10:00:00.000Z', updatedAt: '2026-11-07T10:00:00.000Z' };
  const legacy = { version: 2, storeRevision: 1, tasks: [task], operations: {
    [operationId]: { signature: JSON.stringify({ kind: 'create', args: { title: task.title, notes: '', dueDate: task.dueDate } }), result: task }
  } };
  const source = JSON.stringify(legacy);
  await writeFile(path, source);
  assert.equal((await hub.list())[0].dueTime, null);
  assert.equal(await readFile(path, 'utf8'), source);
  assert.deepEqual(await hub.create({ operationId, title: task.title, dueDate: task.dueDate }), task);
  const updated = await hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, dueTime: '14:30' });
  assert.equal(updated.dueTime, '14:30');
  assert.equal(JSON.parse(await readFile(path, 'utf8')).version, 8);
  assert.equal(JSON.parse(await readFile(path + '.bak', 'utf8')).version, 2);
  assert.deepEqual(await hub.create({ operationId, title: task.title, dueDate: task.dueDate }), task);
});

test('due time validation and clearing preserve date-only behavior', async t => {
  const { hub } = await fixture(t);
  for (const dueTime of ['24:00', '9:00', '12:60', '12:00:00'])
    await assert.rejects(hub.create({ operationId: randomUUID(), title: 'Invalid', dueDate: '2026-12-02', dueTime }), { code: 'INVALID_INPUT' });
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'No date', dueTime: '09:00' }), { code: 'INVALID_INPUT' });
  const task = await hub.create({ operationId: randomUUID(), title: 'Timed', dueDate: '2026-12-02', dueTime: '09:00' });
  assert.equal(task.dueTime, '09:00');
  await assert.rejects(hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, dueDate: null, dueTime: '09:00' }), { code: 'INVALID_INPUT' });
  const cleared = await hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, dueDate: null });
  assert.equal(cleared.dueDate, null);
  assert.equal(cleared.dueTime, null);
  await assert.rejects(hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 2, dueTime: '09:00' }), { code: 'INVALID_INPUT' });
});

test('version 3 rejects missing or invalid due time in stored records', async t => {
  const { hub, path } = await fixture(t);
  const task = await hub.create({ operationId: randomUUID(), title: 'Valid' });
  const document = JSON.parse(await readFile(path, 'utf8'));
  delete document.tasks[0].dueTime;
  await writeFile(path, JSON.stringify(document));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
  document.tasks[0].dueTime = '25:30';
  await writeFile(path, JSON.stringify(document));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
  assert.equal(task.title, 'Valid');
});

test('corrupt data is never replaced with an empty list; backup remains inspectable', async t => {
  const { hub, store, path } = await fixture(t);
  await hub.create({ operationId: randomUUID(), title: 'Safe' });
  await hub.create({ operationId: randomUUID(), title: 'Another' });
  await writeFile(path, '{broken');
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'No write' }), { code: 'DATA_CORRUPT' });
  assert.equal(await readFile(path, 'utf8'), '{broken');
  assert.equal((await store.readBackup()).tasks.length, 1);
});

test('missing primary with backup requires explicit recovery', async t => {
  const { hub, path, store } = await fixture(t);
  await hub.create({ operationId: randomUUID(), title: 'Original' });
  await hub.create({ operationId: randomUUID(), title: 'Next' });
  await rm(path);
  await assert.rejects(hub.list(), { code: 'RECOVERY_REQUIRED' });
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'Never saved' }), { code: 'RECOVERY_REQUIRED' });
  assert.equal((await store.readBackup()).tasks[0].title, 'Original');
});

test('malformed version 1 task and operation ledger are rejected', async t => {
  const { hub, path } = await fixture(t);
  await writeFile(path, JSON.stringify({ version: 1, tasks: [{ id: randomUUID(), title: 'Incomplete' }] }));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
  await writeFile(path, JSON.stringify({ version: 2, storeRevision: 1, tasks: [], operations: { bad: {} } }));
  await assert.rejects(hub.list(), { code: 'DATA_CORRUPT' });
});

test('validation, lock conflict, and persistence failure', async t => {
  const { hub, path } = await fixture(t);
  await assert.rejects(hub.create({ operationId: randomUUID(), title: ' ' }), { code: 'INVALID_INPUT' });
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'x', dueDate: '2026-02-30' }), { code: 'INVALID_INPUT' });
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'x'.repeat(201) }), { code: 'INVALID_INPUT' });
  await writeFile(path + '.lock', 'locked');
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'Locked' }), { code: 'STORE_LOCKED' });
  await rm(path + '.lock');
  const task = await hub.create({ operationId: randomUUID(), title: 'Saved' });
  await writeFile(path + '.bak', 'old backup');
  await rm(path + '.bak');
  await mkdir(path + '.bak');
  await assert.rejects(hub.update({ operationId: randomUUID(), id: task.id, expectedRevision: 1, title: 'Failed' }));
  assert.equal((await hub.list())[0].title, 'Saved');
});

test('uncertain outcome resolves from persisted operation or remains explicit', async () => {
  const operationId = randomUUID();
  const saved = { id: randomUUID(), title: 'Recovered' };
  let document = { version: 4, storeRevision: 0, tasks: [], taskOrder: [], operations: {} };
  let persist = true;
  const store = {
    async read() { return document; },
    async transact(transform) {
      if (persist) transform(document);
      throw new TaskHubError('OUTCOME_UNKNOWN', 'Write outcome is unknown');
    }
  };
  const hub = new TaskHub(store, { id: () => saved.id });
  const recovered = await hub.create({ operationId, title: 'Recovered' });
  assert.equal(recovered.id, saved.id);
  document = { version: 4, storeRevision: 0, tasks: [], taskOrder: [], operations: {} };
  persist = false;
  await assert.rejects(hub.create({ operationId: randomUUID(), title: 'Not confirmed' }), { code: 'OUTCOME_UNKNOWN' });
});

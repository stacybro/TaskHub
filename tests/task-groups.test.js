import test from 'node:test';
import assert from 'node:assert/strict';
import { taskGroups } from '../integrations/board/task-groups.js';

test('completed tasks appear only when requested and follow the list filter', () => {
  const tasks = [
    { id: 'open', status: 'open', listId: 'a', dueDate: null, startDate: null },
    { id: 'done-a', status: 'completed', listId: 'a', dueDate: null, startDate: null },
    { id: 'done-b', status: 'completed', listId: 'b', dueDate: null, startDate: null }
  ];
  const ids = groups => groups.flatMap(([, group]) => group.map(task => task.id));
  assert.deepEqual(ids(taskGroups(tasks, 'a', false)), ['open']);
  assert.deepEqual(ids(taskGroups(tasks, 'a', true)), ['open', 'done-a']);
  assert.deepEqual(ids(taskGroups(tasks, 'all', true)), ['open', 'done-a', 'done-b']);
});

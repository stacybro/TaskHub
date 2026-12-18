import { randomUUID } from 'node:crypto';
import { TaskHubError, normalizeCreate, normalizeUpdate, normalizeListName, uuid, revision } from './validation.js';
import { nextOccurrence, shiftDate, dayDifference } from './recurrence.js';

export class TaskHub {
  constructor(store, { now = () => new Date().toISOString(), id = randomUUID } = {}) {
    this.store = store;
    this.now = now;
    this.id = id;
  }
  async snapshot() {
    const doc = await this.store.read();
    const byId = new Map(doc.tasks.map(task => [task.id, task]));
    return { tasks: doc.taskOrder.map(id => byId.get(id)), lists: doc.lists, storeRevision: doc.storeRevision };
  }
  async list() { return (await this.snapshot()).tasks; }
  async createList({ operationId, name, ...extra }) {
    if (Object.keys(extra).length) throw new TaskHubError('INVALID_INPUT', 'Unsupported input field');
    operationId = uuid(operationId, 'operationId');
    name = normalizeListName(name);
    return this.write(operationId, 'createList', { name }, doc => {
      if (doc.lists.some(list => list.name.toLocaleLowerCase() === name.toLocaleLowerCase()))
        throw new TaskHubError('ALREADY_EXISTS', 'A list with this name already exists');
      const list = { id: this.id(), name };
      doc.lists.push(list);
      return list;
    });
  }
  async create({ operationId, ...input }) {
    operationId = uuid(operationId, 'operationId');
    const args = normalizeCreate(input);
    return this.write(operationId, 'create', args, doc => {
      const stamp = this.now();
      if (args.listId && !doc.lists.some(list => list.id === args.listId))
        throw new TaskHubError('NOT_FOUND', 'List not found');
      const task = { id: this.id(), ...args, listId: args.listId ?? null, dueTime: args.dueTime ?? null,
        startDate: args.startDate ?? null, startTime: args.startTime ?? null, recurrence: args.recurrence ?? null,
        status: 'open', revision: 1, createdAt: stamp, updatedAt: stamp, completedAt: null };
      doc.tasks.push(task);
      doc.taskOrder.push(task.id);
      return task;
    });
  }
  async update({ operationId, id, expectedRevision, ...input }) {
    operationId = uuid(operationId, 'operationId'); id = uuid(id, 'id'); revision(expectedRevision, 'expectedRevision');
    const changes = normalizeUpdate(input);
    const args = { id, expectedRevision, ...changes };
    return this.write(operationId, 'update', args, doc => {
      const index = findTask(doc, id, expectedRevision);
      if (changes.listId && !doc.lists.some(list => list.id === changes.listId))
        throw new TaskHubError('NOT_FOUND', 'List not found');
      const task = { ...doc.tasks[index], ...changes,
        dueTime: changes.dueDate === null ? null :
          (Object.hasOwn(changes, 'dueTime') ? changes.dueTime : doc.tasks[index].dueTime),
        startTime: changes.startDate === null ? null :
          (Object.hasOwn(changes, 'startTime') ? changes.startTime : doc.tasks[index].startTime),
        revision: doc.tasks[index].revision + 1, updatedAt: this.now() };
      if (task.dueTime && !task.dueDate) throw new TaskHubError('INVALID_INPUT', 'dueTime requires a dueDate');
      if (task.startTime && !task.startDate) throw new TaskHubError('INVALID_INPUT', 'startTime requires a startDate');
      if (task.recurrence && !task.dueDate && !task.startDate)
        throw new TaskHubError('INVALID_INPUT', 'recurrence requires a startDate or dueDate');
      doc.tasks[index] = task;
      return task;
    });
  }
  async complete({ operationId, id, expectedRevision, ...extra }) {
    if (Object.keys(extra).length) throw new TaskHubError('INVALID_INPUT', 'Unsupported input field');
    operationId = uuid(operationId, 'operationId'); id = uuid(id, 'id'); revision(expectedRevision, 'expectedRevision');
    const args = { id, expectedRevision };
    return this.write(operationId, 'complete', args, doc => {
      const index = findTask(doc, id, expectedRevision);
      const current = doc.tasks[index];
      const stamp = this.now();
      const task = current.status === 'completed' ? current :
        { ...current, status: 'completed', revision: current.revision + 1, updatedAt: stamp, completedAt: stamp };
      doc.tasks[index] = task;
      if (current.status === 'open' && current.recurrence) {
        const anchor = current.dueDate ?? current.startDate;
        let nextDate;
        try { nextDate = nextOccurrence(current.recurrence, anchor, stamp); }
        catch { throw new TaskHubError('INVALID_INPUT', 'No later recurrence date is available'); }
        const delta = dayDifference(anchor, nextDate);
        const next = { ...current, id: this.id(), startDate: shiftDate(current.startDate, delta),
          dueDate: shiftDate(current.dueDate, delta), status: 'open', revision: 1,
          createdAt: stamp, updatedAt: stamp, completedAt: null };
        doc.tasks.push(next);
        doc.taskOrder.push(next.id);
      }
      return task;
    });
  }
  async reopen({ operationId, id, expectedRevision, ...extra }) {
    if (Object.keys(extra).length) throw new TaskHubError('INVALID_INPUT', 'Unsupported input field');
    operationId = uuid(operationId, 'operationId'); id = uuid(id, 'id'); revision(expectedRevision, 'expectedRevision');
    const args = { id, expectedRevision };
    return this.write(operationId, 'reopen', args, doc => {
      const index = findTask(doc, id, expectedRevision);
      const current = doc.tasks[index];
      const task = current.status === 'open' ? current :
        { ...current, status: 'open', revision: current.revision + 1, updatedAt: this.now(), completedAt: null,
          recurrence: null };
      doc.tasks[index] = task;
      return task;
    });
  }
  async delete({ operationId, id, expectedRevision, ...extra }) {
    if (Object.keys(extra).length) throw new TaskHubError('INVALID_INPUT', 'Unsupported input field');
    operationId = uuid(operationId, 'operationId'); id = uuid(id, 'id'); revision(expectedRevision, 'expectedRevision');
    const args = { id, expectedRevision };
    return this.write(operationId, 'delete', args, doc => {
      const index = findTask(doc, id, expectedRevision);
      const [task] = doc.tasks.splice(index, 1);
      doc.taskOrder = doc.taskOrder.filter(taskId => taskId !== id);
      return task;
    });
  }
  async reorder({ operationId, id, beforeId, expectedStoreRevision, ...extra }) {
    if (Object.keys(extra).length) throw new TaskHubError('INVALID_INPUT', 'Unsupported input field');
    operationId = uuid(operationId, 'operationId'); id = uuid(id, 'id');
    if (beforeId !== null) beforeId = uuid(beforeId, 'beforeId');
    if (!Number.isSafeInteger(expectedStoreRevision) || expectedStoreRevision < 0)
      throw new TaskHubError('INVALID_INPUT', 'expectedStoreRevision must be a nonnegative integer');
    if (beforeId === id) throw new TaskHubError('INVALID_INPUT', 'A task cannot be moved before itself');
    const args = { id, beforeId, expectedStoreRevision };
    return this.write(operationId, 'reorder', args, doc => {
      if (doc.storeRevision !== expectedStoreRevision)
        throw new TaskHubError('CONFLICT', 'Task list changed since it was displayed');
      const moved = doc.tasks.find(task => task.id === id);
      const anchor = beforeId === null ? null : doc.tasks.find(task => task.id === beforeId);
      if (!moved || (beforeId !== null && !anchor)) throw new TaskHubError('NOT_FOUND', 'Task not found');
      if (moved.status !== 'open' || (anchor && anchor.status !== 'open'))
        throw new TaskHubError('INVALID_INPUT', 'Only open tasks can be reordered');
      doc.taskOrder = doc.taskOrder.filter(taskId => taskId !== id);
      const index = beforeId === null ? doc.taskOrder.length : doc.taskOrder.indexOf(beforeId);
      doc.taskOrder.splice(index, 0, id);
      return moved;
    });
  }
  async write(operationId, kind, args, apply) {
    const signature = JSON.stringify({ kind, args });
    try {
      return await this.store.transact(doc => {
        const prior = doc.operations[operationId];
        if (prior) {
          if (prior.signature !== signature) throw new TaskHubError('OPERATION_ID_REUSED', 'Operation ID was used with different arguments');
          return { changed: false, result: prior.result };
        }
        const result = apply(doc);
        doc.storeRevision++;
        doc.operations[operationId] = { signature, result };
        return { changed: true, result };
      });
    } catch (error) {
      if (error.code !== 'OUTCOME_UNKNOWN') throw error;
      try {
        const prior = (await this.store.read()).operations[operationId];
        if (prior?.signature === signature) return prior.result;
      } catch { /* preserve uncertain outcome */ }
      throw error;
    }
  }
}
function findTask(doc, id, expectedRevision) {
  const index = doc.tasks.findIndex(task => task.id === id);
  if (index < 0) throw new TaskHubError('NOT_FOUND', 'Task not found');
  const current = doc.tasks[index];
  if (current.revision !== expectedRevision) throw new TaskHubError('CONFLICT', 'Task changed since it was read', { current });
  return index;
}

export class TaskHubError extends Error {
  constructor(code, message, details = {}) { super(message); this.code = code; this.details = details; }
}
export function uuid(value, name) {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value))
    throw new TaskHubError('INVALID_INPUT', name + ' must be a UUID');
  return value.toLowerCase();
}
export function revision(value, name) {
  if (!Number.isSafeInteger(value) || value < 1) throw new TaskHubError('INVALID_INPUT', name + ' must be a positive integer');
  return value;
}
export function normalizeCreate(input) {
  only(input, ['title', 'notes', 'dueDate', 'dueTime', 'startDate', 'startTime', 'listId', 'recurrence']);
  const out = { title: title(input.title), notes: notes(input.notes ?? ''), dueDate: dueDate(input.dueDate ?? null) };
  if (Object.hasOwn(input, 'dueTime')) out.dueTime = dueTime(input.dueTime);
  if (Object.hasOwn(input, 'startDate')) out.startDate = calendarDate(input.startDate, 'startDate');
  if (Object.hasOwn(input, 'startTime')) out.startTime = clockTime(input.startTime, 'startTime');
  if (Object.hasOwn(input, 'listId')) out.listId = input.listId === null ? null : uuid(input.listId, 'listId');
  if (Object.hasOwn(input, 'recurrence')) out.recurrence = normalizeRecurrence(input.recurrence);
  if (out.dueTime && !out.dueDate) throw new TaskHubError('INVALID_INPUT', 'dueTime requires a dueDate');
  if (out.startTime && !out.startDate) throw new TaskHubError('INVALID_INPUT', 'startTime requires a startDate');
  if (out.recurrence && !out.dueDate && !out.startDate) throw new TaskHubError('INVALID_INPUT', 'recurrence requires a startDate or dueDate');
  return out;
}
export function normalizeUpdate(input) {
  only(input, ['title', 'notes', 'dueDate', 'dueTime', 'startDate', 'startTime', 'listId', 'recurrence']);
  const out = {};
  if (Object.hasOwn(input, 'title')) out.title = title(input.title);
  if (Object.hasOwn(input, 'notes')) out.notes = notes(input.notes);
  if (Object.hasOwn(input, 'dueDate')) out.dueDate = dueDate(input.dueDate);
  if (Object.hasOwn(input, 'dueTime')) out.dueTime = dueTime(input.dueTime);
  if (Object.hasOwn(input, 'startDate')) out.startDate = calendarDate(input.startDate, 'startDate');
  if (Object.hasOwn(input, 'startTime')) out.startTime = clockTime(input.startTime, 'startTime');
  if (Object.hasOwn(input, 'listId')) out.listId = input.listId === null ? null : uuid(input.listId, 'listId');
  if (Object.hasOwn(input, 'recurrence')) out.recurrence = normalizeRecurrence(input.recurrence);
  if (out.dueDate === null && out.dueTime) throw new TaskHubError('INVALID_INPUT', 'dueTime requires a dueDate');
  if (out.startDate === null && out.startTime) throw new TaskHubError('INVALID_INPUT', 'startTime requires a startDate');
  if (!Object.keys(out).length) throw new TaskHubError('INVALID_INPUT', 'Provide at least one field to update');
  return out;
}
export function normalizeListName(value) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 80)
    throw new TaskHubError('INVALID_INPUT', 'List name must be 1 to 80 characters');
  return value.trim();
}
export function normalizeRecurrence(value) {
  if (value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !['daily', 'weekdays', 'weekly', 'monthly'].includes(value.kind))
    throw new TaskHubError('INVALID_INPUT', 'recurrence kind must be daily, weekdays, weekly, or monthly');
  const selected = value.kind === 'weekly' || value.kind === 'monthly';
  if (Object.keys(value).some(key => !['kind', ...(selected ? ['days'] : [])].includes(key)) ||
      (selected && (!Array.isArray(value.days) || !value.days.length ||
        value.days.some(day => !Number.isInteger(day) || day < (value.kind === 'weekly' ? 0 : 1) || day > (value.kind === 'weekly' ? 6 : 31)) ||
        new Set(value.days).size !== value.days.length)))
    throw new TaskHubError('INVALID_INPUT', 'recurrence days are invalid');
  return selected ? { kind: value.kind, days: [...value.days].sort((a, b) => a - b) } : { kind: value.kind };
}
function only(value, names) {
  if (!value || typeof value !== 'object' || Object.keys(value).some(key => !names.includes(key)))
    throw new TaskHubError('INVALID_INPUT', 'Unsupported input field');
}
function title(value) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 200)
    throw new TaskHubError('INVALID_INPUT', 'title must be 1 to 200 characters');
  return value.trim();
}
function notes(value) {
  if (typeof value !== 'string' || value.length > 10000)
    throw new TaskHubError('INVALID_INPUT', 'notes must be at most 10000 characters');
  return value;
}
function dueDate(value) {
  return calendarDate(value, 'dueDate');
}
function calendarDate(value, name) {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      Number.isNaN(Date.parse(value + 'T00:00:00Z')) ||
      new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) !== value)
    throw new TaskHubError('INVALID_INPUT', `${name} must be a real YYYY-MM-DD date or null`);
  return value;
}
function dueTime(value) {
  return clockTime(value, 'dueTime');
}
function clockTime(value, name) {
  if (value === null) return null;
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
    throw new TaskHubError('INVALID_INPUT', `${name} must be HH:mm in 24-hour time or null`);
  return value;
}
export function validateDocument(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.tasks))
    throw new TaskHubError('DATA_CORRUPT', 'Task data is invalid');
  if (![1, 2, 3, 4, 5, 6, 7, 8].includes(data.version))
    throw new TaskHubError('UNSUPPORTED_VERSION', 'Unsupported task data version');
  const ids = new Set();
  const lists = data.version >= 5 ? data.lists : [];
  if (!Array.isArray(lists) || lists.some(list => !list || typeof list !== 'object'))
    throw new TaskHubError('DATA_CORRUPT', 'Task lists are invalid');
  const listIds = new Set();
  const listNames = new Set();
  for (const list of lists) {
    try {
      const id = uuid(list.id, 'listId');
      const name = normalizeListName(list.name);
      if (id[14] !== '4' || listIds.has(id) || name !== list.name || listNames.has(name.toLocaleLowerCase())) throw new Error('invalid list');
      listIds.add(id); listNames.add(name.toLocaleLowerCase());
    } catch { throw new TaskHubError('DATA_CORRUPT', 'Task lists are invalid'); }
  }
  const tasks = data.tasks.map(task => {
    try {
      const id = uuid(task.id, 'id');
      if (id[14] !== '4') throw new Error('task ID must be UUID v4');
      if (ids.has(id)) throw new Error('duplicate ID');
      ids.add(id);
      if (data.version >= 3 && !Object.hasOwn(task, 'dueTime')) throw new Error('missing dueTime');
      if (data.version < 3 && Object.hasOwn(task, 'dueTime')) throw new Error('unexpected dueTime');
      if (data.version >= 5 && Object.hasOwn(task, 'listId') &&
          task.listId !== null && !listIds.has(task.listId)) throw new Error('invalid listId');
      if (data.version >= 6 && (!Object.hasOwn(task, 'startDate') || !Object.hasOwn(task, 'startTime'))) throw new Error('missing start fields');
      if (data.version >= 7 && !Object.hasOwn(task, 'completedAt')) throw new Error('missing completion date');
      if (data.version >= 8 && !Object.hasOwn(task, 'recurrence')) throw new Error('missing recurrence');
      const fields = normalizeCreate({ title: task.title, notes: task.notes, dueDate: task.dueDate,
        ...(data.version >= 3 ? { dueTime: task.dueTime } : {}),
        ...(data.version >= 6 ? { startDate: task.startDate, startTime: task.startTime } : {}),
        ...(data.version >= 8 ? { recurrence: task.recurrence } : {}) });
      if (fields.title !== task.title || fields.notes !== task.notes ||
          (task.status !== 'open' && task.status !== 'completed')) throw new Error('invalid task');
      for (const stamp of [task.createdAt, task.updatedAt])
        if (typeof stamp !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(stamp) ||
            Number.isNaN(Date.parse(stamp))) throw new Error('invalid timestamp');
      if (data.version >= 7 && task.completedAt !== null &&
          (task.status !== 'completed' || typeof task.completedAt !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(task.completedAt) ||
            Number.isNaN(Date.parse(task.completedAt)))) throw new Error('invalid completion date');
      if (data.version >= 2) revision(task.revision, 'revision');
      return { ...task, dueTime: data.version >= 3 ? task.dueTime : null,
        startDate: data.version >= 6 ? task.startDate : null, startTime: data.version >= 6 ? task.startTime : null,
        completedAt: data.version >= 7 ? task.completedAt : null,
        recurrence: data.version >= 8 ? fields.recurrence : null,
        listId: data.version >= 5 ? task.listId ?? null : null,
        revision: data.version === 1 ? 1 : task.revision };
    } catch { throw new TaskHubError('DATA_CORRUPT', 'Task data contains an invalid record'); }
  });
  if (data.version >= 2 && (!Number.isSafeInteger(data.storeRevision) || data.storeRevision < 0 ||
      !data.operations || typeof data.operations !== 'object' || Array.isArray(data.operations)))
    throw new TaskHubError('DATA_CORRUPT', 'Task data metadata is invalid');
  if (data.version >= 2) {
    for (const [key, entry] of Object.entries(data.operations)) {
      try {
        uuid(key, 'operationId');
        if (!entry || typeof entry.signature !== 'string' || !entry.result ||
            typeof entry.result !== 'object') throw new Error('operation');
        if (data.version >= 5 && JSON.parse(entry.signature).kind === 'createList') {
          if (!listIds.has(entry.result.id) || normalizeListName(entry.result.name) !== entry.result.name) throw new Error('list operation');
          continue;
        }
        const resultId = uuid(entry.result.id, 'result id');
        if (resultId[14] !== '4') throw new Error('operation');
        if (Object.hasOwn(entry.result, 'listId') && entry.result.listId !== null && !listIds.has(entry.result.listId))
          throw new Error('invalid operation listId');
        normalizeCreate({ title: entry.result.title, notes: entry.result.notes, dueDate: entry.result.dueDate,
          ...(Object.hasOwn(entry.result, 'dueTime') ? { dueTime: entry.result.dueTime } : {}),
          ...(Object.hasOwn(entry.result, 'startDate') ? { startDate: entry.result.startDate } : {}),
          ...(Object.hasOwn(entry.result, 'startTime') ? { startTime: entry.result.startTime } : {}),
          ...(Object.hasOwn(entry.result, 'recurrence') ? { recurrence: entry.result.recurrence } : {}) });
        revision(entry.result.revision, 'result revision');
        if (entry.result.status !== 'open' && entry.result.status !== 'completed') throw new Error('result status');
        if (Object.hasOwn(entry.result, 'completedAt') && entry.result.completedAt !== null &&
            (entry.result.status !== 'completed' || typeof entry.result.completedAt !== 'string' ||
              !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(entry.result.completedAt) ||
              Number.isNaN(Date.parse(entry.result.completedAt)))) throw new Error('result completion date');
      } catch { throw new TaskHubError('DATA_CORRUPT', 'Task data contains an invalid operation record'); }
    }
  }
  if (data.version >= 4 && (!Array.isArray(data.taskOrder) || data.taskOrder.length !== ids.size ||
      new Set(data.taskOrder).size !== ids.size || data.taskOrder.some(id => !ids.has(id))))
    throw new TaskHubError('DATA_CORRUPT', 'Task order is invalid');
  const initialOrder = [...tasks].sort((a, b) =>
    `${a.dueDate ?? '9999-12-31'}T${a.dueTime ?? '23:59'}`.localeCompare(`${b.dueDate ?? '9999-12-31'}T${b.dueTime ?? '23:59'}`) ||
    b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id)).map(task => task.id);
  return { version: 8, storeRevision: data.version === 1 ? 0 : data.storeRevision,
    tasks, lists, taskOrder: data.version >= 4 ? data.taskOrder : initialOrder,
    operations: data.version === 1 ? {} : data.operations };
}

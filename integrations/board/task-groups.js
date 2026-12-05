import { dueDisplay, startsLater } from './due-display.js';

export function taskGroups(tasks, listId, showCompleted, now = new Date()) {
  const inList = task => listId === 'all' || (listId === 'none' ? task.listId === null : task.listId === listId);
  const open = tasks.filter(task => task.status === 'open' && inList(task));
  const active = open.filter(task => !startsLater(task, now));
  return [
    ['Overdue', active.filter(task => dueDisplay(task, now)?.overdue), 'overdue'],
    ['Current Tasks', active.filter(task => !dueDisplay(task, now)?.overdue), ''],
    ['Upcoming', open.filter(task => startsLater(task, now)), 'upcoming'],
    ['Completed', showCompleted ? tasks.filter(task => task.status === 'completed' && inList(task)) : [], 'completed']
  ];
}

// Calendar arithmetic uses UTC date components so daylight saving changes do not alter dates.
const dayMs = 86400000;
const value = date => Date.parse(`${date}T00:00:00Z`);
const dateString = stamp => new Date(stamp).toISOString().slice(0, 10);

export function nextOccurrence(rule, scheduledDate, completedAt) {
  const after = Math.max(value(scheduledDate), value(completedAt.slice(0, 10)));
  for (let stamp = after + dayMs; stamp <= Date.UTC(9999, 11, 31); stamp += dayMs) {
    const date = new Date(stamp);
    if (rule.kind === 'daily' ||
        (rule.kind === 'weekdays' && date.getUTCDay() > 0 && date.getUTCDay() < 6) ||
        (rule.kind === 'weekly' && rule.days.includes(date.getUTCDay())) ||
        (rule.kind === 'monthly' && rule.days.includes(date.getUTCDate()))) return dateString(stamp);
  }
  throw new RangeError('No later recurrence date is available');
}

export function shiftDate(date, days) {
  return date === null ? null : dateString(value(date) + days * dayMs);
}

export function dayDifference(from, to) {
  return (value(to) - value(from)) / dayMs;
}

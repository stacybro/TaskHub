# Task recurrence

Task data version 8 adds `recurrence` to each task. It is `null` or a rule with `kind` of `daily`, `weekdays`, `weekly`, or `monthly`. Weekly rules have `days` numbered Sunday 0 through Saturday 6. Monthly rules have month days 1 through 31. A recurring task needs a start or due date; the due date is the occurrence anchor when both are present.

Completing an open recurring task completes that occurrence and creates the next open task in one storage transaction. The completed task retains its timestamp and rule, so it remains available through Show completed. The next task copies the title, notes, list, rule, and times and shifts both dates by the same number of calendar days. It has a new ID and revision 1. The operation ledger makes retries return the original completion without creating another occurrence.

The next date is the first matching calendar date after both the scheduled anchor and the UTC date of completion. Missed dates are skipped. A selected month day absent from a month is skipped. Calendar arithmetic uses UTC date components to avoid daylight saving shifts; times remain local wall clock values. Editing an open occurrence changes its rule or dates for future completions. Reopening a completed occurrence clears its recurrence rule, so it is an independent task and cannot create a second branch of the series. Existing tasks migrate with `recurrence: null` on read and are written as version 8 on the next successful write. Historical operation results remain unchanged for retry compatibility.

Recurrence only creates TaskHub tasks. It does not schedule notifications or calendar events; those require separate explicit integration decisions.

# ADR 0011: Task start date and time

**Status:** Implemented and verified locally.

## Decision

Version 6 stores nullable `startDate` and `startTime` on each task. A date uses `YYYY-MM-DD`; a time uses local 24-hour `HH:mm` and requires a date. A date without a time begins at local midnight. Clearing the date clears its time. Start fields do not create a calendar event or alter task status.

Version 5 and older documents load with null start fields. Reading leaves the source file untouched; the next successful write saves version 6. Existing operation signatures and results remain intact so retries of older operations retain their original meaning.

The Board displays tasks whose start is later than the viewer's local clock in an Upcoming group, separate from Overdue and Current Tasks. The task detail and create/edit form show start date and time. The group changes as the clock advances while the Board is visible. The core stores tasks without depending on that Board grouping.

## Verification and limits

Local tests cover creation, editing, clearing, persistence, migration, invalid fields, MCP inputs, and the start boundary. Interactive rendering in Codex and cross-device behavior remain unverified.

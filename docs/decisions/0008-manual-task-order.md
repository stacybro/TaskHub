# ADR 0008: Manual task order

**Status:** Implemented and verified locally.

## Decision

Version 4 stores `taskOrder`, a permutation of all task IDs, beside the tasks and operation ledger. The core returns tasks in this order. New tasks append. Completing a task leaves its position intact, so reopening restores it. Edits and status changes do not reorder tasks.

The Board separates open tasks into Overdue and Current Tasks based on the local clock, then preserves the stored order inside each group. Dragging reorders only inside the visible group. Completed history retains its last-changed sort. The Board submits a moved task ID, an optional task ID to insert before, the displayed `storeRevision`, and a stable operation ID. The core rejects stale store revisions, missing or completed tasks, and operation ID reuse with different arguments. Reordering does not change a task's revision or timestamps.

Older documents derive their initial order from the Board's previous due-date, due-time, then last-changed sort. A read does not rewrite the source; the next successful write persists version 4. Version 4 rejects a missing, duplicate, or incomplete order.

## Tradeoffs and limits

- A store revision detects any intervening write, even an unrelated edit. The Board refreshes and requires review instead of guessing the intended new position.
- The Board prevents cross-group moves. The core stores one order independent of the Board's time-dependent groups; tasks that change groups retain their stored relative position.
- The Drive adapter's best-effort version check still permits a simultaneous-write race across devices.

## Verification

Local tests cover migration, order persistence across restart, completion and reopening, stale revisions, retries, invalid stored order, and the Board MCP reorder tool. Interactive dragging in Codex and a production Drive write remain unverified.

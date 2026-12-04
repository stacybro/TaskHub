# ADR 0009: Named task lists

**Status:** Implemented and verified locally.

## Decision

Version 5 stores a `lists` array of ID and name records beside tasks. Each task has a nullable `listId` field. `null` means No list. Version 4 and older documents read with an empty list array and `listId: null` on every task in memory; the next successful write saves version 5. Task order remains a single global order.

An intermediate version 5 writer saved lists before task assignment existed. Its tasks may lack `listId`. The reader treats that missing field as `null` and persists it on the next successful write. A non-null reference to a nonexistent list remains corrupt data.

The core validates trimmed names of 1 to 80 characters and rejects duplicate names without regard to case. It rejects assignments to nonexistent lists. Creating a list uses the same operation ID ledger as task writes, so a retry returns the original list. The Board exposes a form for explicit list creation, a List selector on task forms, and filters for All tasks, No list, and each named list. The filter applies to open tasks and completed history; it does not change stored tasks.

## Verification

Local tests cover migration from version 4 and intermediate version 5, assignment and clearing, persistence across restart, invalid references, duplicate and invalid names, operation ID retries, and the Board MCP tools. A read-only production Drive check loaded 13 tasks and one list with the corrected reader. Interactive Board filtering and cloud or cross-device writes remain unverified.

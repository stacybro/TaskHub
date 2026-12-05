# ADR 0012: Task deletion

**Status:** Implemented and verified locally.

## Context

The chat MCP tools could create, update, and complete tasks, but could not remove one. TaskHub records each write result for retry safety. Older operation results may refer to a task after it has been deleted.

## Decision

Add a core `delete` operation and a chat MCP `delete_task` tool. Deletion requires the task ID, its current revision, and a stable operation ID. It removes the task from the task array and manual order in one storage transaction. A retry with the same operation ID returns the original deleted task result; a new operation for that ID returns `NOT_FOUND`. A stale revision returns `CONFLICT` without deleting anything. The tool description requires an explicit user request.

Keep validated historical operation results even when their task is gone, so previous retries remain safe. The Board edit screen requires a separate confirmation and uses the same core operation; its normal refresh removes deleted tasks from view. No storage schema version change is needed.

## Alternatives and tradeoffs

A soft-delete marker would preserve the task in the main store and require filtering every read. Permanent removal is simpler for the requested chat operation, but recovery depends on storage backups. The operation ledger can still contain older snapshots of the task, so deleting a task is not a privacy erasure of backups or history.

## Verification and limits

Local tests cover revision conflicts, removal from order, restart, idempotent retry, and both MCP tools. Interactive Board confirmation, production Drive deletion, and cross-device refresh are unverified.

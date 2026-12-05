# ADR 0013: Completion timestamp

**Status:** Implemented and verified locally.

## Context

TaskHub stored creation and last update times, but neither reliably identified when a task was completed. The Board now shows completed tasks in its main list.

## Decision

Version 7 adds nullable `completedAt` to every task. Completing an open task sets it to the same UTC timestamp as `updatedAt`. Editing a completed task preserves it. Reopening clears it; completing again records a new timestamp. An open task must have a null completion timestamp.

Versions 1 through 6 load with `completedAt: null`. Existing completed tasks keep an unknown completion date because `updatedAt` might reflect a later edit. Reads do not rewrite the source; the next successful write saves version 7. Historical operation results remain unchanged so old retries return their original result.

The Board renders the completion date in the viewer's local timezone on completed rows and in task details. For older completed tasks with no known date, it says the completion date is unavailable.

## Alternatives and tradeoffs

Using `updatedAt` for old completions would display a plausible but potentially false date. A null value preserves accuracy at the cost of missing dates for older tasks. The timestamp records the latest completion after a reopen; it is not a history of all completion cycles.

## Verification and limits

Local tests cover completion, later edits, reopening, recompletion, version 6 migration, old operation retries, and invalid stored dates. Interactive Board display and production Drive migration remain unverified.

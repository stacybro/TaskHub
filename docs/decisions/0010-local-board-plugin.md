# ADR 0010: Local Board plugin launcher

**Status:** Adopted for local installation (2026-12-03)

## Context

The old UI probe plugin pointed to a deleted marketplace directory. The production Board was available only through a direct MCP registration. A local plugin must use the same Drive configuration without putting file IDs, credentials, tokens, or task data in Git.

## Decision

Package a local `taskhub-board` plugin in `marketplace/`. Its stdio launcher reads the existing `taskhub_board_v12` registration and starts that registered server with its environment. The direct registration remains the source of local configuration. The plugin contains no private values.

## Alternatives

Bundling private Drive settings into the plugin was rejected because the package can be copied into the plugin cache. Bundling another copy of the Board and its dependencies was deferred because it would create a second implementation to keep in sync. A registered MCP mapping in `.app.json` is not applicable to the local stdio server.

## Tradeoffs and verification

The plugin depends on the local TaskHub repository, Node.js, and the direct registration. Moving or removing any of them requires reinstallation. An earlier installed cache copy completed a read-only production MCP call, returned 13 tasks, and served the `board-v11.html` resource. The plugin was reinstalled at version 0.1.1 pointing to the `board-v12.html` resource. Local tests passed. Opening the new plugin's rendered board in Codex remains unverified.

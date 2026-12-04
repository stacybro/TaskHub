# TaskHub

TaskHub is a personal task manager for Codex. Use its four MCP tools through natural language, or open the interactive TaskHub Board. Tasks can be stored locally or in one Google Drive JSON file; local storage is the default.

## Get started

Install Node.js 20+ and run:

```sh
npm ci
npm test
```

For a Google Drive installation, follow the [step-by-step guide](docs/install-taskhub.md). The [Board guide](integrations/board/README.md) explains its separate Codex registration. The [architecture notes](docs/architecture/overview.md) describe the storage and concurrency limits.

TaskHub creates tasks only when explicitly requested. A due date or time does not schedule a calendar event. Keep OAuth credentials, tokens, task data, and backups outside this repository.

This repository contains the TaskHub application extracted from [Extending-Codex](https://github.com/stacybro/Extending-Codex). The tutorial chapters remain there.

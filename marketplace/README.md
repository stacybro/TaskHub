# Local TaskHub Board plugin

This marketplace packages the TaskHub Board for Codex on this computer. It uses the existing `taskhub_board_v12` MCP registration to locate the tracked server and its Drive settings at launch. The plugin package contains no Drive file ID, OAuth credentials, tokens, or task data.

Install or refresh it with:

```powershell
npm ci
.\integrations\board\install.ps1
codex plugin marketplace add .\marketplace
codex plugin add taskhub-board@taskhub-local
```

Open a new Codex chat and invoke the plugin's **Show TaskHub Board** tool. The direct MCP registration remains a local dependency of this plugin. Keep this repository and the local Node.js installation available; moving the repository requires updating the direct registration and reinstalling the plugin.

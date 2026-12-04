# TaskHub project instructions

- Create a task only when the user explicitly requests it. Examples and discussions are not task requests.
- Schedule tasks or create calendar events only after an explicit request. A due date alone is not authorization.
- Keep task behavior independent of storage providers, user interfaces, and Codex integrations.
- Keep credentials, tokens, private task data, and backups out of Git.
- Record significant architecture decisions in `docs/decisions/` and actual results in `docs/development-journal.md` when that journal is added.
- Run appropriate tests after changes. Distinguish local tests from cloud and cross-device verification.
- Ask before pushing, publishing, or destructive changes unless the user has already authorized that action.

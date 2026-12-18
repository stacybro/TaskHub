# TaskHub Board

The board is an MCP App inside Codex. It reads the same TaskHub store as the chat tools. Its split list and detail layout follows TaskUI. You can create and edit task names, descriptions, optional start and due dates and times, and a List assignment in the detail pane. The edit screen also has a Delete task button with a separate confirmation. Use the task count circle in the top bar to choose All tasks, No list, or a named list, or to add a list. The circle shows visible open tasks over total open tasks. The popup filters by list and has a Show completed checkbox. When checked, completed tasks appear in the main task list below the open task groups, show their completion date, and can be reopened there. The compact badge shows days or hours until or since a deadline and updates once a minute while visible; date-only tasks retain calendar-day behavior. Click an empty circle to complete a task or a filled circle to reopen it. Future-start tasks appear in Upcoming until their local start date or time. Drag open tasks within Overdue, Current Tasks, or Upcoming using the drag handle. The board reads task changes every 30 seconds while visible and refreshes when it becomes visible again. Refresh also reads changes on demand. An open task or list form is preserved during these reads; a read failure appears in the header status.

TaskUI's priority remains outside this board pass. Completed rows show their completion date. Tasks completed before that field was added show that the date is unavailable. The task details pane uses compact rows for Start, Due, and Repeat. Edit keeps the title, description, List, paired date and time inputs, and recurrence rule in that pane, with Save beside Cancel at the bottom. Weekly and monthly recurrence days use checkboxes.

Due time uses the computer's local clock. A time requires a due date. Clearing the date also clears the time. Date-only tasks remain due through their calendar date, and the badge refreshes from the clock without a Drive read. A due date or time never schedules a calendar event.

Install dependencies with `npm ci` from the repository root. This builds `widget.bundle.js` locally. Keep the generated bundle out of Git.

After a Board UI change, run `npm run build:board` and change the board resource URI in `server.js`, then open a new Codex chat and invoke **Show TaskHub Board** there. An already open Board panel keeps the UI resource it loaded when it opened; its Refresh button reloads task data, not the UI code.

On Windows, after configuring the production `taskhub` MCP server, run:

```powershell
.\integrations\board\install.ps1
```

The installer copies the existing `taskhub` Drive configuration to `taskhub_board_v12`; it does not print the file ID or OAuth values. Open a new Codex chat, invoke `taskhub_board_v12.show_task_board`, and use the board's Refresh button. The direct MCP registration is the supported entry point for this version. The earlier local UI probe remains an ignored experiment and is not part of this integration.

For disposable local testing, set `TASKHUB_STORAGE=local` and `TASKHUB_DATA_FILE` to an isolated JSON path, then run `npm run start:board`. Never point a test at the production Drive file. `npm test` exercises the board MCP tools with a temporary local store; it does not prove interactive rendering in Codex or a production Drive write.

The board uses the same best-effort Drive version check and backup adapter as the main MCP server. A conflict requires reviewing the refreshed task before another action. Uncertain status retries reuse the same operation ID. An uncertain form save can be retried with unchanged values and the same operation ID; changing the values is blocked until that outcome is resolved. Concurrent Drive writes can still lose an update because Drive does not provide an enforceable content compare-and-swap for this design.

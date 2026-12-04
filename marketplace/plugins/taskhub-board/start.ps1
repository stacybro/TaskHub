$ErrorActionPreference = 'Stop'
$server = codex mcp get taskhub_board_v12 --json | ConvertFrom-Json
if (-not $server) { throw 'TaskHub Board MCP registration is missing. Run integrations/board/install.ps1 first.' }
if ($server.transport.env.TASKHUB_STORAGE -ne 'drive') { throw "TaskHub Board must use the configured Drive store (found: $($server.transport.env.TASKHUB_STORAGE); server: $($server.name))." }
foreach ($setting in $server.transport.env.PSObject.Properties) {
  [Environment]::SetEnvironmentVariable($setting.Name, [string]$setting.Value, 'Process')
}
& $server.transport.command @($server.transport.args)
exit $LASTEXITCODE

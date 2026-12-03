# Starts TREDSTO at boot as SYSTEM and restarts it if it exits.
$ErrorActionPreference = 'Continue'
$root = 'H:\_MyProjects\TREDSTO'
Set-Location $root

$envFile = Join-Path $root '.env.local'
if (Test-Path $envFile) {
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith('#') -and $line -match '^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
            $name = $Matches[1]
            $value = $Matches[2].Trim().Trim('"').Trim("'")
            [Environment]::SetEnvironmentVariable($name, $value, 'Process')
        }
    }
}

$env:PORT = '3100'
$env:NODE_ENV = 'production'

$node = 'C:\Program Files\nodejs\node.exe'
$server = Join-Path $root '.next\standalone\server.js'
$logDir = Join-Path $root 'logs'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $logDir 'tredsto.log'

if ((Test-Path $log) -and ((Get-Item $log).Length -gt 5MB)) {
    Move-Item $log "$log.1" -Force
}

while ($true) {
    "[$(Get-Date -Format o)] starting TREDSTO" | Out-File -FilePath $log -Append -Encoding utf8
    & $node $server *>> $log
    "[$(Get-Date -Format o)] TREDSTO exited (code $LASTEXITCODE); restarting in 5s" | Out-File -FilePath $log -Append -Encoding utf8
    Start-Sleep -Seconds 5
}
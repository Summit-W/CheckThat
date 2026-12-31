# The private memory of the Windows widget with 60 made-up tasks, settled: the same data as desktop/tests/memory.py
# uses for the other widgets. Prints the median of the runs in MB, rounded, as the last line.
#
#   windows/memory.ps1 <server exe> <folder with the unpacked widget> [<runs>]
param([string]$Server, [string]$Widget, [int]$Runs = 5)
$ErrorActionPreference = 'Stop'
$data = Join-Path ([IO.Path]::GetTempPath()) "checkthat-memory-$PID"
New-Item -ItemType Directory -Force $data | Out-Null
$env:CHECKTHAT_DB = "$data\checkthat.db"; $env:CHECKTHAT_ADDR = '127.0.0.1:16386'; $env:CHECKTHAT_MIRRORS_DIR = "$data\mirrors"
$service = Start-Process $Server -ArgumentList serve -PassThru -WindowStyle Hidden
try {
    Start-Sleep 2
    $token = (& $Server token create memory | Select-Object -Last 1).Trim()
    $stamp = '2026-12-01T10:00:00Z'
    $items = 0..59 | ForEach-Object {
        @{ id = "m$_"; title = "Task number $_"; notes = $(if ($_ % 4) { '' } else { 'room B-201' }); all_day = ($_ -lt 45); created_at = $stamp; updated_at = $stamp
           start = $(if ($_ -lt 45) { (Get-Date).Date.AddDays([Math]::Floor($_ / 3) - 2).ToString('yyyy-MM-dd') }) }
    }
    Invoke-RestMethod -Method Post -Uri http://127.0.0.1:16386/api/v1/sync -Headers @{ Authorization = "Bearer $token" } -ContentType 'application/json' `
        -Body (@{ items = $items; countdowns = @() } | ConvertTo-Json -Depth 5) | Out-Null
    $found = foreach ($run in 1..$Runs) {
        $env:CHECKTHAT_HOME = "$data\home-$run"
        New-Item -ItemType Directory -Force $env:CHECKTHAT_HOME | Out-Null
        @{ server = 'http://127.0.0.1:16386'; token = $token; language = 'en' } | ConvertTo-Json | Set-Content -Encoding utf8 "$env:CHECKTHAT_HOME\settings.json"
        $app = Start-Process "$Widget\CheckThat.exe" -PassThru
        try {
            Start-Sleep 20
            $app.Refresh()
            if (-not (Select-String -Quiet -Path "$env:CHECKTHAT_HOME\data.json" -Pattern 'Task number 59')) { throw 'the widget has no tasks' }
            $app.PrivateMemorySize64 / 1MB
        } finally {
            Stop-Process -Id $app.Id -ErrorAction SilentlyContinue
        }
        Start-Sleep 1
    }
    Write-Host "private memory with 60 tasks: $(($found | ForEach-Object { [Math]::Round($_, 1) }) -join ', ') MB"
    [Math]::Round(($found | Sort-Object)[[Math]::Floor($Runs / 2)])
} finally {
    Stop-Process -Id $service.Id -ErrorAction SilentlyContinue
}

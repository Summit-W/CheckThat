# CheckThat · installs the widget for Windows 10 and 11
#
#   irm {{SERVER}}/windows/install | iex
#       asks for the device token (or keeps the one from before)
#   & ([scriptblock]::Create((irm {{SERVER}}/windows/install))) <token>
#       with the token on the command line
#
# Downloads the widget from your CheckThat server into %LOCALAPPDATA%\CheckThat, saves the
# server address and token, starts it after you sign in, adds it to the Start menu and to
# Settings -> Apps (to uninstall), and starts it. It updates itself from the server.
# Running it again reinstalls and keeps the settings. Nothing needs administrator rights.
# The installer speaks English only; the widget itself follows the system language.

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # Invoke-WebRequest is far faster without the progress bar
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$Server = '{{SERVER}}'
$Home_ = Join-Path $env:LOCALAPPDATA 'CheckThat'
$SettingsFile = Join-Path $Home_ 'settings.json'

$Token = ''
foreach ($arg in $args) { if ($arg) { $Token = "$arg".Trim() } }
if (-not $Token -and $env:CHECKTHAT_TOKEN) { $Token = $env:CHECKTHAT_TOKEN.Trim() }

$saved = $null
if (Test-Path $SettingsFile) {
    try { $saved = Get-Content -Raw -Encoding UTF8 $SettingsFile | ConvertFrom-Json } catch { $saved = $null }
}
function Say($text) { Write-Host "  $text" }
function Fail($text) { Write-Host ''; Write-Host "  x $text" -ForegroundColor Red; Write-Host ''; throw $text }

Write-Host ''
Write-Host '  CheckThat · widget for Windows'
Write-Host ''

$build = [Environment]::OSVersion.Version.Build
if ([Environment]::OSVersion.Version.Major -lt 10 -or $build -lt 17763) {
    Fail 'The widget needs Windows 10 (version 1809) or Windows 11.'
}
if (-not [Environment]::Is64BitOperatingSystem) {
    Fail 'The widget needs 64-bit Windows.'
}

# ── who answers for the connection (only before the first install) ──
if (-not (Test-Path $SettingsFile)) {
    Say 'Connection security'
    Say 'The operator of the server is responsible for securing the connection.'
    Say 'It is strongly recommended to use CheckThat only on a local network, through a secure tunnel (VPN) or over HTTPS.'
    Write-Host ''
    # Without a person at the console (a script, CI) the notice is only printed
    if ([Environment]::UserInteractive -and -not [Console]::IsInputRedirected) {
        if ((Read-Host '  Acknowledge and continue? [y/N]').Trim() -notmatch '^(y|yes)$') { Fail 'Installation cancelled. Nothing was changed.' }
    }
}

# ── token ────────────────────────────────────────────────────
if (-not $Token -and $saved -and $saved.token -and $saved.server -eq $Server) { $Token = $saved.token }
if (-not $Token) { $Token = (Read-Host '  Access token').Trim() }
if (-not $Token) { Fail "No token. Create one on the server: checkthat token create <device name>" }

$code = 0
try {
    $answer = Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 -Headers @{ Authorization = "Bearer $Token" } "$Server/api/v1/sync?since=999999999"
    $code = [int]$answer.StatusCode
} catch {
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
}
if ($code -eq 401) { Fail 'Invalid access token. Create a new one on the server: checkthat token create <device name>' }
if ($code -ne 200) { Fail "Server unavailable: $Server (HTTP $code). Check the address and the network connection." }
Say "+ server $Server answers, the token is valid"

# ── the widget ───────────────────────────────────────────────
$versions = Join-Path $Home_ 'versions'
if (-not (Test-Path (Join-Path $versions '*\CheckThat.exe'))) {
    Say 'Installing the widget for the first time - this can take a few minutes, please wait...'
}
New-Item -ItemType Directory -Force $versions | Out-Null
$zip = Join-Path $versions 'download.zip'
$unpacked = Join-Path $versions 'download'
if (Test-Path $unpacked) { Remove-Item -Recurse -Force $unpacked }
try {
    Invoke-WebRequest -UseBasicParsing -TimeoutSec 600 -OutFile $zip "$Server/windows/checkthat-windows.zip"
} catch {
    Fail 'Downloading the widget failed. Is the server up to date?'
}
Expand-Archive -Force $zip $unpacked
Remove-Item -Force $zip
$version = (Get-Content -Raw (Join-Path $unpacked 'VERSION')).Trim()
if ($version -notmatch '^[A-Za-z0-9._-]+$' -or -not (Test-Path (Join-Path $unpacked 'CheckThat.exe'))) {
    Fail 'The downloaded widget is incomplete.'
}

# A widget already running (this or an older version) stops first
Get-Process CheckThat -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($Home_, [StringComparison]::OrdinalIgnoreCase) } |
    ForEach-Object { $_.Kill(); $_.WaitForExit(5000) | Out-Null }

$target = Join-Path $versions $version
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
Move-Item $unpacked $target
Get-ChildItem -Directory $versions | Where-Object { $_.Name -ne $version } | ForEach-Object { Remove-Item -Recurse -Force $_.FullName -ErrorAction SilentlyContinue }
$exe = Join-Path $target 'CheckThat.exe'
Say "+ widget $version"

# ── settings (the language, visibility, view and shortcut as they were) ───
$settings = [ordered]@{ server = $Server; token = $Token; language = ''; view = 'tasks' }
if ($saved) {
    if ($saved.language) { $settings.language = $saved.language }
    # (show_background: up to 0.18, the widget reads it as the ranges)
    foreach ($key in 'task_range', 'background_range', 'calendar_range', 'show_background') {
        if ($null -ne $saved.$key) { $settings[$key] = $saved.$key }
    }
    if ($saved.view) { $settings.view = $saved.view }
    if ($null -ne $saved.shortcut) { $settings['shortcut'] = $saved.shortcut }  # '' is none
}
[IO.File]::WriteAllText($SettingsFile, (New-Object PSObject -Property $settings | ConvertTo-Json), (New-Object Text.UTF8Encoding $false))

# ── into Windows: start after sign-in, Start menu, Settings -> Apps ──
Set-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'CheckThat' -Value "`"$exe`""
$shell = New-Object -ComObject WScript.Shell
$link = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Programs')) 'CheckThat.lnk'))
$link.TargetPath = $exe
$link.WorkingDirectory = $target
$link.IconLocation = "$exe,0"
$link.Save()
$uninstall = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\CheckThat'
New-Item -Force $uninstall | Out-Null
Set-ItemProperty $uninstall -Name 'DisplayName' -Value 'CheckThat'
Set-ItemProperty $uninstall -Name 'DisplayVersion' -Value $version
Set-ItemProperty $uninstall -Name 'Publisher' -Value 'CheckThat'
Set-ItemProperty $uninstall -Name 'DisplayIcon' -Value $exe
Set-ItemProperty $uninstall -Name 'InstallLocation' -Value $Home_
Set-ItemProperty $uninstall -Name 'UninstallString' -Value "`"$exe`" --uninstall"
Set-ItemProperty $uninstall -Name 'NoModify' -Value 1 -Type DWord
Set-ItemProperty $uninstall -Name 'NoRepair' -Value 1 -Type DWord
Say '+ starts after you sign in, updates itself'

Start-Process $exe -WorkingDirectory $target
Say '+ the widget is in the top-right corner of the screen'
Write-Host ''
Write-Host '  Done. To uninstall: Settings -> Apps -> CheckThat.'
Write-Host ''

# CheckThat · installs the widget for Windows 10 and 11
#
#   irm {{SERVER}}/windows/install | iex
#       asks for the device token (or keeps the one from before)
#   & ([scriptblock]::Create((irm {{SERVER}}/windows/install))) <token> [cs|en]
#       with the token (and the language) on the command line
#
# Downloads the widget from your CheckThat server into %LOCALAPPDATA%\CheckThat, saves the
# server address and token, starts it after you sign in, adds it to the Start menu and to
# Settings -> Apps (to uninstall), and starts it. It updates itself from the server.
# Running it again reinstalls and keeps the settings. Nothing needs administrator rights.

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # Invoke-WebRequest is far faster without the progress bar
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$Server = '{{SERVER}}'
$Home_ = Join-Path $env:LOCALAPPDATA 'CheckThat'
$SettingsFile = Join-Path $Home_ 'settings.json'

$Token = ''
$Language = ''
foreach ($arg in $args) {
    if ($arg -eq 'cs' -or $arg -eq 'en') { $Language = $arg } elseif ($arg) { $Token = "$arg".Trim() }
}
if (-not $Token -and $env:CHECKTHAT_TOKEN) { $Token = $env:CHECKTHAT_TOKEN.Trim() }

$saved = $null
if (Test-Path $SettingsFile) {
    try { $saved = Get-Content -Raw -Encoding UTF8 $SettingsFile | ConvertFrom-Json } catch { $saved = $null }
}
if (-not $Language -and $saved -and $saved.language) { $Language = $saved.language }
$say = $Language
if (-not $say) { if ((Get-UICulture).Name -like 'cs*') { $say = 'cs' } else { $say = 'en' } }

# M 'English' 'Česky': the message in the widget's language
function M($en, $cs) { if ($say -eq 'cs') { $cs } else { $en } }
function Say($text) { Write-Host "  $text" }
function Fail($text) { Write-Host ''; Write-Host "  x $text" -ForegroundColor Red; Write-Host ''; throw $text }

Write-Host ''
Write-Host ('  CheckThat · ' + (M 'widget for Windows' 'widget pro Windows'))
Write-Host ''

$build = [Environment]::OSVersion.Version.Build
if ([Environment]::OSVersion.Version.Major -lt 10 -or $build -lt 17763) {
    Fail (M 'The widget needs Windows 10 (version 1809) or Windows 11.' 'Widget potřebuje Windows 10 (verze 1809) nebo Windows 11.')
}
if (-not [Environment]::Is64BitOperatingSystem) {
    Fail (M 'The widget needs 64-bit Windows.' 'Widget potřebuje 64bitové Windows.')
}

# ── token ────────────────────────────────────────────────────
if (-not $Token -and $saved -and $saved.token -and $saved.server -eq $Server) { $Token = $saved.token }
if (-not $Token) { $Token = (Read-Host ('  ' + (M 'Device token' 'Token zařízení'))).Trim() }
if (-not $Token) { Fail (M "No token. Create one on the server: checkthat token create <device name>" "Chybí token. Na serveru ho vytvoříš: checkthat token create <název zařízení>") }

$code = 0
try {
    $answer = Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 -Headers @{ Authorization = "Bearer $Token" } "$Server/api/v1/sync?since=999999999"
    $code = [int]$answer.StatusCode
} catch {
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
}
if ($code -eq 401) { Fail (M 'The server did not accept the token. Create a new one on the server: checkthat token create <device name>' 'Server token nepřijal. Nový vytvoříš na serveru: checkthat token create <název zařízení>') }
if ($code -ne 200) { Fail ((M "Cannot reach the server at $Server" "Server $Server nejde zastihnout") + " (HTTP $code).") }
Say ('+ ' + (M "server $Server answers, the token is valid" "server $Server odpovídá, token platí"))

# ── the widget ───────────────────────────────────────────────
$versions = Join-Path $Home_ 'versions'
New-Item -ItemType Directory -Force $versions | Out-Null
$zip = Join-Path $versions 'download.zip'
$unpacked = Join-Path $versions 'download'
if (Test-Path $unpacked) { Remove-Item -Recurse -Force $unpacked }
try {
    Invoke-WebRequest -UseBasicParsing -TimeoutSec 600 -OutFile $zip "$Server/windows/checkthat-windows.zip"
} catch {
    Fail (M 'Downloading the widget failed. Is the server up to date?' 'Stažení widgetu se nepovedlo. Je server aktuální?')
}
Expand-Archive -Force $zip $unpacked
Remove-Item -Force $zip
$version = (Get-Content -Raw (Join-Path $unpacked 'VERSION')).Trim()
if ($version -notmatch '^[A-Za-z0-9._-]+$' -or -not (Test-Path (Join-Path $unpacked 'CheckThat.exe'))) {
    Fail (M 'The downloaded widget is incomplete.' 'Stažený widget není celý.')
}

# A widget already running (this or an older version) stops first
Get-Process CheckThat -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($Home_, [StringComparison]::OrdinalIgnoreCase) } |
    ForEach-Object { $_.Kill(); $_.WaitForExit(5000) | Out-Null }

$target = Join-Path $versions $version
if (Test-Path $target) { Remove-Item -Recurse -Force $target }
Move-Item $unpacked $target
Get-ChildItem -Directory $versions | Where-Object { $_.Name -ne $version } | ForEach-Object { Remove-Item -Recurse -Force $_.FullName -ErrorAction SilentlyContinue }
$exe = Join-Path $target 'CheckThat.exe'
Say ('+ ' + (M "widget $version" "widget $version"))

# ── settings (the language, calendars and view as they were) ───
$settings = [ordered]@{ server = $Server; token = $Token; language = ''; show_background = $true; view = 'tasks' }
if ($saved) {
    if ($saved.language) { $settings.language = $saved.language }
    if ($null -ne $saved.show_background) { $settings.show_background = [bool]$saved.show_background }
    if ($saved.view) { $settings.view = $saved.view }
}
if ($Language) { $settings.language = $Language }
[IO.File]::WriteAllText($SettingsFile, (New-Object PSObject -Property $settings | ConvertTo-Json), (New-Object Text.UTF8Encoding $false))
if ($settings.language -eq 'cs') { Say '+ jazyk: čeština' } elseif ($settings.language -eq 'en') { Say '+ language: English' }
else { Say ('+ ' + (M 'language: as the system' 'jazyk: podle systému')) }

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
Say ('+ ' + (M 'starts after you sign in, updates itself' 'spouští se po přihlášení, aktualizuje se samo'))

Start-Process $exe -WorkingDirectory $target
Say ('+ ' + (M 'the widget is in the top-right corner of the screen' 'widget je v pravém horním rohu obrazovky'))
Write-Host ''
Write-Host ('  ' + (M 'Done. To uninstall: Settings -> Apps -> CheckThat.' 'Hotovo. Odinstalace: Nastavení -> Aplikace -> CheckThat.'))
Write-Host ''

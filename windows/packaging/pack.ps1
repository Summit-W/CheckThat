# Builds what the server hands out to Windows computers: checkthat-windows.zip with the
# self-contained widget (no .NET or Windows App SDK to install) and a VERSION file.
#
#   pwsh windows/packaging/pack.ps1 <version> <output folder>
#
# Runs on Windows (CI and the release workflow).
param([Parameter(Mandatory)][string]$Version, [Parameter(Mandatory)][string]$Out)
$ErrorActionPreference = 'Stop'

$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$publish = Join-Path ([IO.Path]::GetTempPath()) "checkthat-windows-$([Guid]::NewGuid())"
dotnet publish (Join-Path $root 'windows\CheckThat\CheckThat.csproj') -c Release -r win-x64 --self-contained `
    "-p:InformationalVersion=$Version" -p:DebugType=none -o $publish
if ($LASTEXITCODE -ne 0) { throw "dotnet publish failed" }

# The Windows App SDK brings its messages in ~90 languages; only English and Czech are kept (the widget's own texts are inside it)
Get-ChildItem -Directory $publish | Where-Object { $_.Name -match '^[a-z]{2,3}(-[A-Za-z]+)+$' -and $_.Name -notin 'en-us', 'en-GB', 'cs-CZ' } |
    Remove-Item -Recurse -Force

Set-Content -NoNewline -Encoding ascii (Join-Path $publish 'VERSION') $Version
Copy-Item (Join-Path $root 'LICENSE') $publish
Copy-Item (Join-Path $root 'windows\README.md') $publish
if (-not (Test-Path (Join-Path $publish 'CheckThat.exe'))) { throw "CheckThat.exe is missing" }

New-Item -ItemType Directory -Force $Out | Out-Null
$zip = Join-Path $Out 'checkthat-windows.zip'
if (Test-Path $zip) { Remove-Item $zip }
Compress-Archive -Path (Join-Path $publish '*') -DestinationPath $zip -CompressionLevel Optimal
Copy-Item (Join-Path $root 'windows\packaging\install.ps1') (Join-Path $Out 'install.ps1')
Remove-Item -Recurse -Force $publish
$size = [Math]::Round((Get-Item $zip).Length / 1MB, 1)
Write-Host "checkthat-windows.zip ${Version}: $size MB"

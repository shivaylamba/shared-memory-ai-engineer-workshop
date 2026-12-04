# Downloads the pinned OpenLore server for Windows (x64), verifies its SHA-256 against
# openlore/openlore.lock.json, and installs openlore.exe and lore.exe into .workshop\bin.
# Same result as `npm run lore:install`. Usage (PowerShell):
#   powershell -ExecutionPolicy Bypass -File scripts\install-openlore.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\install-openlore.ps1 -Archive C:\path\openlore_windows_amd64.zip
param([string]$Archive = "")
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Lock = Get-Content (Join-Path $Root "openlore\openlore.lock.json") -Raw | ConvertFrom-Json
$Asset = $Lock.assets."win32-x64"
$Bin = Join-Path $Root ".workshop\bin"
New-Item -ItemType Directory -Force -Path $Bin | Out-Null
$Zip = Join-Path $Bin $Asset.file
if ($Archive) { Copy-Item $Archive $Zip -Force }
else {
  $Url = "$($Lock.downloadBase)/$($Asset.file)"
  Write-Host "Downloading $Url"
  Invoke-WebRequest -Uri $Url -OutFile $Zip -UseBasicParsing
}
$Actual = (Get-FileHash -Algorithm SHA256 $Zip).Hash.ToLower()
if ($Actual -ne $Asset.sha256) {
  Remove-Item $Zip -Force
  throw "Checksum mismatch for $($Asset.file): expected $($Asset.sha256), got $Actual"
}
Write-Host "SHA-256 verified ($Actual)"
Expand-Archive -Path $Zip -DestinationPath $Bin -Force
Remove-Item $Zip -Force
& (Join-Path $Bin "openlore.exe") version
Write-Host "Installed OpenLore $($Lock.version) to $Bin. Next: npm run lore:start"

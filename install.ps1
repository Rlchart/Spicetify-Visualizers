param(
  [switch]$NoRestart
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$DistFile = Join-Path $Root "dist\ma-animated-lyrics.js"

if (Get-Command node -ErrorAction SilentlyContinue) {
  Write-Host "Baue dist\ma-animated-lyrics.js ..."
  & node (Join-Path $Root "build.mjs")
  if ($LASTEXITCODE -ne 0) { throw "Build fehlgeschlagen." }
} elseif (-not (Test-Path $DistFile)) {
  throw "dist\ma-animated-lyrics.js fehlt und Node.js wurde nicht gefunden."
}

$UserData = (spicetify path userdata).Trim()
$ExtDir = Join-Path $UserData "Extensions"
New-Item -ItemType Directory -Force -Path $ExtDir | Out-Null
$Target = Join-Path $ExtDir "ma-animated-lyrics.js"

Copy-Item -Path $DistFile -Destination $Target -Force
Write-Host "Kopiert nach: $Target"

$CurrentExts = (spicetify config extensions) -split "\|" | ForEach-Object { $_.Trim() }
if ($CurrentExts -notcontains "ma-animated-lyrics.js") {
  spicetify config extensions ma-animated-lyrics.js
}
if ($NoRestart) {
  spicetify -n apply
} else {
  spicetify apply
}

Write-Host "Fertig! MA Animated Lyrics ist in Spicetify aktiviert."

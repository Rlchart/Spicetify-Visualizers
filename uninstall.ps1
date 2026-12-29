param(
  [switch]$NoRestart
)

$ErrorActionPreference = "Stop"
$UserData = (spicetify path userdata).Trim()
$Target = Join-Path $UserData "Extensions\ma-animated-lyrics.js"

spicetify config extensions ma-animated-lyrics.js-
if (Test-Path $Target) {
  Remove-Item -Path $Target -Force
  Write-Host "Entfernt: $Target"
}

if ($NoRestart) {
  spicetify -n apply
} else {
  spicetify apply
}

Write-Host "Fertig! MA Animated Lyrics wurde aus Spicetify entfernt."

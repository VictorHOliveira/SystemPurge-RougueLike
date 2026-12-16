# Envia o build para a Steam com o steamcmd (Windows / PowerShell).
# Pré-requisitos: steamcmd instalado (https://developer.valvesoftware.com/wiki/SteamCMD),
# IDs preenchidos em steam\steampipe\steampipe.json e os builds gerados (npm run dist:win / dist:linux).
# Uso (dentro de SystemPurge-Desktop):  .\steam\scripts\upload.ps1 -User seu_login [-Edition demo] [-SteamCmd C:\steamcmd\steamcmd.exe]
param(
  [Parameter(Mandatory = $true)][string]$User,
  [ValidateSet('full', 'demo')][string]$Edition = 'full',
  [string]$SteamCmd = 'steamcmd'
)
$ErrorActionPreference = 'Stop'
node steam/scripts/make-vdf.mjs $Edition
$cfg = Get-Content steam/steampipe/steampipe.json | ConvertFrom-Json
$appId = $cfg.$Edition.appId
$vdf = Resolve-Path "steam/steampipe/out/$Edition/app_build_$appId.vdf"
& $SteamCmd +login $User +run_app_build $vdf +quit

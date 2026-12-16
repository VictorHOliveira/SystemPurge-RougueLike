#!/usr/bin/env bash
# Envia o build para a Steam com o steamcmd (Linux/macOS). Uso: ./steam/scripts/upload.sh <login> [full|demo]
set -euo pipefail
cd "$(dirname "$0")/../.."
USER_NAME="${1:?informe o login da Steam}"; EDITION="${2:-full}"
node steam/scripts/make-vdf.mjs "$EDITION"
APP_ID=$(node -e "console.log(require('./steam/steampipe/steampipe.json')['$EDITION'].appId)")
steamcmd +login "$USER_NAME" +run_app_build "$PWD/steam/steampipe/out/$EDITION/app_build_$APP_ID.vdf" +quit

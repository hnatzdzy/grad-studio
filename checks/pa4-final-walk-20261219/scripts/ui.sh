#!/usr/bin/env bash
# Final walk, step 2: a new database fw_ui seeded once, the bridge (3001, Mailpit on 64582, the
# ZaloPay host only) and the API with the rubric's limits.
# Usage: ui.sh <scratch dir, POSIX path>
set -euo pipefail
export MSYS_NO_PATHCONV=1
S=$1
LIM="--network gs-fw --cpus=1 --memory=1g --memory-swap=1g --pids-limit=256 -v gs-fw-src:/app"
bash "$S/env.sh" fw_ui
docker rm -f gs-fw-api gs-fw-gw >/dev/null 2>&1 || true
docker run --rm $LIM -w /app/server node:22-slim npm run --silent seed
echo "seeded fw_ui at $(date '+%Y-%m-%d %H:%M:%S')"
docker run -d --name gs-fw-gw -p 127.0.0.1:3001:3001 -p 127.0.0.1:64582:8025 -v "$(cygpath -w "$S"):/s:ro" node:22-slim node /s/gw.mjs >/dev/null
docker network connect gs-fw gs-fw-gw
GW=$(docker inspect -f '{{(index .NetworkSettings.Networks "gs-fw").IPAddress}}' gs-fw-gw)
docker run -d --name gs-fw-api $LIM --add-host "sb-openapi.zalopay.vn:$GW" -w /app/server node:22-slim npm start >/dev/null
echo "bridge $GW; api started"

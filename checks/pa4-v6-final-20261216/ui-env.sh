#!/usr/bin/env bash
# V6 step 2: a new database v6f_ui seeded once, the bridge (3001, Mailpit, ZaloPay host only) and the API.
set -euo pipefail
export MSYS_NO_PATHCONV=1
S=$1
LIM="--network gs-v6f --cpus=1 --memory=1g --memory-swap=1g --pids-limit=256 -v gs-v6f-src:/app"
bash "$S/env.sh" v6f_ui
docker rm -f gs-v6f-api gs-v6f-gw >/dev/null 2>&1 || true
docker run --rm $LIM -w /app/server node:22-slim npm run --silent seed
echo "seeded v6f_ui at $(date '+%Y-%m-%d %H:%M:%S')"
docker run -d --name gs-v6f-gw -p 127.0.0.1:3001:3001 -p 127.0.0.1:64582:8025 -v "$(cygpath -w "$S"):/s:ro" node:22-slim node /s/gw.mjs >/dev/null
docker network connect gs-v6f gs-v6f-gw
GW=$(docker inspect -f '{{(index .NetworkSettings.Networks "gs-v6f").IPAddress}}' gs-v6f-gw)
docker run -d --name gs-v6f-api $LIM --add-host "sb-openapi.zalopay.vn:$GW" -w /app/server node:22-slim npm start >/dev/null
echo "bridge $GW; api started"

#!/usr/bin/env bash
# Final walk, step 1: the repository at one commit in the volume gs-fw-src, the server installed
# as the rubric does (npm ci --ignore-scripts), and client/dist built and copied to <scratch>/dist.
# Usage: setup.sh <commit> <scratch dir, POSIX path>
set -euo pipefail
export MSYS_NO_PATHCONV=1
C=$1
S=$2
REPO=/d/Nam4/Web/Project/grad-studio/vy-pre-v7
docker network inspect gs-fw >/dev/null 2>&1 || docker network create --internal gs-fw >/dev/null
docker volume create gs-fw-src >/dev/null
(cd "$REPO" && git archive "$C" server mock docs client checks BACKEND.md FRONTEND.md package.json package-lock.json) |
  docker run --rm -i -v gs-fw-src:/app node:22-slim sh -c 'cd /app && tar x && cd server && npm ci --ignore-scripts --no-audit --no-fund >/dev/null 2>&1; echo "server npm ci exit $?"'
docker run --rm -v gs-fw-src:/app -w /app node:22-slim sh -c 'npm ci --ignore-scripts --no-audit --no-fund --prefix client >/dev/null 2>&1; echo "client npm ci exit $?"; npm run build --prefix client > /tmp/b.log 2>&1; echo "client build exit $?"; tail -4 /tmp/b.log'
mkdir -p "$S/dist"
docker run --rm -v gs-fw-src:/app -v "$(cygpath -w "$S"):/s" node:22-slim sh -c 'rm -rf /s/dist && cp -r /app/client/dist /s/dist && ls /s/dist | head'
echo "commit $C ready in gs-fw-src"

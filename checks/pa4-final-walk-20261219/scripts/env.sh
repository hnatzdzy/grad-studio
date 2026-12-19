#!/usr/bin/env bash
# Final walk: Postgres 17 and Mailpit on the internal network gs-fw, a new empty database, and
# server/.env as the rubric writes it (example values, PORT 3001, a random JWT_SECRET, SMTP to
# Mailpit, the gateway lines of marking.env). No value is printed.
# Usage: env.sh <database name>
set -euo pipefail
export MSYS_NO_PATHCONV=1
DB=$1
docker network inspect gs-fw >/dev/null 2>&1 || docker network create --internal gs-fw >/dev/null
docker inspect gs-fw-pg >/dev/null 2>&1 || docker run -d --name gs-fw-pg --network gs-fw -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17 >/dev/null
docker inspect gs-fw-mail >/dev/null 2>&1 || docker run -d --name gs-fw-mail --network gs-fw axllent/mailpit:latest >/dev/null
docker exec gs-fw-pg sh -c 'until pg_isready -h 127.0.0.1 -U postgres -q; do sleep 1; done'
docker exec gs-fw-pg dropdb -U postgres --if-exists "$DB"
docker exec gs-fw-pg createdb -U postgres "$DB"
docker run --rm --network none -v gs-fw-src:/app -v 'D:\Nam4\Web\Project\grad-studio\marking.env:/marking.env:ro' \
  -e DB="$DB" -w /app/server node:22-slim sh -c '
  secret=$(node -e "console.log(require(\"node:crypto\").randomBytes(32).toString(\"hex\"))")
  keys=$(grep -oE "^[A-Z_]+=" /marking.env | tr -d = | paste -sd"|")
  grep -vE "^(PORT|DATABASE_URL|JWT_SECRET|SMTP_HOST|SMTP_PORT|SMTP_USER|SMTP_PASS|$keys)=" .env.example > .env
  { echo "PORT=3001"; echo "DATABASE_URL=postgres://postgres@gs-fw-pg:5432/$DB"; echo "JWT_SECRET=$secret";
    echo "SMTP_HOST=gs-fw-mail"; echo "SMTP_PORT=1025"; echo "SMTP_USER="; echo "SMTP_PASS=";
    grep -E "^[A-Z_]+=" /marking.env; } >> .env
  chmod 600 .env
  echo "server/.env: $(grep -cE "^[A-Z_]+=" .env) variables; DATABASE_URL -> $DB"'

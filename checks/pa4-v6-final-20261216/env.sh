#!/usr/bin/env bash
# V6: the marking network and server/.env as the rubric describes (step 2 and 3).
# Usage: env.sh <database name>   (writes /app/server/.env in the volume gs-v6f-src)
set -euo pipefail
export MSYS_NO_PATHCONV=1
DB=$1
docker network inspect gs-v6f >/dev/null 2>&1 || docker network create --internal gs-v6f >/dev/null
docker inspect gs-v6f-pg >/dev/null 2>&1 || docker run -d --name gs-v6f-pg --network gs-v6f -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17 >/dev/null
docker inspect gs-v6f-mail >/dev/null 2>&1 || docker run -d --name gs-v6f-mail --network gs-v6f axllent/mailpit:latest >/dev/null
docker exec gs-v6f-pg sh -c 'until pg_isready -h 127.0.0.1 -U postgres -q; do sleep 1; done'
docker exec gs-v6f-pg dropdb -U postgres --if-exists "$DB"
docker exec gs-v6f-pg createdb -U postgres "$DB"
docker run --rm --network none -v gs-v6f-src:/app -v 'D:\Nam4\Web\Project\grad-studio\marking.env:/marking.env:ro' \
  -e DB="$DB" -w /app/server node:22-slim sh -c '
  secret=$(node -e "console.log(require(\"node:crypto\").randomBytes(32).toString(\"hex\"))")
  keys=$(grep -oE "^[A-Z_]+=" /marking.env | tr -d = | paste -sd"|")
  grep -vE "^(PORT|DATABASE_URL|JWT_SECRET|SMTP_HOST|SMTP_PORT|SMTP_USER|SMTP_PASS|$keys)=" .env.example > .env
  { echo "PORT=3001"; echo "DATABASE_URL=postgres://postgres@gs-v6f-pg:5432/$DB"; echo "JWT_SECRET=$secret";
    echo "SMTP_HOST=gs-v6f-mail"; echo "SMTP_PORT=1025"; echo "SMTP_USER="; echo "SMTP_PASS=";
    grep -E "^[A-Z_]+=" /marking.env; } >> .env
  chmod 600 .env
  echo "server/.env: $(grep -cE "^[A-Z_]+=" .env) variables; DATABASE_URL -> $DB"'

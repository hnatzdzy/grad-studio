#!/bin/sh
# Each test file alone, as `npm test` runs them (one node process per file), timed.
cd /app/server
node -e 'import("/c1/lib.mjs").then(m=>m.freshDb("c1_perfile"))' || exit 1
export DATABASE_URL=postgres://postgres@gs-c1-pg:5432/c1_perfile
for f in test/*.test.js; do
  s=$(date +%s%N)
  node --env-file-if-exists=.env --test --test-concurrency=1 "$f" > /tmp/o.txt 2>&1; rc=$?
  e=$(( ($(date +%s%N)-s)/1000000 ))
  echo "$e $rc $(grep -E '^# tests' /tmp/o.txt | tr -d '#') $f"
done > /c1/perfile.txt

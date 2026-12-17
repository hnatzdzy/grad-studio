#!/usr/bin/env bash
# V6 step 5: every file of docs/api/ with the original checker, the server stopped, seeded again and
# started before each file (rubric, marking step 5). Usage: contract.sh <label> [--strict-values]
set -uo pipefail
export MSYS_NO_PATHCONV=1
S=/c/Users/NGUYNN~1/AppData/Local/Temp/claude/d--Nam4-Web-Project-grad-studio-grad-studio/545d9e39-b3d3-4bdc-b3ec-be42a702ed09/scratchpad/v6f
LABEL=$1; shift; EXTRA="${*:-}"
OUT="$S/contract-$LABEL"; rm -rf "$OUT"; mkdir -p "$OUT"
LIM="--network gs-v6f --cpus=1 --memory=1g --memory-swap=1g --pids-limit=256 -v gs-v6f-src:/app"
files=$(docker run --rm -v gs-v6f-src:/app node:22-slim sh -c 'cd /app/docs/api && ls *.md')
pass=0; fail=0
for f in $files; do
  docker rm -f gs-v6f-api >/dev/null 2>&1
  docker run --rm $LIM -w /app/server node:22-slim npm run --silent seed > "$OUT/$f.seed.log" 2>&1 || echo "SEED FAILED $f"
  t0=$(date +%s.%N)
  docker run -d --name gs-v6f-api $LIM -w /app/server node:22-slim npm start >/dev/null
  # Ready = first HTTP answer on /api/catalogue, polled from the marking network.
  docker run --rm --network gs-v6f node:22-slim node -e '
    const t=Date.now();(async()=>{for(;;){try{await fetch("http://gs-v6f-api:3001/api/catalogue");break}catch{}
    if(Date.now()-t>30000){console.log("NOT READY in 30 s");process.exit(1)}await new Promise(r=>setTimeout(r,200))}})()' \
    || echo "NOT READY $f"
  ready=$(awk "BEGIN{printf \"%.1f\", $(date +%s.%N)-$t0}")
  docker run --rm --network gs-v6f -v gs-v6f-src:/app -w /app node:22-slim \
    node docs/requires/contract-check.mjs --base http://gs-v6f-api:3001 --only "$f" $EXTRA > "$OUT/$f.log" 2>&1
  rc=$?
  summary=$(grep -E "examples? (answered|passed)|[0-9]+/[0-9]+" "$OUT/$f.log" | tail -1)
  printf '%-34s exit=%s ready=%ss  %s\n' "$f" "$rc" "$ready" "$summary" | tee -a "$OUT/summary.txt"
  [ $rc -eq 0 ] && pass=$((pass+1)) || fail=$((fail+1))
done
docker rm -f gs-v6f-api >/dev/null 2>&1
echo "FILES pass=$pass fail=$fail" | tee -a "$OUT/summary.txt"
grep -h "^FAIL" "$OUT"/*.md.log | tee "$OUT/fails.txt"

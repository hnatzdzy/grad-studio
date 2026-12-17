#!/usr/bin/env bash
# V6 step 4 on v6f_api: restart without seed keeps data; a new JWT_SECRET makes an old token 401.
set -uo pipefail
export MSYS_NO_PATHCONV=1
LIM="--network gs-v6f --cpus=1 --memory=1g --memory-swap=1g --pids-limit=256 -v gs-v6f-src:/app"
counts() { docker exec gs-v6f-pg psql -U postgres -d v6f_api -Atc "select 'users='||(select count(*) from users)||' bookings='||(select count(*) from bookings)||' payments='||(select count(*) from payments)"; }
req() { docker run --rm --network gs-v6f node:22-slim node -e "$1"; }
start() { docker rm -f gs-v6f-api >/dev/null 2>&1; t0=$(date +%s.%N); docker run -d --name gs-v6f-api $LIM -w /app/server node:22-slim npm start >/dev/null
  req 'const t=Date.now();(async()=>{for(;;){try{await fetch("http://gs-v6f-api:3001/api/catalogue");break}catch{}if(Date.now()-t>30000){console.log("NOT READY");process.exit(1)}await new Promise(r=>setTimeout(r,200))}})()'
  echo "ready after $(awk "BEGIN{printf \"%.1f\", $(date +%s.%N)-$t0}") s"; }
B='const b="http://gs-v6f-api:3001";const j=(p,o={})=>fetch(b+p,{...o,headers:{"Content-Type":"application/json",...(o.headers||{})}}).then(async r=>[r.status,await r.json().catch(()=>null)]);'
echo "before restart: $(counts)"
req "$B (async()=>{const [s]=await j('/api/auth/register',{method:'POST',body:JSON.stringify({name:'V6 Final',email:'v6final@gradstudio.test',phone:'0901234567',password:'v6final-pass1'})});console.log('register',s)})()"
TOKEN=$(req "$B (async()=>{const [,x]=await j('/api/auth/login',{method:'POST',body:JSON.stringify({email:'linh@gradstudio.test',password:'demo1234'})});console.log(x.token)})()")
req "$B (async()=>{const [s]=await j('/api/auth/me',{headers:{Authorization:'Bearer $TOKEN'}});console.log('old token before restart: /api/auth/me',s)})()"
echo "after register: $(counts)"
start
echo "after restart without seed: $(counts)"
req "$B (async()=>{const [s]=await j('/api/auth/login',{method:'POST',body:JSON.stringify({email:'v6final@gradstudio.test',password:'v6final-pass1'})});console.log('new account signs in after restart',s);const [m]=await j('/api/auth/me',{headers:{Authorization:'Bearer $TOKEN'}});console.log('old token after plain restart: /api/auth/me',m)})()"
docker run --rm --network none -v gs-v6f-src:/app -w /app/server node:22-slim sh -c 'n=$(node -e "console.log(require(\"node:crypto\").randomBytes(32).toString(\"hex\"))"); sed -i "s/^JWT_SECRET=.*/JWT_SECRET=$n/" .env; echo "JWT_SECRET replaced ($(grep -c ^JWT_SECRET= .env) line)"'
start
echo "after new secret: $(counts)"
req "$B (async()=>{for(const p of ['/api/auth/me','/api/bookings','/api/admin/bookings']){const [s,x]=await j(p,{headers:{Authorization:'Bearer $TOKEN'}});console.log('old token',p,s,x?.error?.code,x?.error?.message)}const [,l]=await j('/api/auth/login',{method:'POST',body:JSON.stringify({email:'linh@gradstudio.test',password:'demo1234'})});const [s2]=await j('/api/bookings',{headers:{Authorization:'Bearer '+l.token}});console.log('new sign-in then /api/bookings',s2)})()"

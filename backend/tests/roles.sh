#!/usr/bin/env bash
# NirmanSetu API check for the supplier, worker and architect modules.
# Needs: server running, and demo data loaded (npm run db:seed-demo).   Run: bash tests/roles.sh
API="${API:-http://localhost:5001/api}"
PASS=0; FAIL=0
js() { node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const j=JSON.parse(d);console.log(eval('j.'+process.argv[1]))}catch(e){console.log('')}})" "$1"; }
login() { curl -s -X POST "$API/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"Demo@1234\"}" | js token; }
# call METHOD PATH TOKEN [JSON body]  -> sets CODE and BODY
call() { local out; out=$(curl -s -w '\n%{http_code}' -X "$1" "$API$2" -H "Authorization: Bearer $3" -H 'Content-Type: application/json' ${4:+-d "$4"}); CODE=${out##*$'\n'}; BODY=${out%$'\n'*}; }
check() { if [ "$2" = "$3" ]; then PASS=$((PASS+1)); echo "PASS  $1"; else FAIL=$((FAIL+1)); echo "FAIL  $1 (expected $3, got $2)"; fi; }

CL=$(login client@demo.com); CO=$(login contractor@demo.com); AR=$(login architect@demo.com)
WO=$(login worker@demo.com); SU=$(login supplier@demo.com)
[ -n "$CL$CO$AR$WO$SU" ] && [ -n "$SU" ] || { echo "Demo logins failed - run: npm run db:seed-demo"; exit 1; }
STAMP=$(date +%s)

echo "== Supplier: materials =="
call POST /materials "$SU" "{\"name\":\"Test Sand $STAMP\",\"category\":\"Sand\",\"unit\":\"tonne\",\"price\":900,\"stock\":50,\"description\":\"River sand\"}"
check "supplier adds material" "$CODE" 201; MID=$(echo "$BODY" | js material.id)
call POST /materials "$CL" '{"name":"x","category":"y","unit":"z","price":5}'; check "client cannot add material" "$CODE" 403
call POST /materials "$SU" '{"name":"Bad","category":"Sand","unit":"kg","price":-5}'; check "invalid price rejected" "$CODE" 400
call PATCH "/materials/$MID/price" "$SU" '{"price":950,"stock":40}'; check "supplier updates price and stock" "$CODE" 200
call GET "/materials?mine=1" "$SU"; check "supplier lists own materials" "$CODE" 200
call GET "/materials?q=Test%20Sand%20$STAMP" "$CL"; check "client can browse materials" "$CODE" 200
[ "$(echo "$BODY" | js 'materials.length')" = "1" ] && check "search finds the new material" 1 1 || check "search finds the new material" 0 1

echo "== Supplier: orders =="
call POST /orders "$CL" "{\"material_id\":$MID,\"quantity\":100,\"delivery_address\":\"Site 1, Surat\"}"; check "order above stock is refused" "$CODE" 400
call POST /orders "$CL" "{\"material_id\":$MID,\"quantity\":10,\"delivery_address\":\"Site 1, Surat\",\"note\":\"Urgent\"}"
check "client requests material" "$CODE" 201; OID=$(echo "$BODY" | js order.id)
call GET /orders "$SU"; check "supplier sees the request" "$CODE" 200
call PATCH "/orders/$OID/status" "$CO" '{"status":"confirmed"}'; check "other user cannot change order" "$CODE" 403
call PATCH "/orders/$OID/status" "$SU" '{"status":"delivered"}'; check "cannot skip steps" "$CODE" 400
call PATCH "/orders/$OID/status" "$SU" '{"status":"confirmed"}'; check "supplier confirms order" "$CODE" 200
call GET "/materials?mine=1&q=Test%20Sand%20$STAMP" "$SU"; check "stock reduced to 30 on confirm" "$(echo "$BODY" | js 'materials[0].stock')" 30
call PATCH "/orders/$OID/status" "$SU" '{"status":"shipped"}'; check "supplier ships" "$CODE" 200
call PATCH "/orders/$OID/status" "$CL" '{"status":"cancelled"}'; check "buyer cannot cancel shipped order" "$CODE" 400
call PATCH "/orders/$OID/status" "$SU" '{"status":"delivered"}'; check "supplier delivers" "$CODE" 200
call GET /orders "$CL"; check "client sees own orders" "$CODE" 200
call POST /orders "$CL" "{\"material_id\":$MID,\"quantity\":5,\"delivery_address\":\"Site 2, Surat\"}"; OID2=$(echo "$BODY" | js order.id)
call PATCH "/orders/$OID2/status" "$CL" '{"status":"cancelled"}'; check "buyer cancels a new request" "$CODE" 200
call DELETE "/materials/$MID" "$SU"; check "material with orders is hidden, not deleted" "$CODE" 200

echo "== Worker =="
call GET "/projects?q=City%20Mall" "$CO"; PID=$(echo "$BODY" | js 'projects[0].id')
call POST /work-openings "$CO" "{\"project_id\":$PID,\"title\":\"Painter $STAMP\",\"skill_required\":\"Painter\",\"workers_needed\":1,\"daily_wage\":800}"
check "contractor posts opening" "$CODE" 201; WID=$(echo "$BODY" | js opening.id)
call POST /work-openings "$CL" "{\"project_id\":$PID,\"title\":\"X\",\"skill_required\":\"Y\",\"workers_needed\":1,\"daily_wage\":800}"; check "client cannot post opening" "$CODE" 403
call GET "/work-openings?q=Painter%20$STAMP" "$WO"; check "worker browses open work" "$CODE" 200
[ "$(echo "$BODY" | js 'openings.length')" = "1" ] && check "worker sees the new opening" 1 1 || check "worker sees the new opening" 0 1
call POST "/work-openings/$WID/apply" "$WO" '{"message":"I have 6 years experience"}'; check "worker applies" "$CODE" 201
call POST "/work-openings/$WID/apply" "$WO" '{}'; check "duplicate application refused" "$CODE" 409
call GET "/work-applications/mine" "$WO"; check "worker sees own applications" "$CODE" 200
call GET "/work-openings/$WID/applications" "$CO"; check "contractor sees applicants" "$CODE" 200; AID=$(echo "$BODY" | js 'applications[0].id')
call GET "/work-openings/$WID/applications" "$AR"; check "architect cannot see applicants" "$CODE" 403
call PATCH "/work-applications/$AID/work-status" "$WO" '{"status":"in_progress"}'; check "cannot start before acceptance" "$CODE" 400
call PATCH "/work-applications/$AID/decision" "$CO" '{"status":"accepted"}'; check "contractor accepts worker" "$CODE" 200
call GET "/work-openings?q=Painter%20$STAMP" "$WO"; check "filled opening disappears for workers" "$(echo "$BODY" | js 'openings.length')" 0
call PATCH "/work-applications/$AID/withdraw" "$WO"; check "accepted application cannot be withdrawn" "$CODE" 400
call PATCH "/work-applications/$AID/work-status" "$WO" '{"status":"in_progress"}'; check "worker starts work" "$CODE" 200
call PATCH "/work-applications/$AID/work-status" "$WO" '{"status":"completed"}'; check "worker completes work" "$CODE" 200

echo "== Architect =="
mkproj() { curl -s -X POST "$API/projects" -H "Authorization: Bearer $CL" -H 'Content-Type: application/json' \
  -d "{\"title\":\"$1 $STAMP\",\"project_type\":\"Residential\",\"location\":\"Surat\",\"budget\":4000000,\"description\":\"Test project for architect checks\",\"start_date\":\"2027-01-01\",\"expected_end_date\":\"2027-12-01\"}" | js project.id; }
GID=$(mkproj "Design Villa"); OTHER=$(mkproj "Other Villa")
call POST "/projects/$GID/design-proposals" "$AR" '{"title":"Modern villa","description":"Two storey villa with solar roof","proposed_fee":300000,"duration_days":30}'
check "architect sends design proposal" "$CODE" 201; DPID=$(echo "$BODY" | js proposal.id)
call GET "/projects/$GID/design-proposals" "$CL"; check "client sees design proposals" "$(echo "$BODY" | js 'proposals.length')" 1
call POST "/projects/$GID/design-proposals" "$AR" '{"title":"Again","description":"Second try at the same project","proposed_fee":1000,"duration_days":10}'; check "duplicate design proposal refused" "$CODE" 409
call GET "/projects/$GID/design-proposals" "$CO"; check "contractor cannot see design proposals" "$CODE" 403
call PATCH "/design-proposals/$DPID/accept" "$AR"; check "architect cannot accept own proposal" "$CODE" 403
call PATCH "/design-proposals/$DPID/accept" "$CL"; check "client accepts design proposal" "$CODE" 200
call GET "/projects/$GID" "$CL"; check "architect assigned on project" "$(echo "$BODY" | js project.architect_name)" "Aarav Desai"
call PATCH "/design-proposals/$DPID/accept" "$CL"; check "cannot accept twice" "$CODE" 400
call POST "/projects/$GID/design-proposals" "$AR" '{"title":"Late","description":"Proposal after assignment","proposed_fee":1000,"duration_days":10}'; check "no proposals after assignment" "$CODE" 400
call GET "/projects?scope=assigned" "$AR"; check "architect sees assigned project" "$(echo "$BODY" | js 'projects.some(p=>p.id==='$GID')')" true
call POST "/projects/$OTHER/design-proposals" "$AR" '{"title":"Reject me","description":"This one will be rejected","proposed_fee":2000,"duration_days":20}'; RID=$(echo "$BODY" | js proposal.id)
call PATCH "/design-proposals/$RID/reject" "$CL"; check "client rejects design proposal" "$CODE" 200
call GET /design-proposals/mine "$AR"; check "architect lists own design proposals" "$CODE" 200
echo "dummy design file" > /tmp/design-test.pdf
up() { curl -s -w '\n%{http_code}' -X POST "$API/designs" -H "Authorization: Bearer $AR" "$@"; }
out=$(up -F "title=Floor plan" -F "kind=document" -F "project_id=$GID" -F "file=@/tmp/design-test.pdf;type=application/pdf"); CODE=${out##*$'\n'}; BODY=${out%$'\n'*}
check "architect uploads a design document" "$CODE" 201; DID=$(echo "$BODY" | js design.id)
out=$(up -F "title=My villa" -F "kind=portfolio" -F "file=@/tmp/design-test.pdf;type=application/pdf"); CODE=${out##*$'\n'}; check "architect adds portfolio item" "$CODE" 201
out=$(up -F "title=No file" -F "kind=portfolio"); CODE=${out##*$'\n'}; check "upload without a file refused" "$CODE" 400
out=$(up -F "title=Wrong" -F "kind=document" -F "project_id=$OTHER" -F "file=@/tmp/design-test.pdf;type=application/pdf"); CODE=${out##*$'\n'}; check "document for an unassigned project refused" "$CODE" 403
out=$(up -F "title=Script" -F "kind=portfolio" -F "file=@/tmp/design-test.pdf;type=text/html"); CODE=${out##*$'\n'}; check "unsupported file type refused" "$CODE" 400
call GET "/projects/$GID/designs" "$CL"; check "client sees design documents" "$(echo "$BODY" | js 'designs.length')" 1
call GET "/projects/$GID/designs" "$WO"; check "worker cannot see design documents" "$CODE" 403
call GET /designs?kind=portfolio "$AR"; check "architect lists portfolio" "$CODE" 200
call GET /architect/clients "$AR"; check "architect sees clients" "$(echo "$BODY" | js 'clients[0].name')" "Rohan Mehta"
call DELETE "/designs/$DID" "$AR"; check "architect deletes a file" "$CODE" 200
call GET /dashboard "$SU"; check "supplier dashboard loads" "$CODE" 200
call GET /dashboard "$WO"; check "worker dashboard loads" "$CODE" 200
call GET /dashboard "$AR"; check "architect dashboard loads" "$CODE" 200

echo; echo "Result: $PASS passed, $FAIL failed"; [ "$FAIL" = "0" ]

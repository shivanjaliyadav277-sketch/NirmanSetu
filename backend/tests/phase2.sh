#!/usr/bin/env bash
# NirmanSetu API check: register -> project -> proposal -> accept -> progress -> notifications.
# Usage (server must be running):  bash tests/phase2.sh        or   BASE=http://localhost:5001/api bash tests/phase2.sh
# It creates two new test users (unique emails) and one test project. Nothing is deleted.
BASE="${BASE:-http://localhost:5001/api}"
STAMP=$(date +%s)
PASS=0; FAIL=0

# jq-free JSON reader: echo '<json>' | J 'expression using o'
J() { node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{const o=JSON.parse(s);const v=eval(process.argv[1]);console.log(v===undefined?'':v)}catch(e){console.log('')}})" "$1"; }
req() { # method path token [json]
  local m="$1" p="$2" t="$3" d="$4"
  if [ -n "$d" ]; then curl -s -X "$m" "$BASE$p" -H "Content-Type: application/json" ${t:+-H "Authorization: Bearer $t"} -d "$d"
  else curl -s -X "$m" "$BASE$p" ${t:+-H "Authorization: Bearer $t"}; fi
}
check() { # name actual expected
  if [ "$2" = "$3" ]; then echo "  PASS  $1"; PASS=$((PASS+1)); else echo "  FAIL  $1   (expected: '$3', got: '$2')"; FAIL=$((FAIL+1)); fi
}

echo "Testing API at $BASE"
echo "0. Server"
check "health: database connected" "$(req GET /health | J 'o.database')" "connected"

echo "1. Register"
C=$(req POST /auth/register "" "{\"name\":\"T Client\",\"email\":\"c$STAMP@test.com\",\"password\":\"Test@1234\",\"role\":\"client\"}")
K=$(req POST /auth/register "" "{\"name\":\"T Contractor\",\"email\":\"k$STAMP@test.com\",\"password\":\"Test@1234\",\"role\":\"contractor\",\"company_name\":\"Test Builders\",\"experience_years\":5}")
CT=$(echo "$C" | J 'o.token'); KT=$(echo "$K" | J 'o.token')
check "client registered" "$([ -n "$CT" ] && echo yes)" "yes"
check "contractor registered" "$([ -n "$KT" ] && echo yes)" "yes"
check "duplicate email rejected" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/auth/register" -H 'Content-Type: application/json' -d "{\"name\":\"X Y\",\"email\":\"c$STAMP@test.com\",\"password\":\"Test@1234\",\"role\":\"client\"}")" "409"
check "weak/short password rejected" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/auth/register" -H 'Content-Type: application/json' -d '{"name":"X Y","email":"z@test.com","password":"123","role":"client"}')" "400"

echo "2. Project"
P=$(req POST /projects "$CT" "{\"title\":\"Test House $STAMP\",\"project_type\":\"Residential\",\"location\":\"Ahmedabad\",\"budget\":2500000,\"description\":\"Two floor house construction\",\"start_date\":\"2026-12-20\",\"expected_end_date\":\"2027-06-30\"}")
PID=$(echo "$P" | J 'o.project.id')
check "client creates project (status Pending)" "$(echo "$P" | J 'o.project.status')" "Pending"
check "contractor cannot create project (403)" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/projects" -H "Authorization: Bearer $KT" -H 'Content-Type: application/json' -d '{}')" "403"
check "no token -> 401" "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/projects")" "401"

echo "3. Proposal"
PR=$(req POST "/projects/$PID/proposals" "$KT" '{"proposed_budget":2400000,"duration_days":150,"work_description":"Full construction with materials and labour"}')
PRID=$(echo "$PR" | J 'o.proposal.id')
check "contractor submits proposal" "$(echo "$PR" | J 'o.proposal.status')" "pending"
check "project becomes Proposal Received" "$(req GET "/projects/$PID" "$CT" | J 'o.project.status')" "Proposal Received"
check "duplicate proposal rejected (409)" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/projects/$PID/proposals" -H "Authorization: Bearer $KT" -H 'Content-Type: application/json' -d '{"proposed_budget":1,"duration_days":1,"work_description":"duplicate proposal text"}')" "409"
check "client sees 1 proposal" "$(req GET "/projects/$PID/proposals" "$CT" | J 'o.proposals.length')" "1"
check "contractor cannot accept own proposal (403)" "$(curl -s -o /dev/null -w '%{http_code}' -X PATCH "$BASE/proposals/$PRID/accept" -H "Authorization: Bearer $KT")" "403"

echo "4. Accept & assign"
A=$(req PATCH "/proposals/$PRID/accept" "$CT")
check "client accepts -> Approved" "$(echo "$A" | J 'o.project.status')" "Approved"
check "contractor assigned" "$([ "$(echo "$A" | J 'o.project.contractor_id')" = "$(echo "$K" | J 'o.user.id')" ] && echo yes)" "yes"
check "accept again blocked (400)" "$(curl -s -o /dev/null -w '%{http_code}' -X PATCH "$BASE/proposals/$PRID/accept" -H "Authorization: Bearer $CT")" "400"

echo "5. Progress"
check "progress 40% -> In Progress" "$(req POST "/projects/$PID/progress" "$KT" '{"progress_percent":40,"note":"Foundation done"}' | J 'o.project.status')" "In Progress"
check "client sees 40%" "$(req GET "/projects/$PID" "$CT" | J 'o.project.progress')" "40"
check "progress cannot go down (400)" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/projects/$PID/progress" -H "Authorization: Bearer $KT" -H 'Content-Type: application/json' -d '{"progress_percent":30}')" "400"
check "client cannot update progress (403)" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/projects/$PID/progress" -H "Authorization: Bearer $CT" -H 'Content-Type: application/json' -d '{"progress_percent":50}')" "403"
check "progress history has 1 entry" "$(req GET "/projects/$PID" "$CT" | J 'o.progress_history.length')" "1"
check "progress 100% -> Completed" "$(req POST "/projects/$PID/progress" "$KT" '{"progress_percent":100}' | J 'o.project.status')" "Completed"

echo "6. Notifications (needs backend batch 3)"
N=$(req GET /notifications "$CT" | J 'o.notifications.length')
check "client has notifications (proposal, progress...)" "$([ "${N:-0}" -ge 3 ] && echo yes)" "yes"
check "dashboard loads for client" "$(req GET /dashboard "$CT" | J 'o.stats.total_projects')" "1"

echo
echo "Result: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ] && echo "ALL GOOD" || echo "Copy the FAIL lines above and send them to me."

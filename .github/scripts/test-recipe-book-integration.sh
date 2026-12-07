#!/usr/bin/env bash
set -euo pipefail

# The stack and its database volume belong to this disposable PR runner.
if [[ ${GITHUB_EVENT_NAME:-} != pull_request || ${RUNNER_ENVIRONMENT:-} != github-hosted ]]; then
  echo 'Recipe-book integration requires a GitHub-hosted pull request runner.' >&2
  exit 1
fi
test -s site/src/generated/content.generated.ts
test -x site/node_modules/.bin/tsx
psql --version
docker version --format '{{.Server.Version}}'

umask 077
work=$(mktemp -d "${RUNNER_TEMP:?}/recipe-book-db.XXXXXXXX")
cli="$work/supabase"
start_attempted=false
cleanup() {
  local result=$?
  trap - EXIT
  if [[ $start_attempted == true ]]; then
    if "$cli" stop --no-backup >/dev/null 2>&1; then
      echo 'Stopped the disposable Supabase stack without saving its database.'
    else
      echo 'Failed to stop the disposable Supabase stack.' >&2
      result=1
    fi
  fi
  rm -rf -- "$work"
  exit "$result"
}
trap cleanup EXIT

version=3.4.0
archive="supabase_${version}_linux_amd64.tar.gz"
sha256=d82f8fc8a1611c45b9422b10378f61df614325f7e25624acda3704544513d6ac
curl --fail --silent --show-error --location --retry 2 \
  "https://github.com/supabase/cli/releases/download/v${version}/${archive}" -o "$work/$archive"
printf '%s  %s\n' "$sha256" "$work/$archive" | sha256sum --check --status
tar -xzf "$work/$archive" -C "$work" --no-same-owner
"$cli" --version

start_attempted=true
# CLI startup and status may print keys. Keep their output off the Actions log.
if ! "$cli" start --exclude realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor >/dev/null 2>&1; then
  echo 'Failed to start the local Supabase stack.' >&2
  docker ps --all --format '{{.Names}} {{.Status}}' >&2
  exit 1
fi
if ! "$cli" status -o json > "$work/status.json" 2>/dev/null; then
  echo 'Could not read the local Supabase status.' >&2
  exit 1
fi
jq -e '.API_URL | rtrimstr("/") | . == "http://127.0.0.1:58521" or . == "http://localhost:58521"' "$work/status.json" >/dev/null

# This SQL fixture requires an empty, migrated database and verifies its own rollback.
PGHOST=127.0.0.1 PGPORT=58522 PGUSER=postgres PGDATABASE=postgres PGPASSWORD=postgres \
  psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/recipe-book-missing-queue-revision.sql
echo 'Passed the missing queue revision and rollback checks.'

BOOK_TEST_PUBLISHABLE=$(jq -er '(.PUBLISHABLE_KEY // .ANON_KEY) | select(type == "string" and length > 0)' "$work/status.json")
BOOK_TEST_SERVICE=$(jq -er '(.SECRET_KEY // .SERVICE_ROLE_KEY) | select(type == "string" and length > 0)' "$work/status.json")
BOOK_TEST_SERVICE_ROLE_JWT=$(jq -er '.SERVICE_ROLE_KEY | select(type == "string" and length > 0)' "$work/status.json")
export BOOK_TEST_PUBLISHABLE BOOK_TEST_SERVICE BOOK_TEST_SERVICE_ROLE_JWT
if ! (cd site && node_modules/.bin/tsx ../supabase/tests/recipe-book-local-test.mjs) > "$work/integration.log" 2>&1; then
  echo 'Recipe-book Auth/PostgREST integration failed. Filtered diagnostics:' >&2
  grep -oE 'recipe-book-(local-test|editorial-handoff)\.mjs:[0-9]+:[0-9]+|ERR_[A-Z_]+|/rest/v1/rpc/recipe_book_[a-z_]+( status [0-9]{3})?' \
    "$work/integration.log" | sort -u >&2 || true
  exit 1
fi
grep -Fx 'PASS: two email OTP sessions, owner isolation, idempotency, revisions, locked snapshot, editorial authorization, withdrawal, deletion and no-store' "$work/integration.log"
grep -Fx 'PASS: protected server classification against the published corpus with real local auth and database' "$work/integration.log"
grep -Fx 'PASS: private editorial handoff, locked FI draft, replay protection and withdrawal' "$work/integration.log"

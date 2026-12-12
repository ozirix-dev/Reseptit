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
projection_migration=supabase/migrations/20261212120000_recipe_book_submitter_projection.sql
held_projection_migration="$work/20261212120000_recipe_book_submitter_projection.sql"
projection_sha256=''
limits_migration=supabase/migrations/20261212180000_recipe_book_limits_retention.sql
held_limits_migration="$work/20261212180000_recipe_book_limits_retention.sql"
limits_sha256=''
restore_limits_migration() {
  if [[ -f $held_limits_migration ]]; then
    if [[ -e $limits_migration ]] || ! mv -- "$held_limits_migration" "$limits_migration"; then
      echo 'Failed to restore the excluded limits migration.' >&2
      return 1
    fi
  fi
  if [[ -n $limits_sha256 ]] &&
     ! printf '%s  %s\n' "$limits_sha256" "$limits_migration" | sha256sum --check --status; then
    echo 'The restored limits migration failed its exact file check.' >&2
    return 1
  fi
}
restore_projection_migration() {
  if [[ -f $held_projection_migration ]]; then
    if [[ -e $projection_migration ]] || ! mv -- "$held_projection_migration" "$projection_migration"; then
      echo 'Failed to restore the excluded projection migration.' >&2
      return 1
    fi
  fi
  if [[ -n $projection_sha256 ]] &&
     ! printf '%s  %s\n' "$projection_sha256" "$projection_migration" | sha256sum --check --status; then
    echo 'The restored projection migration failed its exact file check.' >&2
    return 1
  fi
}
cleanup() {
  local result=$?
  local restored=true
  trap - EXIT
  trap '' HUP INT TERM
  # Restore and verify before stopping the stack or deleting any temporary files.
  if ! restore_projection_migration; then
    result=1
    restored=false
  fi
  if ! restore_limits_migration; then
    result=1
    restored=false
  fi
  if [[ $start_attempted == true ]]; then
    if "$cli" stop --no-backup >/dev/null 2>&1; then
      echo 'Stopped the disposable Supabase stack without saving its database.'
    else
      echo 'Failed to stop the disposable Supabase stack.' >&2
      result=1
    fi
  fi
  if [[ $restored == true ]]; then
    rm -rf -- "$work"
  else
    echo 'Retained the private runner directory because migration restoration failed.' >&2
  fi
  exit "$result"
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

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
PGHOST=127.0.0.1 PGPORT=58522 PGUSER=postgres PGDATABASE=postgres PGPASSWORD=postgres \
  psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/recipe-book-limits.sql | grep -Fx \
  'PASS: recipe-book member limits, idempotent proposals at the limit and 30-day receipt retention'

BOOK_TEST_PUBLISHABLE=$(jq -er '(.PUBLISHABLE_KEY // .ANON_KEY) | select(type == "string" and length > 0)' "$work/status.json")
BOOK_TEST_SERVICE=$(jq -er '(.SECRET_KEY // .SERVICE_ROLE_KEY) | select(type == "string" and length > 0)' "$work/status.json")
BOOK_TEST_SERVICE_ROLE_JWT=$(jq -er '.SERVICE_ROLE_KEY | select(type == "string" and length > 0)' "$work/status.json")
export BOOK_TEST_PUBLISHABLE BOOK_TEST_SERVICE BOOK_TEST_SERVICE_ROLE_JWT
if ! (cd site && node_modules/.bin/tsx ../supabase/tests/recipe-book-local-test.mjs) > "$work/integration.log" 2>&1; then
  echo 'Recipe-book Auth/PostgREST integration failed. Filtered diagnostics:' >&2
  grep -oE 'recipe-book-local-test\.mjs:[0-9]+:[0-9]+|ERR_[A-Z_]+|/rest/v1/rpc/recipe_book_[a-z0-9_]+( status [0-9]{3})?( code (PGRST[A-Z0-9]{3}|[A-Z0-9]{5}))?' \
    "$work/integration.log" | sort -u >&2 || true
  exit 1
fi
grep -Fx 'PASS: two email OTP sessions, owner isolation, idempotency, revisions, locked snapshot, editorial authorization, withdrawal, deletion and no-store' "$work/integration.log"
grep -Fx 'PASS: protected server classification against the published corpus with real local auth and database' "$work/integration.log"
grep -Fx 'PASS: submitter projection, private queue isolation, legacy records and receipts, pagination, editor decisions and versioned writes' "$work/integration.log"
echo 'PASS: recipe-book clean-install Auth/PostgREST integration'

# The projection migration and the later limits migration are excluded. Reset
# the same disposable local database to the real preceding schema, then restore
# the exact files before each SQL upgrade, in migration order.
projection_sha256=$(sha256sum "$projection_migration" | cut -d ' ' -f 1)
limits_sha256=$(sha256sum "$limits_migration" | cut -d ' ' -f 1)
mv -- "$projection_migration" "$held_projection_migration"
mv -- "$limits_migration" "$held_limits_migration"
if ! "$cli" db reset --local --no-seed > "$work/upgrade-reset.log" 2>&1; then
  echo 'Failed to reset the disposable local database to the preceding schema.' >&2
  exit 1
fi
restore_projection_migration
if ! PGHOST=127.0.0.1 PGPORT=58522 PGUSER=postgres PGDATABASE=postgres PGPASSWORD=postgres \
  psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/recipe-book-projection-upgrade.sql > "$work/upgrade.log" 2>&1; then
  echo 'Recipe-book preexisting-schema upgrade failed. Filtered diagnostics:' >&2
  grep -oE 'recipe-book-projection-upgrade\.sql:[0-9]+|20261212120000_recipe_book_submitter_projection\.sql:[0-9]+|SEC01_UPGRADE_[A-Z_]+' \
    "$work/upgrade.log" | sort -u >&2 || true
  exit 1
fi
grep -Fx 'PASS: recipe-book preexisting-schema upgrade, owner projections, legacy receipts and preserved editorial state' "$work/upgrade.log"

# SEC-02: apply the limits migration on top of the committed legacy rows.
restore_limits_migration
if ! PGHOST=127.0.0.1 PGPORT=58522 PGUSER=postgres PGDATABASE=postgres PGPASSWORD=postgres \
  psql -X -q -v ON_ERROR_STOP=1 -f "$limits_migration" -f supabase/tests/recipe-book-limits-upgrade.sql > "$work/limits-upgrade.log" 2>&1; then
  echo 'Recipe-book limits upgrade failed. Filtered diagnostics:' >&2
  grep -oE 'recipe-book-limits-upgrade\.sql:[0-9]+|20261212180000_recipe_book_limits_retention\.sql:[0-9]+|SEC02_UPGRADE_[A-Z_]+' \
    "$work/limits-upgrade.log" | sort -u >&2 || true
  exit 1
fi
grep -Fx 'PASS: recipe-book limits upgrade over committed legacy receipts and proposals' "$work/limits-upgrade.log"

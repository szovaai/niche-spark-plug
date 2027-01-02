#!/usr/bin/env bash
set -euo pipefail
# Never inherit PGHOST/PGPASSWORD from the Cloud session. These are local fixtures only.
export PGHOST=127.0.0.1 PGPORT=55439 PGUSER=postgres PGDATABASE=postgres PGSSLMODE=disable
unset PGPASSWORD PGSERVICE PGOPTIONS
if psql -X -q -t -A -c 'SELECT 1' >/dev/null 2>&1; then exit 0; fi
base=/tmp/empire-finance-pg
sock=/tmp/empire-finance-sock
mkdir -p "$base" "$sock"
if [ "$(id -u)" = 0 ]; then
 chown -R nobody:nogroup "$base" "$sock"
 nix shell nixpkgs#postgresql -c bash -c 'if [ ! -f /tmp/empire-finance-pg/PG_VERSION ]; then runuser -u nobody -- "$(command -v initdb)" -D /tmp/empire-finance-pg -A trust -U postgres; fi; runuser -u nobody -- "$(command -v pg_ctl)" -D /tmp/empire-finance-pg -l /tmp/empire-finance-pg.log -o "-p 55439 -k /tmp/empire-finance-sock -h 127.0.0.1" start'
else
 nix shell nixpkgs#postgresql -c bash -c 'if [ ! -f /tmp/empire-finance-pg/PG_VERSION ]; then initdb -D /tmp/empire-finance-pg -A trust -U postgres; fi; pg_ctl -D /tmp/empire-finance-pg -l /tmp/empire-finance-pg.log -o "-p 55439 -k /tmp/empire-finance-sock -h 127.0.0.1" start'
fi

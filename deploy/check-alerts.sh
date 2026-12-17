#!/bin/sh
# Error and sign-in alerts (D-152, RUNBOOK Section 8; NFR-SEC-16). Run by cron as the deploy user
# every 15 minutes:
#   */15 * * * * /opt/ogserc/deploy/check-alerts.sh > /dev/null 2>&1
# Looks at the last hour: server errors (HTTP 5xx) in Caddy's visit log, and failed staff sign-ins and
# account lockouts in the audit log. Pings Healthchecks.io with the counts: a normal ping while all are
# below their limits, a /fail ping when one is reached, so Healthchecks.io emails and alerts the phone
# app. It alerts too when pings stop arriving. The ping holds counts only, never addresses or names.
set -eu

WINDOW_MINUTES=60
ERRORS_LIMIT=20        # 5xx responses in the window: a few can be a bot; twenty is a fault
FAILED_LIMIT=10        # refused sign-ins, two-factor codes and rate-limited attempts in the window
LOCKED_LIMIT=1         # any locked account is worth a look

cd "$(dirname "$0")/.."
url=$(sed -n 's/^HC_ALERTS_PING_URL=//p' .env)
if [ -z "$url" ]; then
  echo "HC_ALERTS_PING_URL is missing from .env" >&2
  exit 1
fi
compose="docker compose -f docker-compose.prod.yml"

# Caddy's JSON visit log: one request per line, with "ts" (seconds since 1970) and "status". Only
# today's file is read; it rolls at midnight, so the hour after midnight is counted from midnight.
since=$(( $(date +%s) - WINDOW_MINUTES * 60 ))
errors=$($compose exec -T caddy sh -c '[ -e /var/log/caddy/access.log ] && cat /var/log/caddy/access.log || true' |
  awk -v since="$since" '
    match($0, /"ts":[0-9.]+/) { ts = substr($0, RSTART + 5, RLENGTH - 5) + 0 }
    match($0, /"status":[0-9]+/) { status = substr($0, RSTART + 9, RLENGTH - 9) + 0 }
    ts >= since && status >= 500 { n++ }
    { ts = 0; status = 0 }
    END { print n + 0 }')

counts=$($compose exec -T db psql -U ogserc -d ogserc -X -q -A -t -v ON_ERROR_STOP=1 -v minutes="$WINDOW_MINUTES" \
  < deploy/alert-counts.sql)
failed=${counts%%|*}
locked=${counts##*|}

summary="last ${WINDOW_MINUTES} min: ${errors} server errors (limit ${ERRORS_LIMIT}), ${failed} failed sign-ins (limit ${FAILED_LIMIT}), ${locked} accounts locked (limit ${LOCKED_LIMIT})"
suffix=
if [ "$errors" -ge "$ERRORS_LIMIT" ] || [ "$failed" -ge "$FAILED_LIMIT" ] || [ "$locked" -ge "$LOCKED_LIMIT" ]; then
  suffix=/fail
fi
curl -fsS -m 10 --retry 3 --data-raw "$summary" "$url$suffix" > /dev/null
echo "${summary}${suffix:+: ALERT sent}"

-- Sign-in trouble over the last :minutes minutes (D-152, RUNBOOK Section 8), read by
-- deploy/check-alerts.sh and by tests/e2e-db/audit-log.spec.ts. One line: "failed|locked", where
-- failed counts refused sign-ins, refused two-factor codes and attempts stopped by the rate limit, and
-- locked counts accounts locked after failed sign-ins. Counts only: no names or addresses leave here.
-- Read-only. psql variable: minutes, a whole number checked by the caller.

SELECT
  count(*) FILTER (WHERE action IN ('login.failed', '2fa.failed', 'login.limited'))
  || '|' ||
  count(*) FILTER (WHERE action = 'account.locked')
FROM public.audit_log
WHERE created_at > now() - make_interval(mins => :minutes);

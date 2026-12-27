# Step 13: Staging, launch checklist and handover

**Status: approved by the owner 2026-12-17. Slice 1 done (D-151); slice 2 (staging) parked by the owner; slice 4 in
progress (D-152); slice 3 built (D-156), waiting for the Microsoft 365 set-up. All decisions made.** Step 12 ends when the Content
Security Policy is enforced (~22 December, D-149); Step 13 can start before that, because slice 1 does not touch it.

Requirements: CLAUDE.md build order step 13 (staging deploy, backup restore test, monitoring, spend limits, email
SPF/DKIM/DMARC, placeholder content removed); SRS Section 14 (Phase 1 acceptance criteria 1 to 14), NFR-OPS-03
(staging), NFR-SEC-14 to 17 (domain, email, monitoring, incident response, `security.txt`), NFR-HOST-02/03 (budget,
spend limits), Availability and Backups (Section 12); RUNBOOK Section 11 (placeholders to remove before launch).

## Where things stand (checked 2026-12-17)

| Area | Today | Gap for launch |
|---|---|---|
| Hosting | Live preview on OGSERC's Truehost VPS (2 vCPU, 4 GB, AlmaLinux 8.10), deployed from `main` by hand | VPS CPU lacks SSE4.2, so `IMAGE_PROCESSING=off` (D-056); Truehost ticket open. "Option A" (pre-optimise images) not yet recorded (D-082 note in STATUS) |
| Staging | None: changes go from CI straight to the live site | NFR-OPS-03 asks for a staging site that mirrors production |
| Backups | Nightly `pg_dump` + encrypted off-server copies to B2 (D-080); restore tested 2026-11-19; uploaded files in B2 with 90-day versions (D-086) | Restore test again before launch, now with Payload's tables and the media bucket (RUNBOOK 11) |
| Monitoring | UptimeRobot (3 monitors), Healthchecks.io disk + backup (D-079), GoAccess log report, Umami | No alert on error spikes or suspicious logins (NFR-SEC-16) |
| Email | Domain mail on Microsoft 365. **SPF** `include:spf.protection.outlook.com -all` and **DMARC** `p=quarantine` are published; **DKIM is not set up**. The site sends no email (D-085); the contact form offers a `mailto:` link (D-059) | DKIM on; acceptance criterion 13: the contact form delivers to OGSERC's inbox |
| Security headers | HSTS shortened to one day in `deploy/Caddyfile` (PREVIEW ONLY blocks, main site and `stats.`); CSP Report-Only until ~22 Dec | Full HSTS once every subdomain serves HTTPS; CSP enforced (Step 12) |
| Domain | Registrar, 2FA, registrar lock, DNSSEC not yet confirmed in the RUNBOOK | NFR-SEC-14 |
| Incident response | RUNBOOK Section 8 covers alerts only; no `security.txt` | NFR-SEC-17: short plan + `/.well-known/security.txt` |
| Placeholders | `/design-system` review page still live; three menu items `ready: false` (Whistleblowing, Petitions, Hearings & Dispute Resolution) lead to `/being-prepared`; Consumer Complaint page waits on the regulation (D-101); `ASSET-CREDITS.md` has "TO CONFIRM" items | RUNBOOK Section 11 must be all ticked |
| Content and sign-off | Real content for most pages; OGSERC's homepage review and final sign-off still to come | Acceptance criteria 1, 11, 14 (OGSERC) |

## Proposed slices

Each slice is its own branch and PR, as before. Slices 1 to 3 are developer work; 4 and 5 are mostly checks the owner
runs on the server and in outside accounts, with RUNBOOK updates from me.

**1. Launch clean-up in the code** (no migration, small)
- Delete the `/design-system` review page (D-031).
- Information pages for Whistleblowing, Petitions and Hearings & Dispute Resolution, from the Pages collection, so staff
  edit the text; they explain the process and how to contact OGSERC today, with no forms (Phase 2/3, CLAUDE.md). The
  text is "[OGSERC to supply]" until OGSERC gives it, so launch still waits on OGSERC for these. Then no `ready: false`
  remains and `/being-prepared` goes (D-027), its old address redirecting.
- `/.well-known/security.txt` (NFR-SEC-17), contact from Site settings, with an expiry date.
- A test that no public page contains "OGSERC to supply" or "[Sample", run against the live site before launch.

**2. On-demand staging** (NFR-OPS-03; owner chose on-demand, 2026-12-17, then **parked it** the same day: releases keep
going straight to the live site after green CI, with a backup first when there is a migration)
- Used for **risky releases only**: a migration, a server setting (`deploy/`, `.env`), or a dependency upgrade. Other
  releases (text, styling, docs) still go straight to the live site after green CI.
- `staging.ogserc.org.ng` on the same VPS, started only when needed: last night's backup restored into its **own
  database**, its **own B2 bucket** (or prefix) and secrets, `noindex`, and a password in front (Caddy basic auth). Deploy
  there, check, deploy live, then stop it so it uses no memory. No Umami.
- One script starts it from the latest backup and one stops it. RUNBOOK Section 5 says which releases need it.
- NFR-OPS-03 ("every change is tested there first") changes to match, recorded as a decision.

**3. Contact form email** (D-059, D-085; decision 2). *Built through Microsoft Graph instead of SMTP, with no new
dependency (owner, 2026-12-27, D-156).*
- Payload's own email adapter sending through the chosen route, the contact form delivering to a configurable inbox
  (Site settings), with the rate limit deferred in D-059 (per address, as for other forms) and the existing spam traps.
- Needs one new dependency (`@payloadcms/email-nodemailer`, Payload's official adapter); I will justify it in the PR.
- DKIM switched on for the domain in Microsoft 365 (two CNAME records), so mail from the site passes DMARC.
- Password reset by email (D-085 said none) stays off unless you want it: a separate decision.

**4. Monitoring, backups and accounts** (owner runs, I write)
- Error-spike and suspicious-login alerts without a new service: the nightly log report (D-079) counts 5xx responses and
  account lockouts (audit log) and pings a Healthchecks.io check that fails above a threshold.
- Restore test rerun with `deploy/test-restore.sh`, now in full (Payload's tables), plus restoring one media file from
  B2 versions. Results recorded in the RUNBOOK.
- Spend limits (NFR-HOST-03): B2 caps and alerts set; Truehost is a fixed price; GitHub Actions free while public.
  Monthly budget for OGSERC to approve (NFR-HOST-02).
- Domain security (NFR-SEC-14): registrar lock, 2FA on registrar and Truehost, DNSSEC if the registrar supports it.
  Cloudflare in front is optional; I recommend deciding after launch (it changes DNS and TLS).
- RUNBOOK Sections 6, 8 and 9 completed (the "to be completed in step 13" marks gone), with a one-page incident response
  plan: who is told, who can take the site offline, rotating credentials, telling affected people (names from OGSERC,
  SRS open item 21).

**5. Launch**
- Full HSTS on the main site and `stats.` once every subdomain is checked for HTTPS; the PREVIEW ONLY blocks removed.
- Hosting decision (decision 3) and, if staying, D-082 recorded.
- Final checks against the live site: every page axe-clean at 360px and desktop, PageSpeed on the main pages, every link,
  no placeholder text, sitemap and search.
- Launch checklist (new `docs/launch-checklist.md`) mapping each SRS Section 14 criterion to its evidence, for OGSERC's
  sign-off.

## Decisions needed from the owner

1. **Staging:** decided 2026-12-17: on demand, for risky releases only (slice 2).
2. **Contact form email route:** decided 2026-12-17: OGSERC's **Microsoft 365** (one dedicated sending mailbox; whether
   SMTP AUTH can be enabled for it, as Microsoft retires basic SMTP authentication, is checked first in slice 3).
3. **Hosting at launch:** decided 2026-12-17: **stay on the Truehost VPS** with images prepared before upload (D-082).
4. **Order:** decided 2026-12-17: slice 1 now, then 2, 3 and 4 as decisions and OGSERC's text arrive.

## Waiting on OGSERC (cannot be built around)
Text for the three information pages; the Consumer Complaint regulation (D-101); image permissions (`ASSET-CREDITS.md`);
the names for incident response and security contact; the monthly budget; homepage review and final sign-off.

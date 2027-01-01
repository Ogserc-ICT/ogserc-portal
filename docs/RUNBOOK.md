# OGSERC portal runbook

How to set up, deploy, migrate, and move the portal. Keep this current whenever setup, deployment, or operations change.

> Status: build step 1 (scaffold). Sections marked *(to be completed)* are filled in as the matching build step lands.

---

## 1. Environment variables

Every setting comes from environment variables. The full list, with explanations, is in [`.env.example`](../.env.example). In production, set them in the host's secret store; never in files committed to the repository.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string. Use `sslmode=verify-full` for hosted databases. |
| `PAYLOAD_SECRET` | Yes | Long random string that signs login sessions. Different in every environment. Changing it logs everyone out. |
| `SITE_URL` | Yes | Public address of the site, e.g. `https://example.gov.ng`, without a trailing slash. |
| `MEDIA_DIR` | No | Local folder for uploads when the `S3_*` settings are not set (development, tests). Default `media`; document files go in `document-files`, or in `document-files/` inside `MEDIA_DIR`. |
| `S3_*` | Yes in production | S3-compatible file storage for uploads (D-086): images, and document files under the `document-files/` prefix. |
| `JOBS_RUN_SECRET` | Yes on the VPS | Key that `deploy/run-jobs.sh` sends to carry out scheduled publishing (D-090). At least 32 characters (`openssl rand -hex 32`). Without it nothing scheduled is published; the server warns at startup in production. |
| `GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, `EMAIL_FROM` | For contact form email | Sending through Microsoft Graph from the mailbox in `EMAIL_FROM` (D-156, Section 9.5). All four or none: without them the form offers an email link, and the server warns at startup if only some are set. Messages go to the contact email in Site settings. |
| `GRAPH_TEST_ORIGIN` | Tests only | Sends to a stand-in on this machine instead of Microsoft. The server refuses to start if it is not `http` on localhost. |
| `SMTP_*`, `CONTACT_FORM_TO` | Not used | Replaced by the settings above (D-156). |
| `TURNSTILE_*` | Not used | The owner chose invisible spam checks for the contact form (a trap field and a signed, timed token) instead of Cloudflare Turnstile (D-059). |
| `MEDIA_STORAGE` | CI only | `local` lets a production build keep uploads on its own disk; only CI sets it. A real server refuses to start without the `S3_*` settings (D-086). |
| `IMAGE_PROCESSING` | VPS only, for now | `off` while the VPS's CPU cannot run sharp (D-056): images are served unoptimised. Needed at build time. Remove at the planned upgrade (Section 10). |
| `POSTGRES_PASSWORD`, `SITE_DOMAIN`, `ACME_EMAIL` | VPS only | The database container's password (compose builds `DATABASE_URL` from it), the domain Caddy serves, and the address for certificate notices (Section 5). |
| `HC_DISK_PING_URL`, `HC_BACKUP_PING_URL`, `HC_ALERTS_PING_URL` | VPS only | Healthchecks.io alerts for disk space, the nightly backup, and server errors and failed sign-ins (Section 8, D-152). Treat them like passwords. |
| `OFFSITE_*` | VPS only | Encrypted off-server backup copies with restic (Section 6). Keep `OFFSITE_PASSWORD` in the password manager: without it the copies cannot be opened. |
| `AUDIT_IP_RETENTION_DAYS`, `AUDIT_RETENTION_DAYS` | No | Audit log retention, read by `deploy/prune-audit.sh` (D-083): blank the address and browser after this many days (default 90) and delete entries after this many (default 730). |
| `CLIENT_IP_HEADER` | Yes in production | The request header that carries the visitor's address, set by the proxy in front of the app. Sign-in rate limits count each address separately (D-081); the server refuses to start in production without it. `docker-compose.prod.yml` sets `X-Forwarded-For` for Caddy. On another host, use the header its proxy sets (and make sure the proxy replaces any value the visitor sends). |
| `PASSWORD_BREACH_CHECK` | No | `off` stops checking new staff passwords against Have I Been Pwned (D-053). Leave it unset on servers; the server warns at startup if it is `off` in production. The server must be able to reach `api.pwnedpasswords.com` over HTTPS; if it cannot, passwords are accepted on the other rules and a warning is logged. |
| `TEST_DATABASE_URL` | Tests only | Database that `pnpm test:e2e:db` empties and uses (Section 3.1). Never set it on a deployed server. |
| `UMAMI_WEBSITE_ID` | No | Turns on visitor statistics (D-077). Needed at build time; set only for the live site. |
| `UMAMI_DB_PASSWORD`, `UMAMI_APP_SECRET`, `UMAMI_2FA_KEY` | VPS only | Umami's database password, session secret and two-factor key (Section 5, step I). |

## 2. Protecting `main` and scanning for secrets

The repository is **public**, in OGSERC's `Ogserc-ICT` organisation on GitHub's free plan (D-099). Public repositories get CI minutes, branch protection and secret scanning free, so since 2026-11-26 **GitHub enforces the rule below** (Section 2.5), and the hook, the Claude Code settings and the gitleaks job stay as extra layers (D-019). Anyone can read the code and its history: never commit anything that is not fit to publish (CLAUDE.md, Security and data rules).

### 2.1 The rule

**Nothing is pushed directly to `main`.** Every change goes on a branch, then through a pull request, and is merged only when every CI check is green.

> **GitHub enforces this.** The *Merge pull request* button stays disabled until every check below is green. Administrators can bypass the rule; do that only in a real emergency (for example GitHub's checks are down), and record why in the pull request or `docs/DECISIONS.md`.

The checks that must all be green on every pull request:

- `Lint, typecheck, unit tests, audit`
- `Build and end-to-end tests (Playwright + axe)`
- `Builds and serves without sharp (VPS workaround)`
- `Docker image builds`
- `Secret scan (gitleaks)`

A new or renamed CI job must be added to the branch protection rule too (Section 2.5), or it is not required.

### 2.2 Local pre-push hook (install once per clone)

A git hook in `scripts/git-hooks/pre-push` refuses any push whose destination is `main` (including `git push origin HEAD:main` and deleting `main`), and explains what to do instead. Install it once in every clone:

```sh
pnpm hooks:install
```

This runs `git config core.hooksPath scripts/git-hooks`, telling git to use the hooks committed in the repository. Check it with `git config core.hooksPath`, which should print `scripts/git-hooks`.

- **It is a safety net, not a lock.** It only runs on machines where it is installed, and anyone can skip it on purpose with `git push --no-verify`. Use that only in an emergency, and record why in the pull request or `docs/DECISIONS.md`.
- It does not affect merging a pull request on GitHub; it only stops direct pushes from your computer.

### 2.3 Claude Code settings

`.claude/settings.json` (committed) has `permissions.deny` rules that stop Claude Code from running `git push` commands aimed at `main`, such as `git push origin main` and `git push origin HEAD:main`, through its Bash or PowerShell tools. Deny rules apply in every permission mode. They match the command as written, so an unusual form (for example `git -C . push origin main`) is not caught by them; the pre-push hook catches that case. Personal Claude Code settings go in `.claude/settings.local.json`, which git ignores.

### 2.4 Secret scanning in CI

The `Secret scan (gitleaks)` CI job scans the **entire commit history** with [gitleaks](https://github.com/gitleaks/gitleaks) (MIT licence, free for any account) and **fails the check if it finds a secret**. The log shows the file and commit but hides the secret itself.

If it fails:

1. Treat the secret as leaked: the repository is public. **Rotate it first** (create a new key or password with the provider and revoke the old one), then update the environment variables where it is used.
2. Remove it from the code. Because the scan covers history, a later commit that deletes the secret does not clear the check. Ask for help to rewrite the branch history before merging.
3. If the finding is a false positive (not a real secret), add `gitleaks:allow` as a comment on that line, or add the finding's fingerprint (shown in the CI log) to a `.gitleaksignore` file, and explain it in the pull request.

**Upgrading gitleaks:** Dependabot does not update it. To upgrade, change `GITLEAKS_VERSION` in `.github/workflows/ci.yml` and replace `GITLEAKS_SHA256` with the `linux_x64.tar.gz` line from that release's `checksums.txt`.

### 2.5 GitHub settings

Do these once, and again if the repository is transferred to another account (see Section 9):

1. **Branch protection for `main`** (set on 2026-11-26). Settings → Branches → rule for `main`: *Require a pull request before merging* with **no required approvals** (GitHub does not let you approve your own pull request, and there is one reviewer); *Require status checks to pass* with the five checks in Section 2.1 (not *up to date*); force pushes and deletion not allowed; *Do not allow bypassing* left off, so an administrator can merge in an emergency. Check it with `gh api repos/Ogserc-ICT/ogserc-portal/branches/main/protection`.
2. **Secret scanning.** Settings → Advanced Security (or Code security) → turn on *Secret Protection* (secret scanning) and *Push protection*. Keep the gitleaks job as well.
3. **Dependabot.** In the same place, turn on *Dependabot alerts* and *Dependabot security updates*. Version updates are already configured in `.github/dependabot.yml`.
4. **Account security.** Turn on two-factor authentication for every GitHub account with access, and require it for the organisation's members (organisation Settings → Authentication security).
5. **Actions spending.** CI on a public repository uses no paid minutes. If the repository is ever made private again, set a $0 Actions budget with *Stop usage when budget limit is reached* first (Billing and licensing → Budgets and alerts), because CI uses about 20 minutes a run and the free plan has 2,000 a month (D-099).

## 3. Database migrations

The database structure only changes through migration files in `src/migrations/` (see D-008 in `docs/DECISIONS.md`).

**After changing a collection or field (development):**

```sh
pnpm migrate:create describe-the-change   # writes a new file in src/migrations/
pnpm migrate                              # applies it to your dev database
pnpm db:verify                            # checks, read-only, that every table and migration is there
```

Review the generated file, then commit it with the code change.

`pnpm migrate` applies the migrations, checks that every table and migration record is there, and counts as done only if it confirms that itself (it retries once). Payload's own command, `pnpm payload migrate`, once exited "successfully" in CI without applying anything (D-051), so don't rely on it. Use `pnpm migrate --show-target` first to see which database it will change; it connects to nothing.

**Check what has run:** `pnpm migrate:status`

**The database must exist first.** The app never creates a database (`disableCreateDatabase`, D-051): a wrong name in `DATABASE_URL` stops the server instead of producing an empty database that anyone could claim through first-register. Create the database (a Neon branch has one; on Postgres, `createdb`) before the first `pnpm migrate`.

**In production:** when a server starts, before it takes any request, it:
1. connects to the database and applies pending migrations (Payload `prodMigrations`);
2. checks that every table the code defines exists and every migration is recorded (the startup check, D-051);
3. logs `SECURITY: there are no user accounts` if there are none (Section 4).

The startup check is the main production safeguard. If it fails, the server exits with code 1 and logs one of these lines (they name tables and migrations only, never URLs, users or passwords):

| Log line | Meaning and what to do |
|---|---|
| `Database check failed: Missing tables: …` / `Migrations not recorded: …`, then `[startup] Refusing to start: the database schema is incomplete` | The database is not what this release expects (a failed or partial migration, or a restore of an older dump). Do not route traffic to it. Restore the backup taken before the migration, or fix the migration, then redeploy. |
| `[startup] Database not reachable (attempt n of 6); retrying in Xs.` | The database did not answer. The server waits about 30 seconds in all, so a brief outage or a database restart does not stop it. |
| `[startup] Refusing to start: the database could not be reached after 6 attempts.` | The database stayed unreachable. Check `DATABASE_URL`, the provider's status and network rules. The host's restart policy will start the server again later. |
| `[startup] Refusing to start: the database named in DATABASE_URL does not exist.` | Wrong database name, or the database was never created. Nothing was created. |
| `[startup] Refusing to start: Payload failed to start (see the error above).` | Anything else; Payload's own error is logged just before. |

**Several instances starting at once:** Payload 3.90.2 does **not** stop two servers from running the same migration at the same time (no lock; checked in its source, D-051). One of them then fails and exits, and a migration that does not fail on a second run could apply twice. So **apply migrations in one deploy step before traffic starts**: either run `pnpm migrate` from a full checkout of the deployed commit against the production database (the production image has no CLI), or start a single instance first and scale out only once it is healthy. Each later instance's startup check then confirms the result.

**Checking production by hand (optional): `pnpm db:verify`.** The startup check already does this on every start; use db:verify only to look at a production database without starting a server, for example after a restore.
- It needs a **read-only database role**. Create one at the provider for this purpose and use its connection string, not the app's.
- Run it from a full checkout of the **deployed** commit, with `NODE_ENV` unset (it refuses production mode, in which Payload would migrate) and any `PAYLOAD_SECRET` of 32 or more characters (it is not used for reading).
- First run `pnpm db:verify --show-target` and check the printed host and database name; it connects to nothing.
- It also forces its own session read-only and stops if Postgres does not confirm that.
- **Never paste production credentials into chat, an issue or a commit.** Set them in your own terminal only, and close it afterwards.
- What it does not check (column-level drift and more) is listed in D-051.

**Before any production migration:** take a database backup (Section 6).

**Test-only tables (D-050):** every database, production included, has the empty tables `e2e_drafts` and `_e2e_drafts_v` and a nullable `e2e_drafts_id` column on `payload_locked_documents_rels`. They belong to a collection that is registered only in tests. When `E2E_TEST_COLLECTIONS` is off (always, on every host), the collection is not registered at all: there is no `/api/e2e-drafts` route, no admin screen and no Local API access to it, so the tables can only be reached with SQL. Leave them alone; never set `E2E_TEST_COLLECTIONS` on a host. `pnpm migrate:create` (and nothing else) sets it by itself, so new migrations keep these tables.

### 3.1 Test database (`pnpm test:e2e:db`)

Tests that sign in, change roles or upload files use their own database, which is **emptied at the start of every run** (D-044).

**Set up once:** create a separate database, for example a Neon branch with a database named `ogserc_e2e`, and put its connection string in `.env` as `TEST_DATABASE_URL`. The name must contain `e2e` or `test`.

**Check before the first run (touches no database):**

```sh
node --experimental-strip-types tests/support/test-db.ts
```

It prints only the host and database name. Make sure it is not your development database.

**What a run does:**
1. Refuses to start if `NODE_ENV` is production, the name lacks `e2e`/`test`, or the host and database equal those in `DATABASE_URL`.
2. Refuses to start if anything is listening on port 3100, or if the previous run's test server process is still alive. The message says how to find and stop it. Nothing is reset in that case.
3. Connects to `TEST_DATABASE_URL` only, checks `current_database()` and the host on the live connection, then drops and recreates the `public` schema in that database and applies every migration. It never runs `DROP DATABASE` and never connects to another database. It then checks every table, every migration record and that `users` is empty, and writes a confirmation. The server starts only if that confirmation exists: `payload run` can exit "successfully" without running the reset (D-047). Without it the reset is retried once, then the run fails.
4. Starts its own server on port 3100 (never an existing one) with `DATABASE_URL` set to the test database. Locally it is a dev server building into `.next-e2e/`, so it does not clash with a dev server already running.
5. Before any test, checks which database that server is actually connected to, prints it, and aborts if it is not the test database. It also aborts if the database already has a user account.
6. Writes everything the reset and the server print to `test-results/e2e-db-server.log`, with secrets and database URLs removed. Look there first when a run fails.
7. Stores test uploads in `ogserc-e2e-media` in the OS temp folder (`MEDIA_DIR`), never in the development `media/` folder, and prints its path. That folder is emptied before the server starts and again after the run. The run refuses to empty any folder outside the OS temp folder, without `e2e` in its name, or that is or contains the project's `media/` folder.

**In CI:** the e2e job creates `ogserc_e2e` in its throwaway Postgres container and runs the same checks, with no exemptions.

### 3.2 Sample content (`pnpm seed`)

`pnpm seed` fills a review or development database with clearly marked sample items of every content type (FR-CMS-08, D-094), so every page can be checked before OGSERC supplies real content: a document in each of the eleven Regulatory Instruments categories (one superseded), and three news stories, announcements, events, tenders, reports, photo categories, galleries, FAQs and pages, with a sample PDF and three plain green sample images. Every title reads "[Sample …, OGSERC to supply]". In each type one item is a **draft whose title says it must never show on the site**: if it appears on any public page, search result or the sitemap, that is a bug.

```sh
pnpm seed --show-target          # prints only the host and database name; connects to nothing
pnpm seed --database <that name> # adds the samples
```

- **Never on the live site.** It refuses `NODE_ENV=production`, needs the database's name typed exactly, checks that the live connection is that database, and refuses any database in which staff have created, changed or uploaded content (from the audit log). Without `DATABASE_URL` in your terminal it uses `.env`, normally the development database.
- **Running it again adds nothing:** it skips every sample that is already there (by title).
- **Removing the samples:** delete the items whose titles start with "[Sample" in the admin panel, or start from a fresh database. Before launch, none may remain (Section 11).

## 4. First admin account

On a brand-new, empty database, `/admin` shows a "create first user" screen that **anyone who reaches the site can use**. On every new database (staging or production), create the first administrator account yourself **before the site is reachable by anyone else**. Do this before pointing DNS at it or sharing the address.

- While there are no accounts, a production server logs an error at startup beginning `SECURITY: there are no user accounts`. Treat it as urgent.
- The first account always becomes an administrator. Only one can be created this way, even if two people submit the screen at the same moment.
- After the screen creates the account it goes to the login page: sign in with the new account (it does not sign you in by itself). You are then asked to set up two-factor sign-in (Section 4.2) before anything else. Write the password down in the password manager: there is no email reset (Section 4.3).
- Then create a **second administrator** (Section 4.1). The last administrator can never be demoted or deleted (the change is refused with "At least one administrator must remain"), and nobody can delete their own account.

### 4.0 On OGSERC's VPS: the first-administrator window (D-087)

**Done on 2026-11-23:** both administrators exist with two-factor sign-in, and the Caddyfile no longer closes `/admin` and `/api`. The steps below are kept for a new, empty database on a server the public can already reach (for example a move to another host): first put back the `@staff` block in `deploy/Caddyfile` and the `ADMIN_ALLOW_IP` line in `docker-compose.prod.yml` (both in commit `97ffe56`), then:

While `/admin` is closed to everyone in the Caddyfile, it can be opened to **one internet address** for as long as it takes to create the first administrators:

1. **Find your address.** On the computer you will use, open <https://ifconfig.me> in the browser and note the address (four numbers with dots). Mobile data can change it; use a fixed office or home connection if you can.
2. **Open the window.** On the server, as `deploy`: `cd /opt/ogserc && nano .env`, add `ADMIN_ALLOW_IP=<that address>`, save, then `docker compose -f docker-compose.prod.yml up -d caddy`. `/admin` now loads from that address only; everyone else still gets "not found".
3. **Create the accounts** at `https://<site>/admin` (Section 4): the first administrator, their authenticator app (4.2), then the second administrator. The second person must sign in and set up their authenticator app **from the same address** while the window is open, for example on the same computer.
4. **Check** (4.2 and Section 6, "Uploaded files"): sign out and back in with a code; upload an image and see it in the site-files bucket; open another account's screen and see the *Reset two-factor sign-in* button.
5. **Close the window.** Remove the `ADMIN_ALLOW_IP` line from `.env`, then `docker compose -f docker-compose.prod.yml up -d caddy` again. Without it the rule uses 192.0.2.1, an address no visitor can have.

### 4.1 Locked accounts

After **5 failed sign-ins in a row**, a staff account is locked for **15 minutes**. The reply is the same for every failed sign-in, so it never says whether an account exists or is locked.

- **Normally:** wait 15 minutes, or ask an administrator to unlock it (Users, open the account, Unlock).
- **Keep at least two administrators.** **Anyone who knows an administrator's email address can keep that account locked** by failing to sign in with it, 15 minutes at a time. Rate limiting (D-081) slows this but cannot prevent it. With only one administrator, nobody could then sign in to unlock it.
- **Emergency, when no administrator can sign in:** `pnpm auth:unlock <email>` clears the lock with Payload's own unlock (failed attempts back to 0). It changes nothing else.
  - Run it from a full checkout of the deployed commit, with `DATABASE_URL` set to the target database in your own terminal only, `NODE_ENV` unset (it refuses production mode, in which Payload would migrate), and any `PAYLOAD_SECRET` of 32 or more characters.
  - **First** run `pnpm auth:unlock --show-target` and check the printed host and database name; it connects to nothing. Without `DATABASE_URL` set in the terminal it reads `.env`, which is normally the development database.
  - It checks that the live connection is that database, reads the account back to confirm the lock is gone, and prints only the host and database name. An unknown email changes nothing and exits with an error.
  - Write down who ran it, when, and for which account. The audit log records it as "Account unlocked" by server code (D-083).
  - If the account keeps getting locked, someone is guessing its password: tell the account holder and look at the server log for the failed sign-ins.

### 4.2 Two-factor sign-in

Every staff account signs in with a password **and** a 6-digit code from an authenticator app on the person's phone (D-084). Any authenticator app works: Microsoft Authenticator, Google Authenticator, or similar.

- **Setting it up (once per person):** after the first sign-in, the admin panel shows a QR code. Scan it with the app, then type the 6-digit code the app shows. Until this is done the account can do nothing else.
- **Every sign-in after that:** password, then the current code from the app. A code works only once, so if one is refused as already used, wait for the next one (they change every 30 seconds).
- **Wrong codes:** after 5 wrong codes the account is locked for 15 minutes, as after 5 wrong passwords (an administrator's Unlock, or a two-factor reset, lifts it), and one internet address gets 10 code checks per 15 minutes. The audit log records every code accepted or refused, with the reason.
- **New or lost phone:** there are no recovery codes. Another administrator opens the person's account in the admin panel and presses **Reset two-factor sign-in**. The person is signed out everywhere and sets it up again on the new phone at their next sign-in. An administrator cannot reset their own: ask another administrator. This is another reason to keep at least two administrators.
- **Emergency, when no administrator can sign in** (for example the only administrator lost their phone): `pnpm auth:reset-2fa <email>` does the same reset from a terminal. It works like `pnpm auth:unlock` (Section 4.1): run it from a full checkout of the deployed commit with `DATABASE_URL` set in your own terminal only and `NODE_ENV` unset; **first** run `pnpm auth:reset-2fa --show-target` and check the host and database name. The audit log records it as "Two-factor sign-in reset" by server code. Write down who ran it, when and why.
- **Check the phone's clock:** codes depend on the time. If every code is refused, set the phone's date and time to automatic.

### 4.3 Forgotten passwords

The admin panel sends no email (D-085), so "Forgot password?" in the admin panel answers: *Password resets by email are switched off. Ask an administrator to set a new password for you.*

1. **An administrator** opens the person's account in the admin panel, sets a new temporary password (at least 12 characters; the usual password rules apply), and saves. This signs the person out everywhere.
2. **Tell them the temporary password in person or by phone,** never by email or chat.
3. **The person signs in** with it and their authenticator code, then sets their own password straight away (their account screen, *Change password*).
4. If **both** administrators are locked out of their passwords, a developer can set one through a `payload run` script against the database, as for the emergency commands in 4.1 and 4.2. Keeping two administrators makes this unlikely.

## 5. Deploying

**`SITE_URL` must be the public `https://` address.** A production server refuses to start if `SITE_URL` is not https (plain `http://` is accepted only for `localhost`, `127.0.0.1` and `[::1]`). On staging or production behind a proxy or load balancer that terminates HTTPS, set `SITE_URL` to the `https://` address visitors use, even though the app itself receives plain http.

### Vercel

Not used: the site runs on OGSERC's own VPS (D-054, below). The app uses no Vercel-specific service, so it can move there or to any Node.js host. The settings to give such a host are those in Section 1 marked "Yes" or "Yes in production". `CLIENT_IP_HEADER` is the header that host's proxy uses for the visitor's address. Set spend limits on any paid plan (NFR-HOST-03).

### Any Docker host (VPS, Railway, Render, Fly.io, ...)

```sh
docker build -t ogserc-portal .
docker run --env-file .env -p 3000:3000 ogserc-portal
```

The container listens on port 3000. Put it behind HTTPS (the host's load balancer, or a reverse proxy such as Caddy or nginx). Migrations run on startup, then the startup check verifies the database; the container exits with code 1 if it fails (Section 3). With more than one instance, apply migrations before scaling out (Section 3).

### VPS with Docker Compose (AlmaLinux 8): the OGSERC server (D-054)

`docker-compose.prod.yml` runs three containers: the app, PostgreSQL 17 and Caddy. Caddy is the only one reachable from the internet (ports 80 and 443); it gets and renews the HTTPS certificate from Let's Encrypt and passes requests to the app. The image is built on the server (the build needs no database), so no registry token is stored there. Migrations run when the app starts.

**HTTPS only (HSTS).** The site, `www.` and `stats.` each tell browsers to use HTTPS for two years. The rule is for those addresses only, never `includeSubDomains`, because Microsoft's `autodiscover.` address does not serve HTTPS (D-162). `/admin` and `/api` have been open since 2026-11-23 (D-087), and search engines have been allowed to list the site since 2026-11-18 (D-078).

Commands run on the server over SSH. Never paste passwords, keys or the contents of `.env` into chat, tickets or commits.

**A. Check the server first** (as root). Stop if anything already listens on port 80 or 443 (a control panel, Apache or nginx), or if `sshd` is not on port 22: the later steps assume neither.
```sh
cat /etc/almalinux-release; free -h; df -h /
ss -tlnp | grep -E ':(22|80|443)\b'
rpm -q podman buildah runc httpd nginx
getenforce
```

Also check the swap (`swapon --show`) and the CPU: `grep -cw sse4_1 /proc/cpuinfo; grep -cw sse4_2 /proc/cpuinfo`. If either prints 0, the virtual CPU cannot run sharp (image processing) at all, native or WebAssembly (D-056). Ask the host to set the CPU type to "host" or "x86-64-v2"; until then, add `IMAGE_PROCESSING=off` to the server's `.env` (step E), which serves images unoptimised.

**B. Updates, swap, firewall, Docker** (as root). Paste one block at a time and check each for errors. Minimal server images (OGSERC's VPS was one) lack `firewalld` and `needs-restarting`, so both are installed here.
```sh
dnf -y update
dnf -y install git cronie dnf-automatic dnf-utils firewalld
sed -i -E 's/^upgrade_type = .*/upgrade_type = security/; s/^apply_updates = .*/apply_updates = yes/' /etc/dnf/automatic.conf
systemctl enable --now dnf-automatic.timer crond
```
Swap, **only if `swapon --show` printed nothing** (OGSERC's VPS already had 2 GB at `/swapfile`, which is enough; these lines would break an existing `/swapfile`):
```sh
fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap defaults 0 0' >> /etc/fstab
```
Firewall. firewalld 0.9 refuses services and ports in one command, so they are separate. SSH is allowed from the moment it starts. Cockpit (the web admin panel, port 9090) is closed.
```sh
systemctl enable --now firewalld
firewall-cmd --permanent --add-service=ssh
firewall-cmd --permanent --add-service=http
firewall-cmd --permanent --add-service=https
firewall-cmd --permanent --add-port=443/udp
firewall-cmd --permanent --remove-service=cockpit
firewall-cmd --reload
firewall-cmd --list-all            # services: dhcpv6-client http https ssh; ports: 443/udp
```
Docker:
```sh
# Docker CE replaces AlmaLinux's podman, which conflicts with it.
dnf -y remove podman buildah runc || true
dnf config-manager --add-repo https://download.docker.com/linux/rhel/docker-ce.repo
dnf -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker
docker run --rm hello-world
docker compose version
```
Restart if the update installed a new kernel (the session drops; log in again after a minute):
```sh
needs-restarting -r || reboot
```

**C. A deploy user** (as root). Membership of the `docker` group is equivalent to root on this server, so give it only to people who run deploys.
Run `passwd deploy` on its own line, not inside a pasted block: it reads the next pasted lines as the password. The same goes for `ssh`, which swallows the lines pasted after it.
```sh
useradd -m -s /bin/bash deploy
usermod -aG docker,wheel deploy
passwd deploy                      # for sudo; store it in OGSERC's password manager
mkdir -p /home/deploy/.ssh /opt/ogserc /var/backups/ogserc
cp ~/.ssh/authorized_keys /home/deploy/.ssh/ 2>/dev/null || true
chown -R deploy: /home/deploy/.ssh /opt/ogserc /var/backups/ogserc
chmod 700 /home/deploy/.ssh
```
Root's `authorized_keys` may hold only the host's key, not yours (it did on OGSERC's VPS: `ssh deploy@…` asked for the password). Add your own key from your computer (Windows PowerShell): `ssh-keygen -t ed25519` (with a passphrase), then
`type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh deploy@SERVER_IP "cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"`.
Check that `ssh deploy@SERVER_IP` works without the server password before step H.

**If the repository was already cloned as root** (as on OGSERC's VPS, into `/root/ogserc-portal` with the deploy key `/root/.ssh/github_ogserc`), move both to `deploy` instead of step D, then as `deploy` run `git -C /opt/ogserc config --unset core.sshCommand || true`:
```sh
cd ~
mv /root/.ssh/github_ogserc /root/.ssh/github_ogserc.pub /home/deploy/.ssh/
printf 'Host github.com\n  IdentityFile ~/.ssh/github_ogserc\n  IdentitiesOnly yes\n' > /home/deploy/.ssh/config
cp /root/.ssh/known_hosts /home/deploy/.ssh/
rmdir /opt/ogserc && mv /root/ogserc-portal /opt/ogserc
chown -R deploy: /home/deploy/.ssh /opt/ogserc && chmod 600 /home/deploy/.ssh/*
```

**D. Get the code** (as `deploy`). The server gets a read-only deploy key for this repository only.
```sh
ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N "" -C "ogserc-vps read-only"
cat ~/.ssh/github_deploy.pub
```
Add the printed public key in GitHub: repository Settings, Deploy keys, Add deploy key, leaving "Allow write access" off. Then:
```sh
printf 'Host github.com\n  IdentityFile ~/.ssh/github_deploy\n  IdentitiesOnly yes\n' >> ~/.ssh/config && chmod 600 ~/.ssh/config
git clone git@github.com:Ogserc-ICT/ogserc-portal.git /opt/ogserc
```

**E. The server's `.env`** (as `deploy`). The secrets are generated on the server and never displayed. Replace the `ACME_EMAIL` value with a shared OGSERC IT mailbox.
```sh
cd /opt/ogserc
umask 077
cat > .env <<EOF
POSTGRES_PASSWORD=$(openssl rand -hex 32)
PAYLOAD_SECRET=$(openssl rand -hex 48)
SITE_DOMAIN=ogserc.org.ng
SITE_URL=https://ogserc.org.ng
ACME_EMAIL=it-mailbox@ogserc.org.ng
EOF
awk -F= '{print $1 ": " length($2) " characters"}' .env   # lengths only, never the values
git check-ignore -q .env && echo ".env is ignored by git"
```
Set the real mailbox in the `ACME_EMAIL` line before pasting (minimal images have no `nano`; `vi .env` works).
Keep a copy of `.env` in OGSERC's password manager: without `POSTGRES_PASSWORD` and `PAYLOAD_SECRET` a database restore cannot be used.

**F. DNS.** At the domain's DNS provider, create (or change) `A` records for `ogserc.org.ng` and `www.ogserc.org.ng` pointing to the server's IP address. Do not touch `MX`, `TXT` or other records (email). Wait until `nslookup ogserc.org.ng` from your own computer returns the server's IP.

**G. Start and check** (as `deploy`, in `/opt/ogserc`). The first build takes several minutes.
```sh
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps                   # all three "running", db "healthy"
docker compose -f docker-compose.prod.yml logs --tail 50 app caddy
curl -sI https://ogserc.org.ng | head -n 1                     # HTTP/2 200
curl -s -o /dev/null -w '%{http_code}\n' https://ogserc.org.ng/admin   # 200 (the sign-in screen)
```

**H. Close password logins** (as `deploy` with `sudo`, only after `ssh deploy@SERVER_IP` works with the key). Keep the current session open and test from a second window before closing it.
```sh
sudo sed -i -E 's/^#?PasswordAuthentication .*/PasswordAuthentication no/; s/^#?PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
sudo sshd -t && sudo systemctl restart sshd      # restart: on OGSERC's VPS a reload did not apply it
sudo sshd -T | grep -Ei "^(passwordauthentication|permitrootlogin)"   # both "no"
```
`sshd -T` reads the files, not the running server, so check from your own computer as well. A login that offers only a password must be refused without `password` in the list of methods:
```sh
ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no deploy@SERVER_IP
# expected: Permission denied (publickey,gssapi-keyex,gssapi-with-mic).
```
Existing sessions stay open through the restart.

**I. Visitor statistics with Umami** (D-077, as `deploy`, in `/opt/ogserc`). Do this once; later deploys need nothing extra.
1. **DNS:** add an `A` record for `stats.ogserc.org.ng` pointing to the server's IP. Wait until `nslookup stats.ogserc.org.ng` returns it.
2. **Secrets**, generated on the server and never displayed:
   ```sh
   cd /opt/ogserc && umask 077
   for v in UMAMI_DB_PASSWORD UMAMI_APP_SECRET UMAMI_2FA_KEY; do
     grep -q "^$v=" .env || echo "$v=$(openssl rand -hex 32)" >> .env
   done
   awk -F= '{print $1 ": " length($2) " characters"}' .env
   ```
   Copy the updated `.env` into OGSERC's password manager. Without `UMAMI_APP_SECRET` and `UMAMI_2FA_KEY`, a restored statistics database cannot be signed into.
3. **Database:** start PostgreSQL if it is not running, then create Umami's database and user:
   ```sh
   git pull --ff-only
   docker compose -f docker-compose.prod.yml up -d db
   ./deploy/create-analytics-db.sh                 # "analytics database ready"
   ```
4. **Start Umami and reload Caddy:**
   ```sh
   docker compose -f docker-compose.prod.yml up -d umami
   # A restart, not `up`: Caddy only reads the changed Caddyfile when it starts again.
   docker compose -f docker-compose.prod.yml restart caddy
   docker compose -f docker-compose.prod.yml logs --tail 30 umami     # "Ready" and no "Illegal instruction"
   curl -s -o /dev/null -w '%{http_code}\n' https://ogserc.org.ng/pulse/p.js   # 200
   ```
5. **First sign-in** at `https://stats.ogserc.org.ng` with `admin` / `umami`. Umami makes you change the password straight away. Then:
   - turn on two-factor sign-in (Profile);
   - create a named account for each person who needs one, each with two-factor sign-in;
   - rename or delete `admin`.
   Store the passwords in the password manager.
6. **Add the website** (Settings, Websites, Add: name "OGSERC", domain `ogserc.org.ng`) and copy its **Website ID**. Add it to `.env` and rebuild the app, because pages are built with it:
   ```sh
   echo 'UMAMI_WEBSITE_ID=paste-the-id-here' >> .env
   docker compose -f docker-compose.prod.yml up -d --build app
   curl -s https://ogserc.org.ng | grep -o 'data-website-id="[^"]*"'
   ```
   Open the site in a normal browser window (without Do Not Track) and check that the visit appears on the dashboard within a minute. If it does not, open the browser's developer tools (F12), Network tab, reload, and filter on `pulse`: `p.js` and a POST to `/pulse/e` should both return 200. A curl to `/pulse/e` does not prove this, because the browser builds the address itself (D-077).

Umami's data stays out of the app: if Umami stops, the site keeps working and only the counting pauses.

**Updating** (as `deploy`). Deploy only what is merged to `main` with CI green.
```sh
cd /opt/ogserc && git pull --ff-only
docker compose -f docker-compose.prod.yml up -d --build
docker image prune -f
```
If the update changed `deploy/Caddyfile`, also run `docker compose -f docker-compose.prod.yml restart caddy`: `up` does not notice a changed file mounted into a running container.

**Rolling back:** `git checkout <previous commit>` and run the same `up -d --build`. Migrations only go forward, so after a release that changed the database, restore the backup taken before it (Section 6) instead.

**Local portability check** (production image plus a throwaway local Postgres; requires Docker):

```sh
PAYLOAD_SECRET=any-long-random-string docker compose up --build
```

## 6. Backups and restore

**VPS (D-054).** `deploy/backup-db.sh` writes a compressed `pg_dump` to `/var/backups/ogserc` and keeps 14 days. Once the statistics database exists (D-077), it also writes `umami-*.dump` the same way; restore it as below with `-d umami` and `umami-….dump`, stopping `umami` instead of `app`. Install it once, as `deploy`, and run it once by hand to check:
```sh
(crontab -l 2>/dev/null; echo '15 2 * * * /opt/ogserc/deploy/backup-db.sh >> /var/backups/ogserc/backup.log 2>&1') | crontab -
/opt/ogserc/deploy/backup-db.sh
```
With `HC_BACKUP_PING_URL` in `.env`, each run reports to Healthchecks.io: success, failure, or nothing arrived (Section 8, D-079).
These copies are on the same server, so they do not survive losing it. The off-server copy below covers that.

**Uploaded files (D-086).** Images (and, from Step 4, documents) are stored in a Backblaze B2 bucket of their own, never on the server's disk. Set up once, **before deploying the commit that adds it** (the app refuses to start without these settings):
1. **Bucket.** In the same Backblaze account as the backups, *Buckets → Create a Bucket*: a unique name such as `ogserc-site-files-` plus a few random letters, **Private**, Object Lock off. Then *Lifecycle Settings* → **Keep prior versions for this number of days: 90**, so a file deleted or replaced by mistake can be restored for 90 days.
2. **Key.** *Application Keys → Add a New Application Key*: name `ogserc-vps-site-files`, access to **that bucket only**, **Read and Write**. Copy the keyID and applicationKey straight into the password manager.
3. **Server settings.** As `deploy`, `cd /opt/ogserc && nano .env` and add, with your values:
   ```
   S3_BUCKET=ogserc-site-files-xxxx
   S3_REGION=eu-central-003
   S3_ENDPOINT=https://s3.eu-central-003.backblazeb2.com
   S3_ACCESS_KEY_ID=<keyID>
   S3_SECRET_ACCESS_KEY=<applicationKey>
   ```
   The region is the middle part of the bucket's Endpoint shown in Backblaze (`s3.<region>.backblazeb2.com`). Save the updated `.env` in the password manager.
4. **Check, after `/admin` opens:** upload an image in the admin panel, then see it listed in the bucket's *Browse Files*. Deploy again and check the image still shows: it lives in the bucket, not in the container.

To restore a file deleted by mistake: in Backblaze, *Browse Files*, turn on *Show all versions*, and restore (unhide) the earlier version.

**Off-server copies (D-080).** After each nightly backup, `deploy/offsite-backup.sh` sends an encrypted copy to Backblaze B2 using restic, from its pinned Docker image.
- **What is copied:** the latest site and statistics dumps, and `.env`.
- **Kept:** 7 daily, 4 weekly and 3 monthly copies.
- **Monitoring:** the Healthchecks.io backup check fails if this step fails.
- **Encryption:** everything is encrypted on the server before upload with `OFFSITE_PASSWORD`. **Without that password nobody can open the copies, us included.** Keep it in OGSERC's password manager, separately from the server.

Set up once:
1. **Backblaze account.** At backblaze.com, sign up for B2 Cloud Storage with the shared OGSERC IT mailbox, choosing the **EU Central** region at sign-up. Turn on two-factor authentication.
2. **Bucket.** Create a bucket with a unique name (for example `ogserc-backups-` plus a few random letters), set it to **Private**, and leave Object Lock off. Then set its *Lifecycle Settings* to **Keep only the last version of the file**, so copies restic deletes really go. Note the bucket's **Endpoint** (for example `s3.eu-central-003.backblazeb2.com`).
3. **Application key.** Under *Application Keys → Add a New Application Key*, give it access to **that bucket only**, with **Read and Write**. Note the **keyID** and **applicationKey**; the key is shown only once.
4. **Server settings.** As `deploy` in `/opt/ogserc`, run each `read` line on its own and paste the value when asked:
   ```sh
   read -r -p 'Endpoint: ' ep
   read -r -p 'Bucket name: ' bk
   read -r -p 'keyID: ' ki
   read -r -p 'applicationKey: ' ks
   ```
   then:
   ```sh
   umask 077
   sed -i '/^OFFSITE_/d' .env
   printf 'OFFSITE_REPOSITORY=s3:https://%s/%s/ogserc\nOFFSITE_KEY_ID=%s\nOFFSITE_KEY_SECRET=%s\nOFFSITE_PASSWORD=%s\n' "$ep" "$bk" "$ki" "$ks" "$(openssl rand -hex 32)" >> .env
   unset ep bk ki ks
   grep '^OFFSITE_' .env | sed -E 's/=.*/=(set)/'
   ```
   Copy the updated `.env` into the password manager now. Its `OFFSITE_PASSWORD` is the encryption password.
5. **Create the repository and make the first copy:**
   ```sh
   ./deploy/offsite-backup.sh init
   ./deploy/backup-db.sh                       # ends with "offsite ok"
   ./deploy/offsite-backup.sh snapshots
   ```

**Restore test.** `deploy/test-restore.sh` restores the latest off-server copy into a temporary database on the server, checks that it holds the site's tables, migrations and statistics, then removes everything it created. The live site is not touched. Until Payload first starts on the server (Step 3, when `/admin` opens), the live site database has no tables; the test then checks that the copy is empty too and relies on the statistics database. Run it before launch and then every three months; it ends with `RESTORE TEST PASSED`. `./deploy/offsite-backup.sh check` verifies the repository itself.

**After losing the server:**
1. Set up a new one (Section 5).
2. Put the four `OFFSITE_*` lines from the password manager into an empty `/opt/ogserc/.env`.
3. Restore the copy into a folder:
   ```sh
   cd /opt/ogserc && . ./deploy/restic-env.sh
   mkdir -p /var/backups/ogserc/recovered
   RESTIC_USER="$(id -u):$(id -g)" RESTIC_MOUNT=/var/backups/ogserc/recovered:/restore restic restore latest --host ogserc-vps --target /restore
   ```
4. Copy `recovered/data/env` over `.env`.
5. Start the database (`up -d db`) and create Umami's (`./deploy/create-analytics-db.sh`).
6. Restore each dump with `pg_restore` as below, then start the rest.

**Two-year limit on visitor statistics (D-077).** The Privacy Policy promises that statistics are deleted after two years. `deploy/prune-analytics.sh` does this once a month, and it deletes only visitor data, never accounts, websites or reports. Dumps are kept for 14 days on the server and up to 3 months off it (D-080), so deleted data leaves every backup within 3 months. Install it once, as `deploy`, and check it with a dry run, which reports what it would delete and then undoes it:
```sh
(crontab -l 2>/dev/null; echo '30 3 1 * * /opt/ogserc/deploy/prune-analytics.sh >> /var/backups/ogserc/prune-analytics.log 2>&1') | crontab -
/opt/ogserc/deploy/prune-analytics.sh --dry-run
```
Each table should report `0 rows … deleted` until November 2028, and the last line reads `prune ok (ROLLBACK)`. A `WARNING … skipped` line means a Umami upgrade changed a table: review the list in the script.

**Audit log retention (D-083).** Once Step 3 is deployed, `deploy/prune-audit.sh` runs once a month: it blanks the internet address and browser of audit log entries older than 90 days and deletes entries older than 2 years. Change the periods with `AUDIT_IP_RETENTION_DAYS` and `AUDIT_RETENTION_DAYS` in `.env` (whole numbers of days; the address period cannot be longer than the entry period). Install it once, as `deploy`, after the first deploy that includes Step 3, and check it with a dry run:
```sh
(crontab -l 2>/dev/null; echo '45 3 1 * * /opt/ogserc/deploy/prune-audit.sh >> /var/backups/ogserc/prune-audit.log 2>&1') | crontab -
/opt/ogserc/deploy/prune-audit.sh --dry-run
```
It prints `UPDATE 0` and `DELETE 0` until entries are old enough, and the last line ends `(ROLLBACK)`.

**Scheduled publishing (D-090).** Staff can schedule an item to be published or unpublished later (the arrow beside *Publish*). Only publishers and administrators can, and the change is made in their name. `deploy/run-jobs.sh` carries out what is due, every 5 minutes, so a scheduled item goes live up to 5 minutes after its time. It needs `JOBS_RUN_SECRET` in `.env` (`openssl rand -hex 32`). Install it once, as `deploy`, after the first deploy that includes the Documents collection (Step 4, slice 2, D-091; before that the job runner does not exist and the script would log an error every 5 minutes):
```sh
(crontab -l 2>/dev/null; echo '*/5 * * * * /opt/ogserc/deploy/run-jobs.sh >> /var/backups/ogserc/run-jobs.log 2>&1') | crontab -
/opt/ogserc/deploy/run-jobs.sh && echo 'jobs ok'
```
It prints only `jobs ok`. The log grows only when something is wrong: `answered 401` means `JOBS_RUN_SECRET` in `.env` differs from the one the app started with (recreate the app: `docker compose -f docker-compose.prod.yml up -d app`); `could not be reached` means the app is down. A scheduled publish by someone who has since lost the publisher role is refused and the item stays as it was; schedule it again as a publisher.

**Search index (D-120).** The site search reads a table of published content that the site keeps up to date by itself when staff publish, unpublish or delete. The deploy that creates it queues a "Rebuild the search index" job, which `run-jobs.sh` runs within 5 minutes. If search ever misses published content (for example after restoring an older database), queue the rebuild again, as `deploy`, and it runs at the next `run-jobs.sh`:
```sh
cd /opt/ogserc && docker compose -f docker-compose.prod.yml exec -T db psql -U ogserc -d ogserc -c "INSERT INTO payload_jobs (input, task_slug, queue) VALUES ('{}', 'rebuildSearchIndex', 'default');"
```
It prints `INSERT 0 1`.

**Text of uploaded PDFs (D-122).** A PDF's words are read when it is uploaded and searched with the published items that use it. In the admin panel, *Document files* shows each file's *Searchable text*: "No text: scanned" means the PDF is a scan the search cannot read; ask for a PDF saved from the original (Word or similar) and replace the file. The deploy that adds this queues a "Read the text of uploaded PDFs" job for the files already uploaded. To check it has run (once it has, no row has an empty status):
```sh
cd /opt/ogserc && docker compose -f docker-compose.prod.yml exec -T db psql -U ogserc -d ogserc -c "SELECT text_status, count(*) FROM document_files GROUP BY 1;"
```

**Reading the audit log.** In the admin panel, administrators open *Audit log* to see sign-ins, failed and refused sign-ins, locks and unlocks, password resets and changes, account and role changes, image and document-file uploads, changes and deletions, and content created, saved as a draft, published, unpublished or deleted (with the names of the fields that changed), newest first, with search by email, file name or title. Autosaves are not listed one by one; each item's *Versions* tab keeps them. Entries cannot be edited or deleted. Things to look out for: many `Sign-in failed` or `Sign-in refused: too many attempts` entries for one account or address, `Account locked` for an account whose owner did not report trouble, and role changes or password resets nobody expected.

Restore a dump into the running database (this replaces its contents):
```sh
cd /opt/ogserc
docker compose -f docker-compose.prod.yml stop app
docker compose -f docker-compose.prod.yml exec -T db pg_restore -U ogserc -d ogserc --clean --if-exists < /var/backups/ogserc/ogserc-YYYYMMDDTHHMMSSZ.dump
docker compose -f docker-compose.prod.yml start app
```

## 7. Moving to another host

1. **Deploy the code** to the new host (Docker image or Node.js build).
2. **Set environment variables** there (Section 1). Use a new `PAYLOAD_SECRET` only if you accept that everyone will be logged out.
3. **Restore the database dump:**
   ```sh
   pg_dump --format=custom --no-owner --no-acl "$OLD_DATABASE_URL" > ogserc.dump
   pg_restore --no-owner --no-acl --dbname "$NEW_DATABASE_URL" ogserc.dump
   ```
4. **Copy storage files** from the old S3-compatible bucket to the new one *(commands added in step 4)*.
5. **Update DNS** to point at the new host, and confirm HTTPS works.
6. Run `pnpm migrate:status` against the new database to confirm it is up to date, then `pnpm db:verify` (read-only role, Section 3) to confirm every table and migration record is there. The server's startup check repeats this when it starts.

## 8. Monitoring and incident response

**Visitor statistics (D-077):** the Umami dashboard at `https://stats.<domain>` shows visitors, pages, referring sites, devices, countries and site searches. Staff who only need to read can be sent a share link (Website settings, Share URL) instead of an account.

**Uptime:** UptimeRobot checks the site every 5 minutes and sends an email and a phone-app alert when a check fails. It runs three monitors:
- **`OGSERC website`:** a keyword check on the homepage for "Ogun State Electricity Regulatory Commission", so it also catches a broken page that still loads.
- **`OGSERC contact page`:** this page is rendered on each request, so it proves the app is running.
- **`OGSERC statistics`:** the Umami dashboard.

When an alert arrives, run `docker compose -f docker-compose.prod.yml ps` and `logs --tail 100 app caddy` on the server (Section 5).

**Disk and backup alerts (D-079):** Healthchecks.io alerts by email and phone app if the disk reaches 80%, if a nightly backup fails, or if either check stops reporting.
1. **Create the account:** a free Healthchecks.io account with the shared OGSERC IT mailbox, with two-factor sign-in on.
2. **Add two checks** (*Add Check*):
   - `OGSERC disk space`: Period 30 minutes, Grace 1 hour;
   - `OGSERC nightly backup`: Period 1 day, Grace 3 hours.
3. **Store the ping URLs:** copy each check's ping URL into the server's `.env`, as `deploy` in `/opt/ogserc`. Use `vi .env` rather than `echo`, so the URL does not land in the shell history:
   ```
   HC_DISK_PING_URL=https://hc-ping.com/…
   HC_BACKUP_PING_URL=https://hc-ping.com/…
   ```
4. **Schedule the disk check and test it:**
   ```sh
   (crontab -l 2>/dev/null | grep -v check-disk; echo '*/30 * * * * /opt/ogserc/deploy/check-disk.sh > /dev/null 2>&1') | crontab -
   /opt/ogserc/deploy/check-disk.sh           # "disk N% (limit 80%)"; the check turns green
   ```
5. **If an alert arrives:**
   - **Disk:** run `df -h` and `docker system df`. `docker image prune -f` and `docker builder prune -f` usually free the most; old dumps in `/var/backups/ogserc` are the next place to look.
   - **Backup:** read `/var/backups/ogserc/backup.log`.

**Error and sign-in alerts (D-152):** a third Healthchecks.io check, fed every 15 minutes by `deploy/check-alerts.sh`. Over the last hour it counts server errors (HTTP 5xx) in Caddy's visit log, and failed staff sign-ins (wrong passwords, refused two-factor codes, attempts stopped by the rate limit) and locked accounts in the audit log. It sends `/fail` at **20 server errors**, **10 failed sign-ins** or **any locked account**, and Healthchecks.io emails and alerts the phone app. The ping carries counts only, never names or addresses. Set up once, as `deploy` in `/opt/ogserc`:
1. In Healthchecks.io, *Add Check*: `OGSERC errors and sign-ins`, Period 15 minutes, Grace 30 minutes.
2. Add its ping URL to `.env` with `vi .env`: `HC_ALERTS_PING_URL=https://hc-ping.com/…`
3. Schedule it and run it once:
   ```sh
   (crontab -l 2>/dev/null | grep -v check-alerts; echo '*/15 * * * * /opt/ogserc/deploy/check-alerts.sh > /dev/null 2>&1') | crontab -
   /opt/ogserc/deploy/check-alerts.sh          # "last 60 min: 0 server errors (limit 20), ..."; the check turns green
   ```
4. **If it alerts**, the last ping's body in Healthchecks.io says which count was high:
   - **Server errors:** `docker compose -f docker-compose.prod.yml logs --since 1h app` shows the app's error lines; check the uptime monitors too. If a deploy started it, go back to the previous commit and deploy (Section 5).
   - **Failed sign-ins or a locked account:** in the admin panel, *Audit log*, filter by *Sign-in failed* and *Account locked* to see which accounts and from which addresses. A staff member who forgot their password: `pnpm auth:unlock` (Section 4.1). Many accounts or unknown names: someone is guessing, and the rate limits already slow them (D-081). If a password may be known to someone else, follow Section 8.1.
   - The check turns green again by itself after an hour without trouble.

**Server log report (D-079):** each night `deploy/log-report.sh` turns Caddy's visit log for the last 14 days into one GoAccess page. It shows file and PDF downloads, crawlers (Googlebot included), 404s and other errors, suspicious requests and bandwidth: everything the visitor statistics cannot see.
- **Install once**, as `deploy`:
  ```sh
  (crontab -l 2>/dev/null | grep -v log-report; echo '40 2 * * * /opt/ogserc/deploy/log-report.sh >> /var/backups/ogserc/log-report.log 2>&1') | crontab -
  /opt/ogserc/deploy/log-report.sh           # "report ok: /var/backups/ogserc/reports/report.html"
  ```
- **View it** from your own computer (Windows PowerShell), using the same SSH key as for deploys:
  ```
  scp deploy@ogserc.org.ng:/var/backups/ogserc/reports/report.html $env:USERPROFILE\Downloads\ogserc-server-log.html
  start $env:USERPROFILE\Downloads\ogserc-server-log.html
  ```
- **Delete the downloaded copy afterwards.** It contains visitors' IP addresses, which the server keeps for only 14 days.

**Content Security Policy reports (D-149):** browsers report anything the policy blocks, and the app writes each one to its log as a line starting `[csp-report]`. No visitor address is logged.
On the server, as `deploy` in `/opt/ogserc`:
```sh
docker compose -f docker-compose.prod.yml logs --since 168h app | grep '\[csp-report\]' | sort | uniq -c | sort -rn | head -30
```
- **Nothing printed:** nothing was blocked in the last week (168 hours), or since the app was last deployed.
- **Further back:** each deploy clears the app's log. Caddy's visit log counts the reports of the last 14 days (not what was
  blocked). Match the `uri`, as below: every page's headers also name the address.
  ```sh
  docker compose -f docker-compose.prod.yml exec -T caddy sh -c 'for f in /var/log/caddy/access*; do case $f in *.gz) zcat $f;; *) cat $f;; esac; done' < /dev/null | grep -c '"uri":"/api/csp-report'
  ```
- **Lines printed:** each shows the rule (`directive`), what was stopped (`blocked`) and the page. Send them to the
  developer. Browser extensions cause some reports (`blocked` starting `chrome-extension:` or `moz-extension:`, or
  scripts from sites the pages never use); those are not the site's problem.
- **If an enforced policy breaks a page:** revert the PR that set `CSP_ENFORCED` to true and deploy (Section 5); the
  policy goes back to Report-Only.

**Search engines (D-078):** the site publishes `/robots.txt` and `/sitemap.xml`. Set up once after the first deploy that has them:
1. **Google Search Console** (search.google.com/search-console), signed in with an account OGSERC controls:
   - Add a **Domain** property for the domain.
   - Add the `TXT` record Google shows at the DNS provider. Change no other records.
   - Click Verify. Verification can take up to a day.
   - Then go to *Sitemaps* and submit `sitemap.xml`.
2. **Bing Webmaster Tools** (bing.com/webmasters): choose *Import from Google Search Console*. Bing also serves DuckDuckGo and Yahoo.
3. **Check monthly:** use Search Console's *Pages* report for pages Google could not index, and its *Performance* report for the search words people use. These complement the visitor statistics.

### 8.1 Incident response (NFR-SEC-17)

For anything that may harm the site, its data or its visitors: the site defaced or showing wrong regulatory content, a leaked password or key, a staff account used by someone else, a lost laptop or phone with access, or personal data exposed.

**Roles** (OGSERC to name them, SRS open item 21; keep them current):

| Role | Who | Deputy |
|---|---|---|
| Incident decision-maker: decides to take the site offline and what to tell the public | `<name, title>` | `<name>` |
| Security contact: receives reports (`/.well-known/security.txt`, D-151) and coordinates | `<name>` | `<name>` |
| Technical lead: runs the server steps below | `<name>` | `<name>` |
| Data protection lead: decides, with legal advice, whether to notify the regulator and affected people | `<name>` | `<name>` |

**1. Tell people.** Whoever notices tells the security contact and the technical lead at once, by phone, not only by email. Write down the time and what was seen. Do not delete evidence (server logs, the audit log, the wrong content): it shows what happened.

**2. Contain.** The technical lead, with the decision-maker's agreement where time allows:
- **Wrong or defaced content:** unpublish it in the admin panel, or restore an earlier version (*Versions*). The audit log shows who changed it.
- **A staff account misused:** an administrator removes its roles or deletes it; `pnpm auth:reset-2fa` resets its two-factor sign-in (Section 4). Changing `PAYLOAD_SECRET` signs everyone out (step 3).
- **Take the site offline:** as `deploy` in `/opt/ogserc`, `docker compose -f docker-compose.prod.yml stop app`. Visitors then see "The OGSERC website is temporarily unavailable" from Caddy (D-152). Bring it back with `docker compose -f docker-compose.prod.yml up -d app`.
- **The server itself is suspect:** take the site offline as above, leave the server running for evidence, and rebuild on a new server from the backups (Section 6, "After losing the server").

**3. Change secrets** that someone else may know. On the server, edit `.env` with `vi`, run `docker compose -f docker-compose.prod.yml up -d`, check the site, and store each new value in the password manager.

| Secret | What changing it does |
|---|---|
| `PAYLOAD_SECRET` | Signs every staff member out. |
| `POSTGRES_PASSWORD` | Change the database user's password first (`ALTER USER ogserc PASSWORD …` in `psql` inside the `db` container), then `.env`. |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | A new Backblaze application key for the site files bucket; delete the old key. |
| `OFFSITE_*` keys | A new Backblaze key for the backup bucket. `OFFSITE_PASSWORD` itself only if it leaked (add the new one with restic's `key add` first). |
| `JOBS_RUN_SECRET` | Scheduled publishing uses the new value at its next run. |
| `UMAMI_APP_SECRET` | Signs statistics dashboard users out. |
| `HC_*_PING_URL` | In Healthchecks.io, the check's settings, *Change ping URL*. |
| Staff passwords | Each person changes their own; an administrator resets two-factor sign-in where a phone was lost. |
| SSH keys, the GitHub deploy key | Remove the old public key from the `deploy` user's `authorized_keys` and from the repository's *Deploy keys*; add a new one. |

**4. Notify.** If personal data may have been exposed (staff accounts, contact messages, the audit log's addresses), the data protection lead decides with OGSERC's legal advisers whether, when and how the Nigeria Data Protection Commission and the affected people must be told under the Nigeria Data Protection Act 2023. `<OGSERC's legal advisers to record the notification duties and deadlines here.>` Public statements come from the decision-maker only.

**5. Recover and learn.** Bring the site back, check it (Section 5), and confirm every alert is green. Within two weeks, add a short note to `docs/DECISIONS.md`, with no personal data and no secrets: what happened, how it was found, and what changed so it does not happen again.

## 9. Account access and recovery

Required by SRS Section 2.2 and NFR-HOST-01. The accounts behind the site may be held under whichever accounts the developer and OGSERC choose. This section records, for each one, who can administer it and how to recover or move it, so the site never depends on a single person being available.

**Never write passwords, keys, recovery codes, or connection strings in this file or anywhere in the repository.** Keep them in a password manager. This file only says *where* they are kept. Keep the names of administrators current; replace each `<placeholder>` when the account is set up.

### 9.1 Rules for every account

- Two-factor authentication is on (NFR-SEC-14). Recovery codes are stored in the password manager, not on the same phone as the authenticator app.
- Where practical, at least two trusted people can administer the account (NFR-HOST-01). Each uses their own login; no shared logins (NFR-SEC-03).
- The account's recovery email address is one that more than one person can read, or is listed below with who controls it.
- When someone leaves, remove their access the same week (NFR-SEC-04) and rotate any keys they could see.
- Review this section every three months and after any change of administrator. Last reviewed: `<date>` by `<name>`.

### 9.2 Account register

| Account | Used for | Provider | Account holder | Administrators | Credentials stored in | Status |
|---|---|---|---|---|---|---|
| GitHub | Source code, CI, Dependabot | GitHub | `Ogserc-ICT` organisation (public repository, D-099) | `<name>`, `<name>` | `<password manager / vault>` | Active |
| Hosting | Runs the website, its database and Umami (D-054) | Truehost VPS (AlmaLinux 8.10, 2 vCPU, 4 GB) | `<Truehost client account>`; on the server, user `deploy` with SSH keys | `<name>`, `<name>` | `<password manager / vault>` | Active since 2026-10-28; staying at launch (D-082) |
| Database | Production: PostgreSQL 17 in Docker on the VPS. Development and tests: a hosted Neon project | VPS; Neon | Production: the server's `.env`; Neon: `<account / project name>` | `<name>`, `<name>` | `<password manager / vault>` | Active |
| Domain registrar | Domain name registration | `<registrar>` | `<account>` | `<name>`, `<name>` | `<password manager / vault>` | `<domain to be confirmed>` |
| DNS / CDN / WAF | DNS records: the site's A records point at the VPS, mail at Microsoft 365. No CDN or WAF yet (decide after launch, Section 9.4); Turnstile not used (D-059) | `<DNS provider>` | `<account>` | `<name>`, `<name>` | `<password manager / vault>` | Active |
| File storage | Uploaded images and documents (D-086) | Backblaze B2 (EU Central), same account as backups | `<shared OGSERC IT mailbox>`, bucket `<name>`, key `ogserc-vps-site-files` (that bucket only, Read and Write) | `<name>`, `<name>` | `<password manager / vault>` | Active |
| Backup storage | Encrypted off-server backup copies (D-080) | Backblaze B2 (EU Central) | `<shared OGSERC IT mailbox>`, bucket `ogserc-backups-k7qm`, key `ogserc-vps-backup` (that bucket only, Read and Write) | `<name>`, `<name>` | `<password manager / vault>`, with `OFFSITE_PASSWORD` | Active since 2026-11-19; restore test passed 2026-11-19, next due 2027-02 |
| Email sending | Contact form messages to OGSERC's inbox (Step 13 slice 3; Microsoft 365 chosen by the owner, 2026-12-17) | Microsoft 365 (Graph, D-156) | `<sending mailbox>`; key expires `<date>` | `<name>`, `<name>` | `<password manager / vault>` | Built; on once Section 9.5 is done |
| Receiving mailbox | OGSERC inbox for contact form messages | `<provider>` | `<OGSERC mailbox address>` | `<name>` | Held by OGSERC | Step 5 |
| Uptime monitoring | Alerts on downtime | UptimeRobot (free plan) | `<shared OGSERC IT mailbox>` | `<name>`, `<name>` | `<password manager / vault>` | Active |
| Search engine consoles | Indexing reports, sitemap, search words (D-078) | Google Search Console, Bing Webmaster Tools | `<account>` | `<name>`, `<name>` | `<password manager / vault>` | Active |
| Disk, backup, error and sign-in alerts | Disk space and nightly backup (D-079); server errors and failed sign-ins (D-152) | Healthchecks.io (free plan) | `<shared OGSERC IT mailbox>` | `<name>`, `<name>` | `<password manager / vault>` | Disk and backup active; errors and sign-ins from Step 13 |
| Analytics | Privacy-friendly site analytics (FR-WEB-07) | Umami, self-hosted on the VPS (D-077) | `stats.<domain>` (named accounts, two-factor sign-in) | `<name>`, `<name>` | `<password manager / vault>` | Active since 2026-11-18 |
| Payment provider | Licence and application fees | `<to be agreed with OGSERC>` | — | — | — | Phase 3 only; do not create before then |

### 9.3 How to recover or move each account

**General recovery**, if an administrator loses access: another administrator signs in and restores access, or resets that person's second factor. If nobody can sign in, use the stored recovery codes. As a last resort, use the provider's account-recovery process, which normally asks for proof of ownership (the recovery email, billing details, or domain DNS control). Do this before the account is needed in an emergency, not during one.

**GitHub**
- Recover: sign in with recovery codes, or use GitHub's account recovery from the sign-in page.
- Move: Settings → General → Danger Zone → *Transfer ownership* to another user or organisation. Issues, pull requests, and history move with it. Afterwards, update `.github/CODEOWNERS`, redo the GitHub settings in Section 2.5, point the server's copy at the new address (`git remote set-url origin` in `/opt/ogserc`; the read-only deploy key moves with the repository), and run `pnpm hooks:install` in any new clone (Section 2.2).

**Hosting**
- Recover: through another member of the hosting team or project, or the provider's recovery process.
- Move: follow Section 7. Set the environment variables (Section 1) on the new host, deploy, test, then switch DNS. On Vercel, a project can also be transferred between teams in its settings.

**Database**
- Recover: through another project member, or the provider's recovery process. The data itself is protected by the backups in Section 6.
- Move: `pg_dump` from the old database and `pg_restore` into the new one (Section 7, step 3), update `DATABASE_URL`, then check with `pnpm migrate:status`. Give the app's database user only the permissions it needs (NFR-SEC-13).

**Domain registrar**
- Recover: through the registrar's account recovery. Keep the registrant contact details current, because recovery often depends on them.
- Move: export the DNS records first. Then remove the registrar lock, get the transfer (EPP/auth) code, start the transfer at the new registrar, and turn the lock back on. Domain transfers can take several days; do not schedule one close to a launch. Re-check DNSSEC afterwards.

**DNS / CDN / WAF**
- Recover: through another account member, or the provider's recovery process.
- Move: export all DNS records (including SPF, DKIM, DMARC), recreate them at the new provider, then change the domain's nameservers at the registrar. Turnstile keys are tied to the account: create new ones and update `TURNSTILE_*`.

**File storage**
- Recover: through another account member, or the provider's recovery process.
- Move: create the new bucket, copy all objects across with the provider's sync tool or any S3-compatible copy tool (for example `rclone sync`), update the five `S3_*` variables, redeploy, then check that images and documents still show on the site.

**Backup storage (Backblaze B2)**
- Recover: through another account member, or Backblaze's recovery process. The copies themselves open only with `OFFSITE_PASSWORD`, so losing the account does not expose them, but losing the password makes them unusable.
- Move: create a bucket and key at the new S3-compatible provider, run `./deploy/offsite-backup.sh init` with the new `OFFSITE_REPOSITORY` and keys, and keep the old account until the new one holds 3 months of copies.

**Email sending**
- Microsoft 365 through Microsoft Graph (D-156). Set-up, key renewal and faults: Section 9.5. To move to another provider, replace `src/lib/email/graph.ts`. Record the sending mailbox in the register, and keep the domain's SPF, DKIM and DMARC records current (NFR-SEC-15, Section 9.4).

**Receiving mailbox**
- Held by OGSERC on Microsoft 365. The contact form sends to the contact email in Site settings, and its `mailto:` link names it (D-059, D-156); to change it, edit it there and send a test message.

**Error and uptime monitoring / Analytics / Disk and backup alerts**
- Recover: through another account member, or the provider's recovery process.
- Move: create the new account and replace the site key or snippet configuration. Historic data usually stays with the old provider; export it first if it is needed. For Healthchecks.io, create the three checks again and replace `HC_DISK_PING_URL`, `HC_BACKUP_PING_URL` and `HC_ALERTS_PING_URL` in the server's `.env`. Healthchecks.io is open source, so it can also be self-hosted.

**Payment provider (Phase 3)**
- Not set up in Phase 1. When it is, add its recovery and move steps here, including how webhook signing secrets are rotated (NFR-SEC-21).

### 9.4 Spend limits and domain security (NFR-HOST-02, NFR-HOST-03, NFR-SEC-14, NFR-SEC-15)

Check once before launch, then every three months with the rest of Section 9. Tick and date each line.

- [ ] **Monthly budget approved by OGSERC** (NFR-HOST-02): `<amount>`, approved by `<name>` on `<date>`. Today's costs: the Truehost VPS (a fixed monthly price, `<amount>`) and the domain (yearly). Backblaze B2 (free up to 10 GB; the site uses megabytes), UptimeRobot, Healthchecks.io and GitHub Actions (free while the repository is public, D-099) cost nothing.
- [ ] **Backblaze caps** (NFR-HOST-03): in *Caps & Alerts*, set the daily storage, download and transaction caps to `$0.10` or less, with an email alert at 75%. The site is far inside the free allowance, so reaching a cap means something is wrong.
- [ ] **No card-billed usage anywhere else:** Truehost is a fixed price. If a payment card is on file with any provider, note which and its alert settings here.
- [ ] **Registrar lock** on the domain, and two-factor sign-in on the registrar account (NFR-SEC-14).
- [ ] **Two-factor sign-in** on Truehost's client area, Backblaze, GitHub, UptimeRobot, Healthchecks.io and the DNS provider, with recovery codes in the password manager (Section 9.1).
- [ ] **DNSSEC** on at the registrar if it offers it for the domain; if not, write "not offered" and the date.
- [ ] **Email authentication** (NFR-SEC-15): SPF (`v=spf1 include:spf.protection.outlook.com -all`) and DMARC (`p=quarantine`) are published (checked 2026-12-17). The two DKIM records (`selector1._domainkey`, `selector2._domainkey`) are published (checked 2026-12-27). Still to confirm: signing is on in Microsoft 365 Defender (*Email authentication settings*, *DKIM*), and a test email to Gmail shows `DKIM: 'PASS' with domain ogserc.org.ng` under *Show original*.
- [ ] **CDN or WAF** in front of the site (NFR-SEC-14, for example Cloudflare's free plan): decided `<yes or no, date>`. It changes DNS and HTTPS, so not in the launch week.

### 9.5 Contact form email through Microsoft 365 (D-156)

**Set-up (a Microsoft 365 administrator, once)**

1. **Sending mailbox:** in the Microsoft 365 admin center, create a shared mailbox, for example `website@ogserc.org.ng`.
2. **App registration:** in the Microsoft Entra admin center (`https://entra.microsoft.com`), *App registrations*, *New registration*. Name `OGSERC website contact form`, this organisation only, no redirect address. Note the *Directory (tenant) ID* and *Application (client) ID*.
3. **Key:** in that app, *Certificates & secrets*, *New client secret*. Choose an expiry, copy the **Value** (shown once) into the password manager, and put a reminder in two people's calendars a month before it expires.
4. **Do not add the `Mail.Send` permission in Entra.** It would let the site send as every mailbox. Step 5 allows one mailbox only.
5. **Allow the one mailbox:** in *Enterprise applications*, open the same app and copy its **Object ID** (not the one under *App registrations*, which is different). Then in PowerShell with the Exchange Online module:

```powershell
Connect-ExchangeOnline
New-ServicePrincipal -AppId <application-id> -ObjectId <object-id> -DisplayName "OGSERC website contact form"
New-ManagementScope -Name "Website mailbox only" -RecipientRestrictionFilter "PrimarySmtpAddress -eq 'website@ogserc.org.ng'"
New-ManagementRoleAssignment -Name "Website contact form send" -App <object-id> -Role "Application Mail.Send" -CustomResourceScope "Website mailbox only"
Test-ServicePrincipalAuthorization -Identity <object-id> -Resource website@ogserc.org.ng
Test-ServicePrincipalAuthorization -Identity <object-id> -Resource info@ogserc.org.ng
```

   The first test must show `InScope` **True** and the second **False**. Microsoft can take up to 2 hours to apply it.

**On the server** (as `deploy`): add `GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID` and `EMAIL_FROM` to `/opt/ogserc/.env`. Then enter the key without showing it. Run the first line on its own, paste the **Value** and press Enter:

```sh
read -rs KEY
```
```sh
cd /opt/ogserc
if [ "${#KEY}" -ge 30 ]; then sed -i '/^GRAPH_CLIENT_SECRET=/d' .env && printf "\nGRAPH_CLIENT_SECRET='%s'\n" "$KEY" >> .env && echo "saved, ${#KEY} characters"; else echo "NOT saved"; fi
unset KEY
docker compose -f docker-compose.prod.yml up -d --force-recreate app    # `restart` does not read .env again
```

Then send a test message from `/contact` and check that it arrives in the inbox and that *Reply* is addressed to the visitor.

**Renewing the key:** create a second client secret, replace `GRAPH_CLIENT_SECRET` with the commands above, send a test message, then delete the old secret in Entra.

**If messages stop:** visitors see "your message could not be sent" with an email link, so nothing is lost. The app's log has a `[contact-email]` line with the step and Microsoft's code, never the message:

| Log line says | Meaning |
|---|---|
| No line, and the form says it "cannot send messages yet" | The app is missing one of the four settings: check `.env`, then recreate the app as above. |
| `sign-in answered 400 (90002)` | `GRAPH_TENANT_ID` is wrong: copy the *Directory (tenant) ID* from the app's *Overview* page. |
| `sign-in answered 401 (7000222)` | The key has expired: renew it. |
| `sign-in answered 401 (7000215)` | The key is wrong (often the secret's ID was copied instead of its Value). |
| `sendMail answered 403` | The app may not send from `EMAIL_FROM`: check step 5, or wait for Microsoft to apply it. |
| `sendMail answered 404` | `EMAIL_FROM` is not a mailbox. |
| `could not be reached` | The server has no outbound HTTPS to `login.microsoftonline.com` or `graph.microsoft.com`, or Microsoft is down. If it comes and goes with `(ETIMEDOUT)`, connections are slow: check that the app still runs with the `NODE_OPTIONS` of the `Dockerfile` (D-159). |
| `the hourly limit for the whole site was reached` | More than 100 messages in an hour: probably spam. |

## 10. Planned upgrades

Dependabot is told to **ignore some major versions** on purpose (D-022 in `docs/DECISIONS.md`): TypeScript, ESLint, `@types/node`, and the Docker Node image. **Ignored majors never arrive as pull requests**, so nobody is reminded about them automatically. Review them on purpose:

- **every three months**, and
- **straight away** when a security notice (GitHub Dependabot alert, `pnpm audit`, or the project's own advisory) mentions one of them.

For each one, check whether the reason in D-022 still holds. For example: do Payload and Next.js now support the new TypeScript major? Do the Next.js lint plugins now support the new ESLint major? Is a newer Node version now the active LTS and supported by Payload and Next.js? If the reason has gone, upgrade in a dedicated pull request, run the full CI, and record it in `docs/DECISIONS.md`.

**Node.js upgrades must change everything in one pull request:**

- `.nvmrc` (used by CI and developers)
- both `FROM node:…-alpine` lines in the `Dockerfile`
- `@types/node` in `package.json` (to the same major)
- the `engines.node` range in `package.json`, if it needs to change
- `.github/workflows/ci.yml`, if anything there refers to a Node version

Never upgrade only one of these; production, CI, and development must run the same Node major.

**Umami** (D-077) is pinned in `docker-compose.prod.yml`, which Dependabot does not watch. At each review, and whenever the dashboard shows an update notice, read the [release notes](https://github.com/umami-software/umami/releases). Then change the tag and run `docker compose -f docker-compose.prod.yml up -d umami`. Apply security releases straight away. Back up first (Section 6), because upgrades can migrate its database. After an upgrade, run `deploy/prune-analytics.sh --dry-run` and check that it reports no `WARNING` lines.

Last review: `<date>` by `<name>`. Next review due: `<date + 3 months>`.

## 11. Placeholders to remove before launch

Build step 2 added temporary placeholders so OGSERC could review the design before real content existed. Step 13 (launch checklist) must confirm every item below is gone:

- [x] `src/lib/placeholder-content.ts` deleted; all homepage content comes from the CMS (done in step 4 slice 5b, D-096).
- [x] `src/lib/about/content.ts` deleted: the About OGSERC pages' text (About Us, History, Mission, Structure) is in the CMS, so staff can change it (step 5 slice 1, D-098).
- [ ] No text containing "OGSERC to supply" on any page (search the site and the database). `tests/e2e/seo.spec.ts` checks every sitemap page for it (D-151): run it against the live site before launch.
- [ ] The Consumer Complaint page (Pages entry `consumer-complaint`) checked against the approved Customer Service Standards and Protection Regulations and published, with its safety advice supplied (D-101). Until then `/consumer-complaint` says "This section is being prepared".
- [x] The `ink` colour set to `#483A16`, sampled from OGSERC's full logo lockup (D-033). Re-run the checks if OGSERC supplies an exact brand value.
- [x] Crest placeholder replaced with the Ogun State crest image (step 2b).
- [x] Hero photographs supplied (step 2b, D-037).
- [ ] `docs/ASSET-CREDITS.md` has no "TO CONFIRM" left: every image's source, licence and permission recorded (D-034).
- [x] Hero slide headlines and action wording: slide 1 is OGSERC's tagline; the slide 2 and 3 headlines were drafted for the owner (D-057). OGSERC to confirm them before launch.
- [x] The inline splash script runs under the Content Security Policy: it carries each page's nonce (D-038, D-149).
- [x] The Content Security Policy enforced, not Report-Only: `CSP_ENFORCED` true in `src/lib/security/csp.ts` (Section 8, D-149).
- [x] Contact section map added, loading from Google only on request (D-058). The Content Security Policy allows `frame-src https://www.google.com` (D-149).
- [x] `src/lib/documents/catalogue.ts` deleted: the four documents are in the Documents collection, their PDFs in object storage, and `public/documents/` gone; the old addresses redirect (step 6 slice 1, D-102).
- [x] `src/lib/forms/registration.ts` deleted: the registration forms in the Documents collection, the guide in Pages, and `public/forms/` gone; the old addresses redirect (step 6 slice 2, D-103).
- [x] The contact form sends email (D-156): live since 2026-12-31, test messages received (D-159).
- [x] `src/app/(frontend)/design-system/` (the review page) deleted (D-031; Step 13 slice 1, D-151).
- [x] No menu entry in `src/lib/navigation.ts` still has `ready: false`, and `/being-prepared` is removed or unused (D-027): Whistleblowing, Petitions and Hearings & Dispute Resolution are Pages-backed information pages, homepage slides 2 and 3 lead to their pages, and `/being-prepared` stays only as an unlinked fallback; a unit test keeps every menu link ready (D-151).
- [ ] The Whistleblowing, Petitions and Hearings & Dispute Resolution text supplied by OGSERC and published in Pages (D-151); until then each says "This section is being prepared".
- [x] `/.well-known/security.txt` published, with the contact email from Site settings (NFR-SEC-17, D-151). Replace that address with OGSERC's named security contact when there is one (SRS open item 21).
- [x] `deploy/Caddyfile` has no `PREVIEW ONLY` block left (D-054): `/admin` and `/api` reopened (done 2026-11-23, D-087); `X-Robots-Tag: noindex` removed (done 2026-11-18, D-078); the one-day HSTS replaced by two years for each address (D-162).
- [x] VPS backups copied off the server daily, and a restore tested (Section 6; first copy and restore test passed 2026-11-19). Rerun `deploy/test-restore.sh` before launch, and once Payload has created its tables so the site database check runs in full.
- [x] Privacy Policy section 7 covers cookies and visitor statistics: wording approved by the owner on 2026-11-18 (D-077). OGSERC's legal advisers to review it with the rest of the policy (D-074).
- [x] `stats.<domain>`'s one-day HSTS lengthened with the main site's (D-077, D-162).
- [x] The monthly `deploy/prune-analytics.sh` cron job installed on the VPS, and its dry run clean (Section 6; done 2026-11-18).
- [x] The monthly `deploy/prune-audit.sh` cron job installed on the VPS after the first deploy that includes Step 3, and its dry run clean (Section 6, D-083; done 2026-11-20).
- [ ] `IMAGE_PROCESSING=off` gone from the VPS's `.env` once its CPU shows `sse4_1` and `sse4_2` (D-056), then the setting, its CI job and `scripts/block-sharp-binaries.mjs` removed from the code, and D-055's `@img/sharp-wasm32` reconsidered.

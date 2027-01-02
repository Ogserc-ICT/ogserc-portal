# Technical decisions

Records major technical choices and the reasons for them (NFR-OPS-04). Newest entries go at the bottom. When a decision is reversed, add a new entry rather than editing the old one.

Each entry: **Decision**, **Why**, and where useful **Trade-off** and **Revisit when**.

---

## D-001 Core stack: Next.js, Payload CMS, PostgreSQL, Tailwind (2026-10-08)

**Decision:** Next.js (App Router, TypeScript strict) with Payload CMS running inside the same app, PostgreSQL through Payload's Postgres adapter, and Tailwind CSS.

**Why:** Specified in the SRS (Section 2.3) and CLAUDE.md. Payload running inside Next.js means one application to host and back up rather than a separate CMS server. All parts are open source and run on any Node.js host, which supports the no-lock-in rule.

## D-002 Versions: Next.js 16.4, Payload 3.90.2, all dependencies pinned exactly (2026-10-08)

**Decision:** Next.js 16.4.0 and Payload 3.90.2 (newest of each at scaffold time). Every dependency is pinned to an exact version (no `^` ranges), and `pnpm-lock.yaml` is committed.

**Why:** Payload 3.90.2 officially supports Next.js 16.3.3 and later 16.x. Exact pins mean every install (developer machine, CI, Docker) gets identical code; updates arrive as reviewable Dependabot pull requests instead of silently. All `payload` and `@payloadcms/*` packages must share one version, so Dependabot updates them as a group.

## D-003 Project scaffolded from Payload's official blank template (2026-10-08)

**Decision:** The project was created from Payload's `templates/blank` folder at tag `v3.90.2`, copied directly from Payload's GitHub repository, then switched from MongoDB to PostgreSQL by hand.

**Why:** The `create-payload-app` tool requires an interactive terminal and would not run in the automated environment. Its output is a copy of the same template folder plus the database swap, so the result is equivalent. Template parts we do not use were left out: Vitest (see D-006), the example custom route, editor settings, and `.npmrc` (`legacy-peer-deps=true`, which hides dependency conflicts).

## D-004 ESLint 9.39.5, not ESLint 10 (2026-10-08)

**Decision:** Pin ESLint to 9.39.5, the latest 9.x release.

**Why:** ESLint 10.12.0 was tried first. Lint ran and, on a probe file with deliberate accessibility, React, and Next.js violations, reported exactly the same problems as ESLint 9, so no rules were being skipped. However, three plugins that `eslint-config-next` uses do not declare ESLint 10 support, even in their latest releases:

| Plugin | Latest version | Supported ESLint |
|---|---|---|
| `eslint-plugin-jsx-a11y` (accessibility rules) | 6.10.2 | up to 9 |
| `eslint-plugin-react` | 7.37.5 | up to 9.7 |
| `eslint-plugin-import` | 2.32.0 | up to 9 |

Working today does not guarantee these unsupported plugin/ESLint pairings stay correct, and accessibility linting matters too much for WCAG 2.1 AA to run on an unsupported combination. With ESLint 9, `pnpm install` reports no peer-dependency warnings.

**Trade-off:** npm marks ESLint 9 as no longer supported. ESLint is a development tool only; it is not part of the website, so this carries no risk for site visitors.

**Revisit when:** those three plugins publish releases that declare ESLint 10 support (Dependabot will surface the updates).

## D-005 TypeScript 5.9.3, not 6 or 7 (2026-10-08)

**Decision:** TypeScript 5.9.3, the latest 5.x.

**Why:** TypeScript 6 and 7 are major releases (7 is a rewrite of the compiler). Payload and Next.js are tested against 5.x. Move up when both projects state support.

## D-006 Playwright only; no unit-test framework (2026-10-08)

**Decision:** Removed the template's Vitest setup. All automated tests are Playwright end-to-end tests, with `@axe-core/playwright` for accessibility checks.

**Why:** The stack specifies Playwright, and one test tool is simpler to maintain. The site is mostly content pages, which end-to-end tests cover well. axe is the standard engine for automated WCAG checks (NFR-OPS-02). Tests run at 360px (mobile first) and desktop widths.

**Revisit when:** we add logic that is easier to test in isolation (for example the tariff lookup calculation in step 7).

## D-007 GraphQL API disabled (2026-10-08)

**Decision:** Payload's GraphQL API and playground are switched off; the site uses Payload's local API (server-side) and REST API.

**Why:** Nothing needs GraphQL. Turning it off removes a public endpoint that would otherwise need its own access-control and rate-limit review.

## D-008 Database changes only through committed migration files (2026-10-08)

**Decision:** Payload's automatic schema "push" is turned off in every environment. Every schema change is a migration file in `src/migrations/`, created with `pnpm migrate:create <name>` and committed. In production, pending migrations run automatically when the server starts (Payload `prodMigrations`).

**Why:** CLAUDE.md requires schema changes in committed migrations. With push turned off, the development database always matches what production will get, and any host can rebuild the database from the repository. Running migrations at startup means a deploy cannot leave the code and database out of step.

**Trade-off:** after changing a collection, developers must run `pnpm migrate:create` and `pnpm migrate` before the change appears locally.

## D-009 Site URL read at run time (`SITE_URL`), not `NEXT_PUBLIC_SITE_URL` (2026-10-08)

**Decision:** The site's public address comes from `SITE_URL`.

**Why:** Next.js copies any `NEXT_PUBLIC_*` variable into the build itself, so the same build could not move to a different domain or host. A plain variable is read when the server starts, so one Docker image works anywhere (portability rule: no hard-coded domains).

## D-010 Standalone output only for the Docker build (2026-10-08)

**Decision:** The Dockerfile sets `NEXT_OUTPUT=standalone`, which makes Next.js produce a small self-contained server. Other builds (local, CI, Vercel) use the normal output and `next start`.

**Why:** Standalone output keeps the Docker image small, but `next start` does not support it. Switching it on only in Docker lets both paths work. CI builds the Docker image on every pull request, so the Docker path is checked even though it is not run day to day.

The Docker build uses placeholder `DATABASE_URL` and `PAYLOAD_SECRET` values so the configuration loads. These are not secrets and nothing connects to a database during the build. Real values are passed when the container starts. If a future page needs database content at build time, it must be rendered on demand instead.

## D-011 Security headers now; strict Content-Security-Policy in build step 12 (2026-10-08)

**Decision:** Every response carries Strict-Transport-Security, X-Content-Type-Options, X-Frame-Options (SAMEORIGIN), Referrer-Policy, and Permissions-Policy from step 1, and the `X-Powered-By` header is removed. A strict Content-Security-Policy (CSP) is a separate task in build step 12.

**Why:** These headers are simple and cannot break anything, so there is no reason to wait (NFR-SEC-05). A strict CSP lists exactly which scripts, styles, and connections the browser may load. Payload's admin panel, analytics, maps, and Turnstile all need specific allowances, so it can only be tuned and tested once those parts exist. Shipping it too early would either break the admin panel or be so loose it adds nothing. X-Frame-Options is SAMEORIGIN rather than DENY so Payload's live preview can show our own pages in a frame.

## D-012 Dependency audit fails CI on high and critical only (2026-10-08)

**Decision:** CI runs `pnpm audit --audit-level high`. Low and moderate findings do not block merging; Dependabot proposes their fixes.

**Why:** Blocking on every low-severity finding would stall work on issues that often have no fix yet. High and critical findings must be fixed or explicitly justified before merging (NFR-SEC-11).

At scaffold time:

- `sharp` was upgraded to 0.35.5 (fix for a high-severity image-library flaw).
- `undici` is forced to 7.29.1 with a pnpm override, because Payload 3.90.2 pins the vulnerable 7.29.0. **Remove the override** once a Payload release ships 7.29.1 or later.
- Advisory **GHSA-vfj7-8cjw-p6xm** (`braces`, stack exhaustion from deeply nested glob patterns) is ignored in `package.json` (`pnpm.auditConfig.ignoreGhsas`). No patched version exists. It is only reached through the ESLint tooling with patterns we write ourselves, never from the website or user input. **Remove the ignore** when a fix is released.

Update 2026-10-28, before the first deploy to the VPS:

- `next` and `eslint-config-next` upgraded to 16.4.3: 16.4.0 has two critical unauthenticated remote code execution flaws (image optimisation and `use cache`) and a high Server Action denial of service, all fixed in 16.4.1.
- The `undici` override moves to 7.30.1 (seven advisories in 7.29.x). Payload 3.92.1 ships 7.30.1, so **remove the override** when Payload is upgraded (Dependabot PR #17).
- `dompurify` is forced to 3.4.17 (Payload admin, through `monaco-editor`, which pins 3.4.15) and `zod` to 4.6.6 (ESLint plugin). Both are patch releases of the same minor. **Remove each override** when the package that pulls it in ships the fix.
- Advisory **GHSA-834v-8h66-3h79** (`happy-dom` ESM import alias, code execution) is ignored. The fix is in 21.0.4, a major version that `@lexical/headless` (`^20.9.0`) does not accept. The flaw needs JavaScript evaluation, which happy-dom 20 turns off by default (`enableJavaScriptEvaluation: false`), and Lexical creates its window with the defaults (`new Window()`). **Remove the ignore** when Lexical accepts happy-dom 21.

Update 2026-10-29, two advisories published overnight, both ignored because nothing in the site can reach them:

- **GHSA-c8p4-j97h-3vg8** (`happy-dom` server-side request forgery: `<iframe>` and `<link rel="stylesheet">` in parsed HTML are fetched by default). The fix is in happy-dom 21, which `@lexical/headless` does not accept. happy-dom is only loaded by `@lexical/headless/dom`, which neither Payload's Lexical package (no import of it in `@payloadcms/richtext-lexical/dist`) nor our code uses; the admin editor runs in the browser's own DOM. **Remove the ignore** with the one above. If we ever convert HTML to Lexical on the server, turn off `disableIframePageLoading` and `disableCSSFileLoading` or upgrade first.
- **GHSA-x8rm-f576-gq67** (`graphql-scalars` regular-expression denial of service in the `PhoneNumber` scalar), through `@payloadcms/graphql`, which pins 1.22.2; the fix is 2.0.1, a major version. GraphQL is turned off in our Payload config (`graphQL.disable`), and the VPS proxy closes `/api` too (D-054). **Remove the ignore** when Payload ships graphql-scalars 2.0.1 or later.

Update 2026-12-01, an advisory published overnight:

- **GHSA-ghv9-86vm-4v8m** (critical, `cross-spawn` command injection on Windows when spawning batch files), through ESLint, which accepts `^7.0.6`. It only affects development tools, not the site, but it fails the audit, so `cross-spawn` is forced to 7.1.2, a minor release in the same range. **Remove the override** when ESLint's lockfile resolution reaches 7.1.0 or later on its own.
- 2026-12-06: two new high advisories in Payload's dependencies fail the audit: **GHSA-37g9-w4hg-h9qr** (`ws` memory exhaustion via unbounded pongs, fixed in 8.23.0; through the rich-text editor) and **GHSA-hrxw-jjj6-2g2j** (`dompurify` SAFE_FOR_TEMPLATES bypass, fixed in 3.5.0; through the admin's code editor). `ws` is forced to 8.23.1 and the `dompurify` override moves from 3.4.17 to 3.5.1, both minor releases in the same major. **Remove each override** when Payload's own dependencies reach the fixed versions.
- 2026-12-31: new high advisories fail the audit: four denial-of-service flaws in `ws` (**GHSA-rx28-c24h-x234**, **GHSA-w7p6-25gg-jppr**, **GHSA-8862-65x6-997w**, **GHSA-25qv-j4h4-x525**, all fixed by 8.23.4) and one in `js-yaml` (**GHSA-2xrw-5p2q-h55j**, fixed in 4.3.3; through ESLint and Payload's type generator). The `ws` override moves from 8.23.1 to 8.23.4 and `js-yaml` is forced to 4.3.3, both patch releases. **Remove each override** when the packages that pull them in reach the fixed versions.

## D-013 File storage adapter added in build step 4 (2026-10-08)

**Decision:** The S3-compatible storage adapter is wired up with the Media collection in step 4. Step 1 only adds its variables to `.env.example`.

**Why:** It belongs with the collection that uses it. Until then, nothing is uploaded except test files in development.

## D-014 Payload telemetry disabled (2026-10-08)

**Decision:** `telemetry: false` in the Payload config, and `NEXT_TELEMETRY_DISABLED=1` in Docker.

**Why:** A government site should not send usage data to third parties it has not chosen.

## D-015 Keep Next.js's AGENTS.md; CLAUDE.md and the SRS take precedence (2026-10-08)

**Decision:** `AGENTS.md` stays committed. CLAUDE.md (Conventions) tells AI coding assistants to consult the Next.js docs bundled in `node_modules/next/dist/docs/` before writing Next.js code. If `AGENTS.md` ever conflicts with `CLAUDE.md` or `docs/SRS.md`, `CLAUDE.md` and the SRS take precedence.

**Why:** Next.js 16 writes `AGENTS.md` on every `pnpm dev` (`node_modules/next/dist/server/lib/generate-agent-files.js`). Leaving it uncommitted would leave the working tree permanently dirty, and deleting it is pointless because it comes back. Its advice is useful: Next.js 16 changed APIs that AI assistants may not know, and the bundled docs match the exact installed version. Because the file is generated by a third party and can change when Next.js is upgraded, the project's own rules must win in any conflict.

**Revisit when:** a Next.js upgrade changes the content of `AGENTS.md`. Review the diff in the Dependabot pull request before merging.

## D-016 Remove `baseUrl` from tsconfig.json (2026-10-08)

**Decision:** `compilerOptions.baseUrl` is removed from `tsconfig.json`. The `paths` aliases (`@/*` → `./src/*` and `@payload-config` → `./src/payload.config.ts`) stay. `ignoreDeprecations` is not used.

**Why:** TypeScript has deprecated `baseUrl`, and it stops working in TypeScript 7. Silencing the warning with `ignoreDeprecations` would only postpone the problem. Without `baseUrl`, TypeScript resolves `paths` entries relative to `tsconfig.json`, and ours already start with `./`, so they point to the same files as before. No import relied on `baseUrl` alone (for example `collections/Users` without a prefix).

**Checked:** with temporary probe imports through `@/*` in a public page and in the Payload config, `pnpm typecheck`, `pnpm lint`, `pnpm build` (Next.js/Turbopack), the Payload CLI (`migrate:status`, `generate:importmap`) and `pnpm test:e2e` all passed. The probe text appeared in the built page. Pointing the probe at a missing file made the typecheck fail, which shows the alias is really being resolved. The probes were then removed and the full suite passed again. The existing `@payload-config` imports in the admin and API routes resolve in the same build.

**Rule from now on:** import from `src/` with `@/…` (or a relative path), never with a bare folder name such as `collections/…`.

## D-017 Accounts and repository need not be in OGSERC's name (2026-10-08)

**Decision:** The SRS no longer requires hosting, domain, database, service accounts, or the code repository to be registered in OGSERC's name. They may be held under whichever accounts the developer and OGSERC choose, and the repository may be a private repository under the developer's own GitHub account. In place of ownership, the SRS now requires that account access and recovery steps be recorded in `docs/RUNBOOK.md`, and that more than one trusted person can administer each account where practical.

**Changed in `docs/SRS.md`:** Section 2.2 (constraints), NFR-SEC-14 (domain security: registrar lock and two-factor stay, the ownership clause is removed), NFR-OPS-01 (repository), NFR-HOST-01 (accounts), acceptance criteria 7 and 10, and open item 9.

**Why:** Project owner's decision (2026-10-08). The security controls that protect the accounts (two-factor authentication, registrar lock, DNSSEC, protected main branch, secret scanning) are unchanged; only the requirement about whose name the accounts are in was removed.

**Trade-off:** If accounts are held by one person, access depends on that person. The runbook must therefore record how to access, recover, and transfer each account, so the site can still be moved or maintained by someone else.

## D-018 Repository stays under the developer's account; account recovery documented (2026-10-09)

**Superseded by D-099 (2026-11-26).** **Decision:** Follows D-017. The repository stays under the `thekamiyeoladipo` GitHub account, which owns every file in `.github/CODEOWNERS`. The repository documentation no longer assumes it will move to an OGSERC organisation. `docs/RUNBOOK.md` gains Section 9, "Account access and recovery": an account register (GitHub, hosting, database, domain registrar, DNS/CDN, file storage, email sending, receiving mailbox, monitoring, analytics, and the payment provider for Phase 3), with placeholders for account holders, administrators, and where credentials are stored, plus recovery and move steps for each account. NFR-SEC-14 in the SRS is reworded for readability; its meaning is unchanged.

**Why:** Once ownership is no longer required (D-017), the SRS requires that access and recovery steps be recorded instead (Section 2.2, NFR-HOST-01, acceptance criterion 7). The register uses placeholders only: no passwords, keys, or recovery codes are kept in the repository (NFR-SEC-10).

**Consequence to check:** on a private repository under a personal account, GitHub branch protection and secret scanning may need a paid plan or add-on. RUNBOOK Section 2 asks for this to be confirmed. If either is unavailable, record the alternative here.

## D-019 Safeguards for a private repository on GitHub's free plan (2026-10-09)

**Decision:** No branch protection rule is created. On GitHub's free personal plan, branch protection is not enforced and secret scanning is not offered for private repositories. Instead:

1. **Rule:** nothing is pushed directly to `main`. Every change goes through a pull request and is merged only when all CI checks are green. This is documented in `docs/RUNBOOK.md` §2, the README, and the pull request template.
2. **Local pre-push hook:** `scripts/git-hooks/pre-push`, installed with `pnpm hooks:install` (sets `core.hooksPath`), refuses any push whose remote ref is `refs/heads/main`. That covers `git push origin main`, `git push origin HEAD:main`, and deleting `main`. Tested by feeding the hook simulated pushes (to a branch, to `main`, `HEAD:main`, deleting `main`, a branch called `main-fix`, a tag) and by `git push --dry-run` from a temporary branch: blocked for `main`, allowed for other branches, skipped with `--no-verify`.
3. **Claude Code project settings:** `.claude/settings.json` adds `permissions.deny` rules for `git push` commands aimed at `main` (`… main`, `… *:main`, `… *:refs/heads/main`, with or without trailing options), for both the Bash and PowerShell tools. Claude Code's documentation (code.claude.com/docs/en/permissions and /permission-modes, checked 2026-10-09) states that deny rules are checked before allow rules, block in every permission mode including `bypassPermissions`, and apply to each part of a compound command. Both forms were tested in this repository and refused. `.claude/settings.local.json` is ignored by git.
4. **Secret scanning in CI:** a `Secret scan (gitleaks)` job downloads the gitleaks CLI v8.30.1, checks its SHA-256 checksum, and scans the full commit history. It exits with code 1, failing the check, on any finding, and redacts secrets from the log. Locally, the same version found nothing in the repository's 15 commits, and caught both fake secrets planted in a throwaway test repository (exit code 1).

**Why:**

- **Layers:** the hook and the Claude Code rules stop mistakes before they reach GitHub; the green-check rule and the PR template cover merging, which neither of them can control.
- **The CLI, not the Action:** the gitleaks CLI is MIT-licensed and free for any use. The official `gitleaks/gitleaks-action` has used its own licence since v2: free for personal accounts, but it needs a licence key for organisation accounts. Running the CLI directly avoids that dependency and keeps working if the repository moves.
- **Pinned and checked:** pinning the version and checksum means CI runs exactly the binary that was reviewed.

**Limits:**

- **The hook:** it only runs where `pnpm hooks:install` has been run, and `git push --no-verify` skips it.
- **The Claude Code rules:** they match the command text. The documentation says they are not a security boundary; a form like `git -C . push origin main` is not matched, but the hook catches it.
- **Merging:** nothing technically stops a merge with failing checks. The person merging must wait for green.
- **Upgrades:** Dependabot does not update the pinned gitleaks version, so upgrade it by hand (RUNBOOK §2.4).

**SRS:** NFR-OPS-01 and NFR-SEC-10 are updated to allow these alternatives where the hosting plan lacks the feature.

**Revisit when:** the repository moves to a plan that enforces rulesets and offers secret scanning. Then add a `main` ruleset requiring all four checks, and turn on GitHub secret scanning with push protection. Keep the gitleaks job as a second check.

## D-020 Documentation matches the free-plan safeguards (2026-10-09)

**Decision:** Statements about protecting `main`, blocking merges, and secret scanning now describe what is actually in place (D-019).

- **SRS NFR-OPS-02:** "A failing check blocks merging" becomes "A failing check blocks merging where the hosting plan enforces it; otherwise merging only after every check is green is a documented rule."
- **CLAUDE.md, Workflow item 7:** now lists every CI check (lint, typecheck, dependency audit, build, Playwright with axe, secret scan, Docker build), and says GitHub does not enforce green checks on the current plan, so waiting for green is a rule to follow, not a setting.
- **RUNBOOK §9.3 (GitHub, Move):** no longer assumes rulesets and secret scanning exist. After a transfer: redo §2.5, run `pnpm hooks:install` in any new clone, and turn on rulesets and secret scanning only if the new plan supports them.

**Superseded statements:** older entries are not edited. Where they conflict with D-019, D-019 applies:

- **D-017:** its list of unchanged controls includes "protected main branch" and "secret scanning". On the current plan, these are the D-019 alternatives (rule, pre-push hook, Claude Code deny rules, green CI checks, and gitleaks in CI), not GitHub features.
- **D-018:** its "Consequence to check" is answered. The free plan offers neither feature for private repositories.

**Checked and already accurate:** README (Contributing), `.github/pull_request_template.md`, RUNBOOK §2, SRS NFR-OPS-01 and NFR-SEC-10, and the comments in `scripts/git-hooks/pre-push`.

**Why:** Documents that claim a protection exists when it does not invite people to rely on it, for example merging on the assumption that GitHub would have stopped a failing change.

## D-021 SRS wording matches the CI triggers and package manager (2026-10-09)

**Decision:** Two SRS requirements now describe the CI as it is configured in `.github/workflows/ci.yml`.

- **NFR-OPS-02:** "Automated checks run on every push" becomes "on every pull request and on every push to main". The workflow runs on `pull_request` and on `push` to `main` only. A push to a branch with no open pull request does not run CI.
- **NFR-SEC-11:** "`npm audit` in CI" becomes "`pnpm audit` in CI". The project uses pnpm (D-002), and CI runs `pnpm audit --audit-level high` (D-012).

**Checked:** README, `docs/RUNBOOK.md`, `CLAUDE.md`, and `.github/pull_request_template.md` contain neither inaccuracy, and no other npm, npx, or yarn commands appear in them. No changes were needed there.

**Why:** Keeps the requirements consistent with what the repository actually runs.

## D-022 Dependabot: weekly grouped updates, deliberately pinned majors ignored (2026-10-09)

**Decision:** Updates D-002 (exact pins, Dependabot pull requests) and D-012 (dependency audit). `.github/dependabot.yml` now:

- runs every **Monday** for npm, GitHub Actions, and Docker;
- puts all **minor and patch** npm updates (except Payload) into **one weekly pull request** (`minor-and-patch` group, `patterns: ['*']`);
- keeps every **Payload** update (`payload`, `@payloadcms/*`) in one `payload` group, so all Payload packages always move to the same version together;
- puts all **GitHub Actions** updates into one pull request;
- limits open pull requests to **5** for npm, **2** for GitHub Actions, and **2** for Docker;
- **ignores the major versions** listed below.

**Major versions deliberately ignored:**

| Dependency | Pinned at | Major ignored | Reason |
|---|---|---|---|
| `typescript` | 5.9.3 | 6, 7, ... | D-005: Payload and Next.js are tested against TypeScript 5.x; TypeScript 7 is a rewrite of the compiler. |
| `eslint` | 9.39.5 | 10, ... | D-004: `eslint-plugin-jsx-a11y`, `eslint-plugin-react` and `eslint-plugin-import` do not support ESLint 10, and the accessibility rules must run on a supported combination. |
| `@types/node` | 22.x | 23, ... | The type definitions must match the Node.js major we run (Node 22 in `.nvmrc`, CI, and the Dockerfile); newer types would let code use features that Node 22 does not have. |
| `node` Docker image | `22-alpine` | 23, ... | The Node major changes deliberately, together with `.nvmrc`, CI, and `@types/node` (see `docs/RUNBOOK.md` §10), so production never runs a different Node major from development and CI. |

**Why:** Seven separate pull requests arrived in the first week, including major upgrades that contradict D-004 and D-005. Grouping routine updates means one review and one CI run per week. Ignoring pinned majors stops Dependabot proposing upgrades that have already been decided against, while minor and patch fixes for the same packages still arrive.

**Trade-off:** ignored majors never arrive as pull requests, so they are easy to forget. `docs/RUNBOOK.md` §10 sets a review every three months, or sooner when a security notice mentions one of them.

**Not affected:** Dependabot *security* updates (turned on in GitHub settings, RUNBOOK §2.5) are separate from these version-update rules and still open pull requests when a vulnerability fix exists. Majors of packages that are not pinned (for example `cross-env`, `dotenv`) still arrive as individual pull requests within the limit.

**Checked:** the file parses as YAML and validates against the SchemaStore `dependabot-2.0` schema. A copy with a deliberately invalid value was rejected by the same check.

## D-023 Design tokens live only in `globals.css`; default palette off; lint blocks hex colours (2026-10-10)

**Decision:** The project uses Tailwind v4, which has no `tailwind.config` file. Its theme is the `@theme` block in `src/app/(frontend)/globals.css`, and that block is the one place colour values are defined. The theme starts with `--color-*: initial`, which removes Tailwind's default palette (red-500, blue-600 and so on), so only OGSERC colours exist as utilities. An ESLint `no-restricted-syntax` rule fails on any hex colour in a string, template or JSX text anywhere in `src/` (this also catches Tailwind arbitrary values such as `bg-[#fff]`).

**Why:** CLAUDE.md requires the palette to be defined once and never hard-coded elsewhere. Removing the default palette makes an off-brand colour impossible rather than merely discouraged. The lint rule was tested with a probe file: `bg-[#1D9D62]` and a template string containing `#fff` both failed, and `#main` (an anchor) passed.

## D-024 Palette roles and contrast checks; `ink` is a placeholder (2026-10-10)

**Decision:** The five logo colours from SRS 2.4 are used as follows. Derived tints are added only where needed, each with a checked purpose.

| Token | Value | Role |
|---|---|---|
| `green-900` | `#0D4126` | utility bar, hero, footer, focus ring on light backgrounds |
| `green-700` | `#1D7248` | links, menu bar, secondary buttons |
| `green-500` | `#1D9D62` | icons, borders, decoration |
| `green-300` | `#A5D07D` | highlights, badge borders |
| `gold-400` | `#FED009` | primary buttons, accents, underlines, focus ring on dark backgrounds |
| `ink` | `#4A3F2A` | **placeholder** olive-brown: body text, text on gold |
| `green-50`, `green-100` | `#EEF6EF`, `#DCEDDC` | section and hover backgrounds (derived) |
| `gold-500` | `#E6BC00` | primary button hover (derived) |
| `ink-muted` | `#5C5546` | secondary text (derived) |
| `line`, `line-strong` | `#C9D8CC`, `#7A8C7E` | decorative borders; form control borders (derived) |
| `danger` | `#B42318` | errors, revoked status (derived, not a brand colour) |

**Contrast checked** with the WCAG 2.1 formula (a script run during step 2), and again on the rendered pages by axe in the Playwright suite:

| Pair | Ratio | Result |
|---|---|---|
| ink on white / green-50 / gold | 10.3 / 9.4 / 7.0 | AA text |
| ink on gold-500 (hover) / green-300 | 5.7 / 5.9 | AA text |
| ink-muted on white / green-50 | 7.4 / 6.7 | AA text |
| green-700 on white / green-50 | 5.9 / 5.4 | AA text |
| green-900 on white; white on green-900 | 11.7 | AA text |
| white on green-700 | 5.9 | AA text |
| gold on green-900 | 7.9 | AA text |
| green-100 / green-50 on green-900 (hero, footer text) | 9.5 / higher | AA text |
| danger on white / green-50 | 6.6 / 6.0 | AA text |
| line-strong on white (input borders) | 3.6 | non-text 3:1 |
| green-500 on white | 3.5 | **large text and non-text only** |
| white on green-500 / ink on green-500 | 3.5 / 3.0 | **never text on green-500** (axe caught ink on green-500 on the first draft of `/design-system`) |
| gold or gold-500 on white | 1.5 / 1.8 | **never text, never a focus ring on white** |

**Placeholder:** SRS 2.4 says to sample the dark olive-brown from the full logo lockup with the commission's name. Only the wordmark was supplied (`public/brand/ogserc-logo.png`), and `docs/reference/` holds only benchmark screenshots, so there is nothing to sample. `#4A3F2A` is a stand-in, labelled in `globals.css` and on `/design-system`. When the lockup arrives, replace the value and re-run the checks (RUNBOOK §11).

## D-025 Typeface: Public Sans, self-hosted with `next/font` (2026-10-10)

**Decision:** Public Sans (variable, SIL Open Font License) is loaded with `next/font/google`, using the `latin`, `latin-ext` and `vietnamese` subsets and `display: swap`.

**Why:**

- **Purpose:** Public Sans was designed as a neutral, highly legible face for government websites.
- **Distinct from the benchmark:** it is a sans-serif, unlike the benchmark's serif, which keeps OGSERC's look its own.
- **Light:** one variable file covers every weight.
- **Private:** `next/font` downloads the font at build time and serves it from our own domain, so visitors' browsers never contact Google (no third-party requests; a simpler CSP in step 12).
- **Yoruba:** the `vietnamese` subset carries the dot-below letters used in Yoruba place names (ẹ, ọ, ṣ). This was checked in Next's font data, and the letters render on `/design-system` (Abẹokuta, Ijẹbu-Ode, Ṣagamu, Ọta).

**Trade-off:** the build needs internet access to fetch the font once. CI and Docker builds already have it. If an offline build is ever required, switch to `next/font/local` with the font files committed.

## D-026 Main menu: WAI-ARIA disclosure pattern in one small client component (2026-10-10)

**Decision:** `src/components/layout/MainNav.tsx` is the only client component in the layout. Each dropdown is a `<button aria-expanded aria-controls>` that shows or hides a list of ordinary links (the disclosure pattern), not an ARIA `menu`/`menuitem` widget.

- **Desktop (1024px and up):**
  - Enter, Space or a click toggles a dropdown, and only one is open at a time.
  - Escape closes it and returns focus to its button.
  - Tabbing out or clicking elsewhere closes it.
  - The 11-item Regulatory Instruments list shows as two columns that read downwards.
- **Below 1024px:**
  - A "Menu" button in the green bar expands the seven items inline, and each section is its own disclosure.
  - Escape closes the menu and returns focus to the Menu button.
  - The panel pushes the page down rather than covering it, so no scroll locking is needed.
  - The utility bar (Contact Us, Licences, FAQs, Search) stays visible at every width, because it fits at 360px.

**Why:** WAI-ARIA guidance recommends the disclosure pattern for site navigation. The `menu` role promises application-style arrow-key behaviour that screen-reader users do not expect on a website. Keeping everything else as server components keeps client JavaScript small for low-bandwidth users.

**Checked:** Playwright tests cover:

- each dropdown's link count against SRS §4
- opening with the keyboard, closing with Escape, and focus returning to the button
- closing on a click outside
- the mobile panel
- no horizontal overflow at 1024px, the narrowest desktop width (the first version overflowed by 66px, so padding was reduced)
- axe with menus open, at 360px and 1280px

## D-027 Unbuilt pages link to one shared `/being-prepared` page; the menu structure stays in code (2026-10-10)

**Decision:** `src/lib/navigation.ts` records every SRS §4 destination with its final, clean, lowercase URL (for example `/regulatory-instruments/rules-and-regulations`) and a `ready` flag. While `ready` is false, the link goes to `/being-prepared`, a single page that says "This section is being prepared" (with breadcrumbs, `noindex`). When a later build step creates a page, it sets `ready: true`. Search also links there until step 10; no search box is shown before search works.

**Why:** The person reviewing never meets a broken link, and no fake pages are created. URLs are decided once, now. The menu labels and structure are fixed by the SRS rather than being editable content, so they are kept in code. If OGSERC wants staff to edit the menu, a Payload global can replace this file in step 4.

## D-028 Homepage placeholder content in one file: a temporary exception (2026-10-10)

**Decision:** All sample text for the homepage, footer and contact details is in `src/lib/placeholder-content.ts`. Every string reads "[Sample …, OGSERC to supply]". The types roughly match the collections that step 4 will add.

**Why:** The design and homepage must be reviewed before collections exist (SRS 2.5, build order). This is a **temporary exception** to the rule that content is edited in the CMS and never hard-coded. Step 4 replaces the file with Payload queries and the seed script (FR-CMS-08), and the RUNBOOK §11 checklist confirms it is gone before launch. Nothing regulatory is invented. Notice categories are the SRS FR-NEWS-03 labels. The hero button wording ("How to make a complaint") is a proposal for OGSERC to confirm.

## D-029 Logo trimmed; crest slot; no hero photo or map yet; default 404 kept (2026-10-10)

**Decision:**

- **Logo:** the supplied wordmark has wide transparent margins (1920×1038). It was trimmed once with `sharp` (already a dependency) to `public/brand/ogserc-wordmark.png` (640×144). The original file is unchanged. The header shows it beside the commission's full name as live text, which stays sharp and is read by screen readers.
- **Crest:** a dashed, labelled placeholder slot (`CrestPlaceholder.tsx`) holds the crest's place until OGSERC supplies it.
- **Hero:** a green gradient with a faint gold bolt, and no photograph. No suitable photo exists, and the benchmark's images must not be used.
- **Contact map:** a labelled placeholder. Embedding Google Maps would add third-party scripts and cookies, affecting the cookie notice (FR-WEB-06) and the CSP (D-011). The map provider is decided with the Contact page in step 5.
- **404 page:** an unmatched URL still shows Next.js's default 404 page, which reveals no internals. Because the app has two root layouts (public site and Payload admin), a branded page for unmatched URLs needs Next's `global-not-found`, which is still experimental. Revisit in step 11.

## D-030 Latest Updates is a CSS scroll-snap row, not a carousel (2026-10-10)

**Decision:** The FR-WEB-02 "Latest Updates carousel" is a horizontal list with CSS scroll snapping: about one card visible on phones, two on tablets and three on desktops. There are no arrow buttons, no autoplay, and no JavaScript. The scroll area is a labelled, focusable region, so keyboard users can scroll it with the arrow keys (axe rule `scrollable-region-focusable`). A "View all news" link follows the heading.

**Why:** Project owner's instruction for step 2. It also avoids the known accessibility problems of carousels (moving content, hidden controls) and keeps the page light.

## D-031 `/design-system` review page (2026-10-10)

**Decision:** `/design-system` shows every colour (role and contrast), the type scale, buttons, focus states, badges (including document statuses), cards and form controls. It is not linked from the site, is marked `noindex, nofollow`, and is deleted before launch (RUNBOOK §11).

**Why:** SRS 2.5 asks OGSERC to approve the design system itself (colours, typography, spacing, buttons, cards, forms), not only the homepage. A live page shows real rendering and keyboard focus, which a static document cannot.

## D-032 Desktop menu labels wrap instead of overflowing; font fallback fix deferred to step 11 (2026-10-13)

**Problem:** In CI (Linux), the test "the menu bar fits at 1024px" failed every time: the page was 15px wider than the viewport. It passed on Windows. Findings:

- **The element:** the desktop main-menu list. Its seven items could not wrap (`whitespace-nowrap`), so the last item, "User Profile", was pushed past the right edge.
- **No headroom:** at 1024px, the labels took 1002px of the 1008px available with Public Sans on Windows, about 6px spare. Linux lays the same text out a few pixels wider, which was enough to overflow.
- **Hidden shrinking:** the chevrons could shrink as flex items, silently absorbing small overflows before the test noticed.
- **Not a scrollbar:** Playwright runs headless Chromium with `--hide-scrollbars` on every OS, and nothing in `src/` uses `100vw` or a full-bleed trick.

**Decision:** The bar no longer depends on exact font widths. In `MainNav.tsx`:

- **Items can wrap:** each desktop item can shrink (`min-w-0`), and its label may wrap onto two centred lines (`text-center leading-tight`, no `whitespace-nowrap`). Two lines fit inside the existing 48px bar, so the bar never becomes wider than the screen.
- **Chevrons:** a chevron cannot shrink. It now follows the last word of its label inline, so a wrapped label reads "Regulatory / Instruments ⌄" rather than leaving the arrow apart from the text.

**Tests:**

- **Existing test:** "fits at 1024px" keeps its assertion. On failure it now prints each element past the viewport edge (tag, classes, how far) and whether Public Sans was loaded.
- **New test:** "fits at 1024px even with a wide fallback font" blocks the web font, forces a deliberately wide font (Verdana or DejaVu Sans with extra letter spacing), and asserts three things:
  - no horizontal overflow
  - at least one label wraps, which proves the stress took effect
  - no label needs more than two lines
- **Checked against the old behaviour:** with the old no-wrap CSS injected, the new test failed with 183px of overflow, naming "User Profile".

**Trade-off:** near 1024px, or with a wide fallback font, the longer labels ("Regulatory Instruments", "Consumer Complaint") can show on two lines, so the bar can look slightly different from one device to another. It never breaks. Screenshots: `docs/design-review/header-1024.png` and `header-1024-wide-fallback.png`.

**Alternatives considered:**

- **Show the mobile menu up to 1280px:** this would hide the desktop menu from tablets in landscape and from common laptop widths (a 1366px laptop at 125% scaling is about 1093px), and it would still depend on font widths at 1280px.
- **Smaller text or tighter padding:** this only moves the width at which the bar breaks.

**Deferred to step 11: the font fallback.** next/font's metric-matched fallback for Public Sans is `src: local(Arial)`. Linux and Android do not have Arial, so on those devices text is drawn in the system sans-serif, which is much wider (about 14% on the menu), until Public Sans loads. Slow connections make that period longer, and if the font fails, it lasts the whole visit. The layout now copes. The remaining work is visual: less text reflow when the font swaps in, and a closer match on Linux and Android. Options include a fallback stack with metric-compatible fonts (for example Liberation Sans or Roboto) and `next/font`'s `fallback` and `adjustFontFallback` settings. Listed in CLAUDE.md, build step 11. **Done in step 11: D-124.**

## D-033 Ink colour `#483A16`, sampled from the full logo lockup (2026-10-13)

**Decision:** `--color-ink` is `#483A16`, sampled from the commission name in the full OGSERC logo lockup. It replaces the placeholder `#4A3F2A` in D-024 (that table's `ink` row is superseded; the other rows stand). The value is approximate, because the source is a compressed image; if OGSERC supplies an exact brand value, use it and re-run the checks.

**Contrast** (WCAG 2.1 formula, plus axe on the rendered pages in the Playwright suite):

| Pair | Ratio | Result |
|---|---|---|
| ink on white | 11.1 | AA text |
| ink on green-50 / green-100 | 10.1 / 9.1 | AA text |
| ink on gold-400 / gold-500 (buttons, hover) | 7.5 / 6.1 | AA text |
| ink on green-300 | 6.3 | AA text |
| ink on green-500 | 3.2 | **still never text on green-500** |

`ink-muted` (`#5C5546`, 7.4:1 on white) is unchanged.

## D-034 Image pipeline: optimised masters, metadata stripped, originals not committed (2026-10-13)

**Decision:**

- **Script:** `scripts/optimise-images.mjs` (using `sharp`, already a dependency) prepares supplied images:
  - hero photographs become 2048px-wide JPEG masters (quality 80, mozjpeg) in `src/assets/hero/`, which sits outside `public/`, so a master is never served at full size
  - the crest's white margin is trimmed, and its unused alpha channel is dropped, into `public/brand/ogun-state-crest.png`
- **Metadata:** `sharp` writes no metadata unless asked to keep it, so EXIF, GPS, XMP, IPTC and ICC are all dropped. Images are converted to sRGB first so colours do not shift. The script then re-reads every output and fails if any metadata remains. The supplied files had no EXIF or GPS, only an ICC profile, but the step is kept for future photos (phones embed GPS by default). Next's image optimiser re-encodes again on top of this.
- **Serving:** `next/image` serves AVIF, then WebP (`images.formats`). `images.qualities` is `[60, 75]`: 60 for hero photos under a dark overlay, 75 for everything else. A phone downloads the first hero at 640px wide as a roughly 6 KB AVIF.
- **Originals:** the full-size originals (1.8 to 2.0 MB, up to 5637px wide) were removed from `public/`, where anyone could download them, and are not committed again. They remain in git history (commits 5326dd3, 6402bd5, b1c7b78); history was not rewritten. `electricity1.jpg` was not chosen, and the Nigeria coat of arms is held back until OGSERC confirms permission (step 2b).
- **Credits:** every image's source and licence is tracked in `docs/ASSET-CREDITS.md`. Entries marked TO CONFIRM must be resolved before launch.

**Why:** keeps pages light on mobile data (SRS §12 Performance), keeps the repository small, and never publishes location data hidden in photographs.

**Gotcha found:** Windows file names are case-insensitive, so writing `ogun-state-crest.png` overwrote `Ogun-State-Crest.png` on disk. Keep source and output folders separate when re-running the script.

## D-035 Desktop dropdowns open on hover as well as click and keyboard (2026-10-13)

**Decision:** This extends D-026. The disclosure pattern and keyboard behaviour stay the same, and dropdowns now also open on mouse hover:

- **Hover only where possible:** a dropdown opens on `pointerenter` only when the pointer is a mouse and `matchMedia('(hover: hover)')` matches. Touch devices open it with a tap (a click). Hovering is never the only way: click, Enter and Space still toggle.
- **Closing:** a dropdown opened by hover closes 300ms after the pointer leaves, and moving back in cancels the close. A click on it "pins" it open, so it stays until a second click, a click outside, Escape or focus leaving.
- **WCAG 1.4.13 (content on hover):**
  - *hoverable:* the panel sits inside the item with no gap
  - *persistent:* there is no timeout while the pointer is over it
  - *dismissible:* Escape closes it from anywhere on the page, even when focus is elsewhere, and hover does not reopen it until the pointer has left
- **Tests:** `tests/e2e/menu-hover.spec.ts`.

## D-036 Mobile header and menu drawer (native `<dialog>`) (2026-10-13)

**Decision:** This supersedes the mobile parts of D-026 (the inline panel, and the utility bar at every width).

- **Header below 1024px:** one row with the wordmark, the crest (40px) and a Menu button. The commission name and the utility bar show from 1024px only. Below that, the utility links (Contact Us, Licences, FAQs, Search) are in the drawer. The logo link's accessible name always includes the full name. The header fits at 320px.
- **Drawer:** a native modal `<dialog>` (`showModal()`), sliding in from the left over a dimmed backdrop. The browser provides the top layer, makes the page behind inert, and handles Escape (the `cancel` event). The component adds the rest:
  - Tab and Shift+Tab wrap inside the drawer
  - a click on the backdrop closes it
  - page scrolling is locked while it is open (`overflow: hidden` on `<html>`, set from JavaScript so it also works in browsers without `:has()`)
  - focus returns to the Menu button on every close
  - the drawer closes if the window grows past 1024px, so an invisible modal never leaves the page inert
- **Animation without support:** the slide and fade use `@starting-style` and `transition-behavior: allow-discrete`. Without them, the drawer still opens and closes, instantly:
  - the open state uses only long-supported CSS
  - the off-screen transform applies only while the dialog is closed (`display: none`)
  - a browser that does not know `allow-discrete` drops the whole `transition` declaration, so nothing is left half-animated

  **How this was checked:** a Playwright test removes the drawer's transitions (`transition: none !important`), which is what such a browser computes. It then confirms that the drawer is fully on-screen as soon as it opens (x = 0, full width, focus on the close button) and fully gone as soon as Escape is pressed. This was a reading of the cascade plus that test. Older browsers were not run.
- **Styles:** the drawer's CSS lives in `src/components/layout/drawer.css`, using theme tokens only.
- **Tests:** `tests/e2e/mobile-drawer.spec.ts` (open, focus trap, Escape, backdrop, close button, scroll lock, links, no-animation fallback, header at 320 and 360px) and `navigation.spec.ts` (contents, axe with the drawer open).

## D-037 Hero carousel (2026-10-13)

**Decision:** The FR-WEB-02 hero becomes a carousel (FR-WEB-08), superseding D-029's "gradient, no photograph". It uses the three photographs OGSERC supplied, in the order agreed for step 2b (`electricity4`, `3`, `2`).

- **Structure:** WAI-ARIA carousel pattern. The `<section>` has `aria-roledescription="carousel"` and the label "Highlights". Each slide is a group labelled "N of 3". Inactive slides are `inert`. A fixed h1 (the commission's name) sits above the slides, and each slide headline is an h2, so the page keeps one visible h1 whichever slide shows.
- **Content:** slide 1 carries the tagline and introduction placeholders, and slides 2 and 3 have headline placeholders. Each slide has one primary action. The labels "View energy caps" and "Browse regulatory instruments" are proposals for OGSERC to confirm, like "How to make a complaint".
- **Controls:** Pause/Play (always visible), previous, next and indicator buttons (`aria-current` on the active one). `aria-live` is "polite" only while paused.
- **Autoplay:** every 7 seconds, and never by default for `prefers-reduced-motion`. It pauses while the mouse is over the carousel, and stops when keyboard focus enters it (except on the Pause/Play button) until Play is pressed. This follows the WAI-ARIA auto-rotating carousel example.
- **Images:**
  - only slide 1's photo is in the HTML, with `preload` (Next 16's replacement for `priority`)
  - slides 2 and 3 mount after the `load` event, or on the first navigation
  - plain `loading="lazy"` would not defer them, because stacked slides sit inside the viewport
- **Alt text:** the photos have empty alt text (decorative). They are generic scenes, not Ogun-specific information, and the headline carries the meaning. If OGSERC supplies photos of specific sites or events, give them descriptive alt text.
- **Overlay contrast:** checked against a pure-white pixel, the worst case whatever the photo:
  - phones: green-900 at 80% over the whole image gives white text 6.4:1 and green-50 text about 5.9:1
  - desktop: a left-to-right gradient, 85% to 80% up to 65% of the width (the text column ends before that at 1024px and wider), fading to 40% where there is no text
- **Layout:** slides share one grid cell, so the hero's height never changes. Space for the controls is reserved before hydration, so there is no layout shift.
- **Without JavaScript:** slide 1 shows in full and no controls are rendered.
- **Tests:** `tests/e2e/hero-carousel.spec.ts` (controls, autoplay and pause via `page.clock`, focus stop, reduced motion, no JavaScript, one preloaded image in the HTML, served AVIF/WebP with no metadata and under 200 KB, axe).

## D-038 Logo splash and its inline script (2026-10-13)

**Decision:** A short logo splash shows on the first page of a browser session (FR-WEB-09).

- **Inline script:** a small script in `<head>` (`SPLASH_SCRIPT` in `Splash.tsx`) runs before first paint. It adds `splash` to `<html>` only when reduced motion is not requested and `sessionStorage` has no flag. Every `sessionStorage` call is inside `try/catch`. If storage is blocked, the splash is skipped rather than shown on every page. The hero and the rest of the page do not use storage.
- **Never blocking:**
  - without the class, the overlay is `display: none`, so there is no splash without JavaScript
  - the overlay has `pointer-events: none`
  - the page's content is always in the HTML underneath, so search engines and screen readers get it
  - the overlay is `aria-hidden`
- **Ending:** the splash ends on the `load` event. The hard cap is a CSS animation that fades it from 600ms to 800ms. A first version used a 600ms `setTimeout`, but tests showed the timer firing over a second late while the main thread was busy. An opacity animation runs on the compositor, so the cap holds.
- **Priority gotcha:** the splash shows the same logo image as the header, and React keeps only the first `<link rel="preload">` for a URL. The splash comes first in the page, so it must carry the same `fetchPriority="high"`, or the header logo loses its high priority. A test checks this.
- **CSP (step 12):** the inline splash script **must be hashed** (a `sha256-…` source in `script-src`) **or moved to an external file** when the strict Content-Security-Policy is added in build step 12 (D-011). Any edit to the script changes its hash. `suppressHydrationWarning` on `<html>` is needed because the script changes its classes before React hydrates. The script uses `dangerouslySetInnerHTML` with a fixed string and no user input.
- **Tests:** `tests/e2e/splash.spec.ts`.

**Performance:** measured with Lighthouse (D-041). Running the branch with and without `--force-prefers-reduced-motion` (which turns off the splash, autoplay and reveal) showed no difference in FCP or LCP.

## D-039 Motion: CSS and one IntersectionObserver, no animation library (2026-10-13)

**Decision:**

- **Scroll-reveal:** homepage sections carry `data-reveal`. `RevealOnScroll.tsx` (one small client component, rendered on the homepage) adds `reveal-pending` only to elements that start below the viewport, so nothing on screen flashes. It fades each one in once, using opacity and a 12px transform, so there is no layout shift (a test measures CLS under 0.01 while scrolling the whole page). Without JavaScript, before hydration, for reduced-motion users, or without IntersectionObserver, nothing is hidden.
- **Hover:** cards, quick-service tiles, event cards and buttons lift slightly on hover (`motion-safe:` utilities only).
- **Safety net:** a global `prefers-reduced-motion` rule in `globals.css` cuts every animation and transition to near zero.
- **Where the CSS lives:** the reveal styles are in `globals.css`, not a component stylesheet. A CSS file imported by a page-level component is shipped as a separate render-blocking `<link>`. That cost an extra round trip and about 130ms of FCP on simulated mobile, which a test now guards against. Component CSS imported from the layout (drawer, splash, footer pattern) is merged into the main stylesheet, so it is unaffected.

## D-040 Footer grid pattern (2026-10-13)

**Decision:** The footer has a decorative grid-of-boxes background (FR-WEB-12), in `src/components/layout/footer-grid.css`.

- **Drawing:** pure CSS. Two `repeating-linear-gradient`s draw 1px lines on a 32px grid in green-500 at 15% (`color-mix` with theme tokens, no hex values), and a mask fades the grid in from the top. Four cells are tinted gold at 18%: two on phones, four from 1024px.
- **Static:** no images, no JavaScript, no animation.
- **Decorative only:** `aria-hidden`, `pointer-events: none`, `z-index: -1` inside an `isolate`d footer with `overflow: hidden`, so it never covers text and cannot cause horizontal scrolling.
- **Contrast**, against the lightest part of the pattern (a gold cell, gold-400 at 18% over green-900):

  | Footer element | Ratio | Result |
  |---|---|---|
  | green-50 text | 7.1 | AA |
  | white headings | 7.8 | AA |
  | gold icons | 5.3 | non-text 3:1 |

  Over the plain grid lines the ratios are 8.8 and 9.6. axe cannot measure text over a background image: it reports such text as "incomplete" rather than passing, so these ratios are calculated (the same formula as D-024). The Playwright tests run axe on the footer, check that every footer link is the element hit at its centre, and check for no overflow at 360 and 1280px.

## D-041 Performance and JavaScript, before and after step 2b (2026-10-14)

**Method:**

- **Tool:** Lighthouse 13.5.0 via `npx` (not added to `package.json`), with its default mobile preset (simulated slow 4G, 4x CPU slowdown) and Playwright's Chromium.
- **Servers:** production builds of `main` and of this branch, served side by side on the same machine.
- **Runs:** 6 rounds, alternating main and branch, medians reported.
- **JavaScript:** summed from the homepage's script resources in a 360px Chromium page.

**JavaScript shipped by the homepage:**

| | Scripts | Transferred (compressed) | Decoded |
|---|---|---|---|
| main | 7 | 145.2 KB | 474.6 KB |
| step 2b | 9 | 149.2 KB | 483.2 KB |

The increase is about 4 KB compressed, for the carousel, the drawer, hover menus and the reveal observer.

**Lighthouse mobile, medians of 6 alternating runs:**

| | Score | FCP | LCP | TBT | CLS | Speed Index | Page weight |
|---|---|---|---|---|---|---|---|
| main | 82 | 0.93 s | 3.19 s | 447 ms | 0 | 2.51 s | 235 KB |
| step 2b | 83 | 0.93 s | 3.26 s | 427 ms | 0 | 2.29 s | 286 KB |

- **Page weight:** the extra 51 KB is mostly the hero photos, which load after the page's `load` event.
- **First measurement:** step 2b initially measured 3 points lower (FCP +130ms). Two causes were found and fixed: the page-level reveal stylesheet (D-039), and the splash dropping the header logo's preload priority (D-038).
- **Noise:** this machine's run-to-run spread is about ±3 points and ±150ms TBT, so differences of that size are noise.

**Revisit when:** the font fallback work in step 11 (D-032) and the CSP in step 12. The homepage LCP (about 3.2s on simulated slow 4G) was already above the 2.5s "good" threshold before this step. It is mostly script and font time, and is worth a dedicated look in step 11.

## D-042 Hero carousel: a pause/play button only, and a 5-second interval (2026-10-14)

**Decision:** This supersedes the "Controls" and "Autoplay" interval in D-037; the rest of D-037 stands.

- **No arrows or dots:** the previous/next buttons and slide indicators were removed at the project owner's request, for a cleaner hero.
- **Pause/play kept, for WCAG 2.2.2 (Pause, Stop, Hide):** content that moves automatically for more than five seconds needs a way to pause it. The control is:
  - a small icon on a 70% green-900 disc in the hero's bottom-right corner
  - named "Pause slideshow" or "Play slideshow", matching its state
  - a 44×44px target, though the visible disc is 32px
  - first in the carousel's tab order, as the WAI-ARIA carousel pattern recommends
- **Pause/play contrast:**
  - the icon is at least 6.8:1 against its disc, even over a pure-white pixel under the lightest part of the desktop overlay (40%)
  - the focus outline is the site's gold ring with a 7px green-900 halo outside it, because gold alone would be 1.5:1 against a bright photo there
- **Interval:** 5 seconds, held in one constant, `HERO_INTERVAL_MS` in `src/components/home/HeroCarousel.tsx`, so changing it is a one-line edit. The tests read the value from one place too (`INTERVAL` in `tests/e2e/hero-carousel.spec.ts`).
- **Kept from D-037:** no autoplay for `prefers-reduced-motion` (the button then reads "Play slideshow"); a pause while the mouse is over the hero; keyboard focus entering a slide stops rotation until Play is pressed; once Pause is pressed it stays paused; the crossfade; stacked slides with no layout shift; slide 1 in full without JavaScript.
- **Screen readers:** without arrows, screen-reader users cannot step through slides. They are not worse off:
  - every slide is in the HTML and labelled ("1 of 3" and so on, with `aria-roledescription`)
  - `aria-live` is "off" while playing, so automatic changes are never announced mid-sentence, and "polite" when paused
  - hidden slides are `inert`
  - moving focus into the hero stops rotation, so a keyboard or screen-reader user is never chasing a moving target

  The slides' actions also appear elsewhere: the complaint route is in the menu and quick services, and Energy Caps and Regulatory Instruments are in the menu.
- **Layout:** the controls row under the slide text is gone, and the button is absolutely positioned. The hero is 60px shorter on phones and tablets and 76px shorter on desktop (a little bottom padding was added so the button never touches the slide text). The text itself did not move, so the D-037 overlay contrast figures are unchanged (white text at least 6.4:1).
- **Tests:** `tests/e2e/hero-carousel.spec.ts` uses `page.clock`. It pauses the fake clock and steps it 100ms at a time, asserting that the slides change exactly 5000ms apart (checked by temporarily setting 7000ms: the test failed). It also covers Pause and Play, the hover pause, the focus stop, reduced motion, `aria-live`, the 44px target, the focus outline, the single button, no JavaScript, and axe with and without reduced motion.

## D-043 Back to top: a footer link, enhanced by a floating button (2026-10-14)

**Decision:** Every page gets a "Back to top" control (FR-WEB-13), in two layers.

- **Baseline, no JavaScript:** a plain `<a href="#top">` in the footer's bottom bar. `#top` is the `<body>`. The CSS `scroll-behavior` makes the jump smooth, or instant for reduced motion. Afterwards the browser's focus starting point is the top of the page, so the next Tab goes to the skip link.
- **Enhancement:** a floating round button in the bottom-right corner (`src/components/layout/BackToTop.tsx`).
  - Green-700 with a white arrow (5.9:1). Against white the button is 5.9:1, and against green-50 it is 5.4:1 (non-text 3:1).
  - A 44×44px target, named "Back to top"; the icon is `aria-hidden`.
  - Positioned `calc(1rem + env(safe-area-inset-*))` from the corner. The insets are 0 until the site opts into `viewport-fit=cover`, and correct once it does.
  - **Focus outline:** the same as the hero's pause button (D-042): the gold ring with a 7px green-900 halo, so it is visible over any background. Gold is 7.9:1 against the halo.
  - **Hover:** turns green-900 and lifts 2px, only on devices with hover and only with motion allowed.

**When it shows:** one IntersectionObserver, no scroll listener.

- It watches an `aria-hidden`, 1px-wide, one-viewport-tall sentinel at the top of the page, and the `<footer>`.
- The button shows when the sentinel is entirely above the viewport and the footer is not in view.
- It fades with opacity and `visibility` (200ms, none for reduced motion). While hidden it is out of the tab order and the accessibility tree.
- It is fixed and the sentinel is absolutely positioned, so there is no layout shift and no overflow.
- If IntersectionObserver is missing, the button stays hidden and the footer link remains.

**How overlap is ruled out:**

- **Footer content:** the footer holds the quick links, contact details and legal links. The button is never visible while any of the footer is on screen, so it cannot cover them, at any width or scroll position. At the bottom of the page the footer's own link takes over.
- **Hero pause button:** the button appears only after scrolling more than one viewport. That puts its top edge more than one viewport down the document, below the hero, so it can never meet the pause button in the hero's corner.
- **Main content:** the button does float over main content mid-page, as any floating button does.
- **Tests:** at 360 and 1280px, a test checks the first scroll position where the button appears (clear of the pause button and of every link and button in the header and footer) and the very bottom of the page (the button hidden, nothing covered).
  - *Changed 2026-10-30 (owner's choice):* the first-position check used to cover every link and button on the page. That depended on whichever content happened to sit under the corner, not on the button, and the taller phone hero (D-062) moved a Latest updates card under it. It now checks what this decision guarantees.

**Focus after scrolling: the skip link.** The skip link is the first focusable element. Moving focus there means the next Tab continues exactly as on a fresh page load: utility bar, logo, menu. The header logo was the other candidate. Focusing it would skip the desktop utility bar (Contact Us, Licences, FAQs, Search).

- **The skip link's classes changed from `focus:` to `focus-visible:`.** After a mouse click or tap, focus moves there quietly, without the gold "Skip to main content" chip flashing up in the corner. When "Back to top" is pressed with Enter or Space, the chip appears, as it does on Tab.
- **`preventScroll`:** focus uses `focus({ preventScroll: true })` so it does not cut the smooth scroll short.

**Hidden when it should be:**

- **Menu drawer:** an unlayered CSS rule (`html:has(#mobile-menu[open]) .back-to-top`) hides the button while the drawer is open, with no extra JavaScript.
- **Splash:** it never shows near the top of the page, where the splash is. The splash (z-index 100) also sits above it (z-index 40).
- **Print:** `print:hidden` on both the button and the footer link.

**Keyboard:** the button comes right after `<main>` in the DOM, so while it shows, Tab from the end of the main content reaches it. Enter and Space both work: it is a native `<button>`.

**JavaScript cost:** measured as in D-041, on the homepage at 360px, comparing production builds of `main` and this branch. The script count is unchanged (9). The bundle grows by 570 bytes compressed (152,593 to 153,163) and 1,552 bytes decoded (493,912 to 495,464).

**Tests:** `tests/e2e/back-to-top.spec.ts` covers:
- hidden at the top, shown after scrolling, and hidden again back at the top
- a click returns to the top, with focus on the skip link, quietly
- Tab, Enter and Space, with the skip link then visible
- `scrollTo` behaviour `smooth`, or `instant` for reduced motion
- hidden with the drawer open
- hidden when printing
- the overlap checks at 360 and 1280px, and no horizontal overflow
- axe with the button showing
- the footer link with JavaScript disabled

**axe on a settled page (added after a CI failure):**

- **What failed:** CI's first run of the axe test with the button showing reported contrast failures in Public notices: `#7f9a8c`, which is green-900 at 53% opacity.
- **Cause:** axe had started while the section was still fading in (D-039). The colours themselves pass.
- **Fix, in the tests only:** axe scans that cover scroll-revealed sections first call `waitForSettledPage` (`tests/e2e/support/settle.ts`). It fades in every pending section, restores the scroll position, and waits until every finite animation and transition has finished.
- **Where it is used:** the back-to-top, homepage and smoke axe tests. The homepage and smoke scans previously skipped below-the-fold sections, which sit at opacity 0 until revealed, so they now check more.

## D-044 Test database isolation, and only one first administrator (2026-10-15)

**Decision:**
- Tests that need a database run with `pnpm test:e2e:db` (`playwright.db.config.ts`), against `TEST_DATABASE_URL`, never the development database.
- **Before anything starts**, the guard (`tests/support/test-db.ts`) refuses if:
  - `NODE_ENV` is production;
  - the database name does not contain `e2e` or `test`;
  - the host and database name equal those in `DATABASE_URL`.

  It prints only the host and database name, and has no bypass flag.
- **The reset** (`tests/support/reset-test-db.ts`, run before the server starts):
  - checks the guard again;
  - checks that `DATABASE_URL` names the test database;
  - checks `current_database()` and the pool's host on the live connection;
  - drops and recreates the `public` schema in that one database and runs the migrations.

  It never runs `DROP DATABASE` and never connects elsewhere.
- **The server:** the run starts its own server on port 3100 and never reuses one. It runs on the test database, with a separate `.next-e2e` build folder locally (only when `E2E_TEST_SERVER=true` and `NODE_ENV` is not production; production builds always use `.next`). Global setup reads the database the running server reports (`E2E_DB_IDENTITY_FILE`, written in `onInit`), prints it, and aborts on any mismatch.
- **First user:** the hook that makes the first user an administrator takes a transaction-scoped Postgres advisory lock (`src/lib/transaction-lock.ts`), recounts, and refuses a first-register request that lost the race.
- **Empty production database:** a production server with no accounts logs a `SECURITY:` error at startup.

**Why:**
- A test that empties the wrong database would destroy development or production content, so every layer checks independently.
- Running the test without the lock showed the race is real: two simultaneous first-register requests both returned 200 and created two administrators. Payload checks "no users" and creates the user in one read-committed transaction without a lock. With the lock: 403 and 200, and one user, in two separate runs.

**Trade-off:**
- Each `pnpm test:e2e:db` run starts a fresh server (about 1 minute locally).
- The host comes from the pool's connection string. Postgres reports the database name but not the hostname, so a DNS-level redirect would not be detected.

## D-045 Media uploads: real images only, 10 MB, publishers replace (2026-10-15, updated 2026-10-16)

**Decision:**
- **Types:** Media accepts exactly `image/jpeg`, `image/png`, `image/webp` and `image/avif` (`upload.mimeTypes`). There is no wildcard and no SVG, because SVG can carry script.
- **Content check:** a `beforeOperation` hook (`src/lib/uploads/image-signature.ts`) reads each uploaded file's first bytes. It rejects the file with a 400 unless the bytes are one of those four formats and the declared type and extension agree with them. No new dependency.
- **AVIF (2026-10-16):** a file counts as AVIF only if its `ftyp` major brand is `avif`, `avis` or `mif1` **and** `avif` is among its compatible brands. HEIC and HEIF (iPhone photos) share the `mif1` brand but are rejected; staff convert them to JPEG first. Tested with real JPEG, PNG, WebP and AVIF files from sharp's encoders, and with hand-built HEIC/HEIF headers (sharp cannot encode HEVC).
- **Sizes** (`src/lib/uploads/limits.ts`):
  - 10 MB per image, checked in the same hook (raised from 5 MB on 2026-10-16 at the owner's request). **OGSERC may change this**; it is one constant, `MAX_IMAGE_BYTES`, and must stay at or below the ceiling.
  - 25 MB global ceiling (`upload.limits.fileSize`), enforced while the request is read (413). It replaces Payload's default of 20 MB so Step 4 PDFs are not cut off.
- **Messages (2026-10-16):** staff who may make the upload are told which rule failed: the image's size and the limit; that the content is not one of the four formats; the declared type against the real one; or the file name's extension and the ones that fit. The declared type is repeated only if it looks like a media type. Anyone else (signed out, or an editor replacing a file) is not inspected by the hook. They get the access check's generic 403, which Payload runs after the hook and before it reads the file (checked in Payload 3.90.2's `create`, `updateByID` and `update` operations). Trusted server code using `overrideAccess` is still checked.
- **Access:** editors and above upload; only publishers and administrators replace, edit or delete, because a change to a published image shows everywhere it is used. Read stays public (`allowAll`, the only use; see D-049).

**Why:**
- NFR-SEC-08 requires uploads to be limited by type and size and checked by content.
- **Tested without the hook,** Payload's own check rejected HTML, SVG and HTML renamed `.png`. It **accepted a JPEG declared and named as a PNG (201)**, and it has no per-collection size limit.
- With the hook, `tests/e2e-db/media.spec.ts` rejects all of these, plus a valid image over the image limit (400) and a 27 MB file (413). Since 2026-10-16 it also accepts a 9.7 MB PNG and rejects a 10.8 MB one.

**Open questions:**
- **For Step 4 (draft files):** a file is public at `/api/media/file/...` as soon as it is uploaded, before any document that uses it is published. Options: keep media public and treat uploads as publishable; add a `published` flag checked by Media `read`; or keep draft documents' files in a separate access-controlled collection. Decide before building Documents. **Decided 2026-11-23 (D-089): files stay public.**
- **For OGSERC:** the size limit for PDFs and other documents (Step 4). Until then only the 25 MB ceiling applies.

**Watch:**
- If a Next.js `proxy.ts` (middleware) is added, for example for the CSP nonce in step 12, Next caps request bodies at 10 MB by default (`proxyClientMaxBodySize`). Raise it to the upload ceiling, or uploads between 10 and 25 MB will fail.
- **Test note:** after a 413 the server stops reading the request, so the client's keep-alive connection cannot be reused. The ceiling test therefore uses its own connection.
- **Test uploads (2026-10-16):** the test server stores uploads in a throwaway `ogserc-e2e-media` folder in the OS temp folder (`MEDIA_DIR`), which is emptied before and after each run. Earlier runs wrote test files into the development `media/` folder.

## D-046 Test files and Playwright configs stay out of the Docker build context (2026-10-16)

**Decision:**
- `.dockerignore` excludes `playwright*.config.ts` as well as `tests/`.
- It also excludes local-only folders that are gitignored but not yet in `.dockerignore`: `.next-e2e`, `media`, `.claude`, `*.tsbuildinfo` and `playwright-report-db`.
- The type check is unchanged. There is no `ignoreBuildErrors`, no `skipLibCheck` change, and no build-only tsconfig.

**Why:**
- The Docker job failed in `pnpm build` with `playwright.db.config.ts(6,62): error TS2307: Cannot find module './tests/support/test-db'`.
- `next build` type-checks every file `tsconfig.json` includes (`**/*.ts`). `tests/` was excluded from the image, but `playwright.db.config.ts` was copied in and imports from `tests/support/`. The failure was reproduced in a copy of the exact Docker context, built from the tracked files and the old `.dockerignore`.
- `playwright.db.config.ts` is the only root code file that imports from an excluded folder. The other Playwright configs import only `@playwright/test` and are not needed in the image either.
- Excluding the configs is enough. With the new rules, the simulated context passes `pnpm typecheck` and `pnpm build`, with no test file, database-reset script or Playwright config in it.
- The local-only folders matter for `docker build` on a developer machine. CI's checkout never has them. `.next-e2e/types` is included by `tsconfig.json`, so stale route types from the test server could break or change the build. `media` holds development uploads that must never reach an image.

**Watch:**
- Any new root-level or `src/` TypeScript file that imports from `tests/` or `docs/` will break the Docker build in the same way.
- `scripts/*.mjs` are in the context but are not type-checked (`allowJs` without `checkJs`).

**Runtime stage:** the `runner` stage starts `FROM node:22-alpine`, not from `builder`, so it does not inherit the builder's placeholder `DATABASE_URL` and `PAYLOAD_SECRET`. The simulated build's `.next/standalone`, `.next/static` and `public` folders (what `runner` copies) contain neither value.

## D-047 Test database runs: the reset must confirm itself; earlier servers must be stopped (2026-10-16)

**What happened:** twice (2026-10-16 at 13:05, and again during this fix), a `pnpm test:e2e:db` run started on a test database that still held the previous run's accounts. The saved server log of the second case shows why. `pnpm payload run tests/support/reset-test-db.ts` printed only pnpm's banner, never loaded Payload or connected to the database, and **exited with code 0** about 6 seconds later. The harness trusted that exit code and started the server.

**Cause, as far as it can be established:** Payload's CLI (`payload/bin.js`) loads TypeScript through tsx's asynchronous loader worker. It disables Node's synchronous hooks on purpose, and calls `void start()` with nothing awaiting it at the top level. If that loader stalls before the script runs, Node finds nothing left to do and exits with code 0, without an error or an "unsettled top-level await" warning. The behaviour is certain; the stall inside tsx could not be reproduced on demand.

**Decision:**
- **The reset confirms itself.** After verifying the schema, the migrations and an empty `users` table, `reset-test-db.ts` writes a confirmation file (host, database, users: 0).
  - The wrapper (`tests/support/test-server.ts`) deletes that file before each attempt and starts the server only if a fresh one exists.
  - Without it, the wrapper retries once (the reset is idempotent and repeats every guard), then fails loudly.
- **The users table must be empty:** checked by the reset in the database (`reset-steps.ts`), and again in global setup through the running server before the first test (`/api/users/init` must report `initialized: false`).
- **No earlier server:** before anything else, the config (and the wrapper again, before the reset) refuses if something accepts connections on the test port (IPv4 or IPv6 localhost, 1-second timeout), or if the process recorded by the previous run is still alive.
  - This runs before Playwright's own check because that check is an HTTP request with no timeout: a hung earlier server that accepts connections but never answers makes Playwright wait for ever.
- **Server log:** everything the reset and the server print is also written to `test-results/e2e-db-server.log` (git-ignored, uploaded with the CI report on failure). Secrets are removed first:
  - the exact values of secret-named environment variables (`*DATABASE_URL`, `*SECRET*`, `*PASSWORD*`, `*TOKEN*`, `*_KEY`, `*_KEY_ID`);
  - connection strings, JWTs, reset links, tokens in URLs and password fields in JSON.

  Unit tests cover each, and a scan of real runs' logs found no secret value, database URL or token.

**Ruled out:**
- A leftover server or connection from an earlier run was not the cause in the observed case. Port 3100 was free, no earlier test-server process existed, and the log shows the reset never ran.
- Such a server could still write after a reset. That is why the port and process checks exist.

**Watch:** other `payload run` and `payload migrate` commands may be affected the same way, including `pnpm migrate` in CI. Treat a silent, quick exit of a Payload CLI command as "did not run".

## D-048 Staff accounts: email changes by administrators only; roles kept out of the session token (2026-10-16)

**Decision:**
- **Email:** only administrators can change an account's email address. It is the sign-in name, so a change by anyone else would be a way to take over or disguise an account.
  - Done by overriding only the `access.update` of Payload's built-in `email` field. Payload deep-merges it with the original (`fields/mergeBaseFields.js`), which keeps the built-in validation, uniqueness and lower-casing.
  - The admin panel then shows the field read-only for everyone else (`EmailAndUsername`: `readOnly: !permissions.email.update`).
  - Create access is left open, because the first-register screen has no signed-in user; creating accounts is administrators-only anyway.
- **Roles not in the token:** `saveToJWT` is removed from `roles`.
  - Payload's JWT strategy reloads the user from the database on every request (`auth/strategies/jwt.js`, `findByID`), so the token's copy of the roles was never used for decisions. It only disclosed them to anyone holding the token.
- **No migration:** neither change alters the schema. `pnpm migrate:create --skip-empty` generated no statements.

**Tests** (`tests/e2e-db/users.spec.ts`). Run first against the unchanged code; two failed, which led to the two changes above:
- An editor cannot set roles on their own account or anyone else's, or create accounts. Field access drops the value silently, so the stored record is checked.
- A second administrator cannot change their own roles, alone or in a bulk update that also (successfully) changes another account. Payload passes each document's id to field access in bulk updates, so `canSetRoles` sees the administrator's own id.
- Unknown roles (`superuser`, a mix with a valid role, `''`) and an empty list are rejected with 400 by Payload's select validation. No extra `validate` is needed.
- A demotion takes effect on the next request made with the same token.
- The token's claims contain no `roles`. *(Failed before the change.)*
- An account with no roles is refused: no user list, no upload, no admin panel. It can still read public media.
  - Its roles are removed directly in the test database by `tests/support/strip-roles.ts`, because the API requires at least one role. That script runs under the same guards as the reset and confirms its own result (D-047).
- A non-administrator's attempt to set `hash`, `salt`, `loginAttempts`, `lockUntil`, `resetPasswordToken`, `resetPasswordExpiration`, `_verified`, `apiKey` or `enableAPIKey` changes nothing. Payload already denies the first six through field access, and the last three do not exist (verification and API keys are off). Checked from outside:
  - the original password still works;
  - one wrong password does not lock the account (it would have, had `loginAttempts` become 4);
  - the planted reset token cannot reset the password;
  - none of these keys appear in the stored record.
- Only an administrator can change an email address, and the admin panel's permissions show the field read-only for a publisher and editable for an administrator. *(Failed before the change: the publisher changed their own email.)*

**Watch:**
- Payload's `sessions` field has `update: () => false` but no `create` rule. Only administrators can create accounts, and a planted session id is useless without a token signed with `PAYLOAD_SECRET`. Revisit if account creation is ever opened up.
- The last-administrator rules, sign-in limits, cookie settings and password policy are the next commits of the Step 3 plan, not this one.

## D-049 Content saving: only publishers change what the public sees; the Local API rule (2026-10-19)

**Decision:**
- **Editors save drafts only** (FR-CMS-06, SRS Section 10). Two layers:
  - `canSaveContent` (create and update access) refuses an editor who sends `_status: 'published'`.
  - `guardPublishedContent` (`src/access/guard-published-content.ts`), a `beforeOperation` hook on `create`, `update` and `restoreVersion`. For anyone without `content:publish` it refuses: a non-draft update of any published document (by id or in bulk); a draft save whose `_status` is not absent or `'draft'`; a non-boolean draft flag or missing data; a duplicate unless saved as a draft; restoring a version over a published document; and per-locale publish options. It **fails closed**: anything it does not recognise as safe is refused. Trusted server code (`overrideAccess: true`) passes; Payload never takes that value from a request.
- **The Local API rule** (CLAUDE.md, Security and data rules): the Local API skips access control by default, so any query feeding a public page, search or the sitemap passes `overrideAccess: false` or filters to published documents. `overrideAccess: true` only in hooks, seed and migrations, never with request values.
- **`allowAll` uses**, kept in step with `ALLOW_ALL_USES` in `tests/unit/config-access.spec.ts` (the audit fails on any other use, and on any use that is not a read):

  | Use | Reason |
  |---|---|
  | `media.read` | Images are public (D-045). Revisit with the Step 4 draft-files decision. |

**Why (group D results, 2026-10-18):**
- Written as tests first, against `canSaveContent` alone. An editor could **change a published document by leaving `_status` out**, and **unpublish it by sending `_status: 'draft'`**. Payload runs create/update access on the request's `data` before it decides `_status`, without the stored document or the draft flag. A duplicate copies the original's `_status`, and a version restore is its own operation, so access never sees either.
- With the hook, all 35 cases pass (`tests/e2e-db/drafts.spec.ts`, on the test-only `e2e-drafts` collection, D-050): creating, changing and unpublishing published documents, publishing drafts, bulk updates, version restores and duplicates, each through the Local API with a real user and through Payload's REST pipeline. Publishers and trusted code are allowed. Anonymous requests see only published documents and no versions, even when they send `overrideAccess` and `draft` in the query, headers and body. On the running server, an editor sending `overrideAccess` cannot change another account.
- `tests/unit/config-access.spec.ts` requires the hook on every collection that uses `canSaveContent`, in the deployed config and with the test collections.

**Not atomic:** the hook checks first ("is any target document published?") and Payload writes afterwards. Both run in the same transaction (`req`), but nothing is locked. So an editor's save of a draft can pass the check, a publisher can publish that same document in the same instant, and the editor's write then lands on the now-published document, where it can change or unpublish what the public sees. It needs an editor and a publisher saving the same document within milliseconds of each other. If it ever matters, take a transaction-scoped advisory lock per document in the hook, and in the publish path too (`src/lib/transaction-lock.ts`, as for the first user in D-044).

**Step 4 notes:**
- Hide or disable admin controls that return 403 for editors (for example Publish on a published document), so editors aren't shown actions they can't take.
- Add one real HTTP test of these rules on a real content collection, and the test that a draft never appears on a public page, in search or in the sitemap.
- Decide where draft documents' files live before building Documents (D-045 open question).
- Watch the drafts test's second `payload run` in CI (time, silent exits: D-047).

## D-050 A test-only drafts collection, with its tables in every database (2026-10-18)

**Decision:**
- `e2e-drafts` (`src/collections/test/E2EDrafts.ts`) is the smallest collection with drafts. It exists so the content rules (`canSaveContent`, `publishedOnly`) can be tested before Step 4 adds real content collections. Pulled forward from Step 3 plan commit 8.
- It is registered only when `E2E_TEST_COLLECTIONS` is exactly `true`. The server already refuses that flag in production (`src/lib/env.ts`).
- **Who sets the flag:** only the `migrate:create` script and test code. `build`, `start`, `dev`, `migrate`, `generate:types`, the Dockerfile, docker-compose, CI and both test servers never do. `tests/unit/test-flag.spec.ts` fails if the flag appears anywhere else.
  - `generate:types` was meant to set it too, but Payload rewrites `payload-types.ts` on every development start without it, so the types would flip back and forth. The committed types describe the deployed config. Test code names the test collection with an explicit cast.
  - `migrate:create` always sets it. Otherwise a later migration made without it would contain `DROP` statements for these tables.
  - The test servers don't need it. The drafts test runs through the Local API in a `payload run` script that sets it for that process only. CI's test server is the production build, which must refuse the flag.
- **The tables are in a normal migration** (`20261018_173528_e2e_drafts`), so **every database, production included, has them, empty**:
  - `e2e_drafts` and `_e2e_drafts_v`, with two enum types and indexes;
  - plus a nullable `e2e_drafts_id` column, foreign key and index on Payload's own `payload_locked_documents_rels`.
  - With the flag off, nothing reads or writes them. Payload ignores columns its config doesn't define.
- **Not conditional.** A migration's `up` is TypeScript and could check the flag. It doesn't, because the schema would then depend on an environment variable at migrate time. The database would stop matching the committed snapshot (`src/migrations/*.json`), which later `migrate:create` runs diff against and the post-migration check verifies.
- If OGSERC wants the tables gone before launch, a normal migration drops them (step 13 launch checklist).

**Tests:** `tests/unit/config-access.spec.ts` audits the config both as deployed and with the test collections. It checks that the collection is absent unless the flag is exactly `true`.

## D-051 Checking the database after migrations (2026-10-19)

### Part 1: `pnpm db:verify`

**Decision:**
- **`pnpm db:verify`** (`scripts/db-verify.ts`, which runs `scripts/db-verify-payload.ts` through `payload run`) checks that the database in `DATABASE_URL` has:
  - every table the code's Payload config defines;
  - a record in `payload_migrations` for every migration in `src/migrations`.

  It prints the host and database name, then any missing tables or migrations, and exits non-zero if anything is missing.
- **Where it runs:**
  - In CI, straight after `pnpm migrate`.
  - On a developer's machine after `pnpm migrate`.
  - Against production only from a full checkout of the deployed commit. The production image has no `src/`, no Payload CLI and no TypeScript loader, so it cannot run there.
- **`--show-target`** prints the host and database name and connects to nothing, so the target can be checked first.
- **Read-only:**
  - It refuses `NODE_ENV=production`, because Payload applies pending migrations on connect in production.
  - It adds `-c default_transaction_read_only=on` to the connection's `options` parameter (`src/lib/db/read-only.ts`), merged with any existing value, so Postgres refuses every write, DDL statement and `CREATE DATABASE` in the session.
  - It checks `SHOW transaction_read_only` on the live session before anything else and stops if it is not `on`. A server or pooler that ignored the option therefore causes a refusal, not an unprotected check.
  - It checks that the live connection is the host and database in `DATABASE_URL`.
- **It confirms itself (D-047):** the script writes a confirmation file, and the wrapper counts success only from a fresh one. Without one, the wrapper retries once and then exits non-zero.
- **No secrets in output:** database names come only from `describeDatabase` (host and database name; unit-tested against many connection-string shapes). On an unexpected error it does not repeat the driver's message, which can name the database user.
- The shared code moved out of `tests/` into `src/lib/db/` (`identity.ts`, `verify-schema.ts`), because the Docker context excludes `tests/` (D-046). Scripts run directly by Node import it with a `.ts` extension (`allowImportingTsExtensions`; tsconfig already has `noEmit`).

**What it does not check:**
- **Column-level drift:** missing, extra or changed columns, types, nullability and defaults.
- Enums, indexes, constraints and foreign keys.
- Tables that should not be there (the test-only tables from D-050 are expected, but are not required by the deployed config).
- Data.
- A migration file that was edited after it ran under the same name. The names are compared, not the contents.
- Schemas other than `public`.
- Anything newer than the checked-out commit. A checkout newer than production reports production's missing migrations, as it should.

**Why:**
- A migration that half-applied, a database restored from an older dump, or `prodMigrations` silently not running would otherwise show up only as errors on pages.
- Table and migration names catch those cases cheaply. A full schema diff against the Drizzle snapshot would cover column drift, but needs much more code. Revisit if drift is ever seen.

### Part 2: the startup check, the boot-time start, no database creation (2026-10-20)

**Findings in Payload 3.90.2's source:**
- **Migrations finish before the server checks anything.** `BasePayload.init` (`payload/dist/index.js`) awaits `db.connect()` before it runs `onInit`. The Postgres adapter's `connect()` (`@payloadcms/db-postgres/dist/connect.js`) ends by awaiting `migrate({ migrations: prodMigrations })` when `NODE_ENV` is production. A migration that throws makes Payload call `process.exit(1)` itself (`@payloadcms/drizzle/dist/migrate.js`).
- **Payload starts lazily,** on the first `getPayload` call, which in a Next.js server means the first request. A failed start clears Payload's cached promise, so every later request starts it again: a new connection pool and another migration attempt each time.
- **A retried `getPayload` skips `onInit`.** Payload keeps the cache entry from the failed attempt and treats the retry as "already initialised". So a check placed in `onInit` could be skipped after a retry.
- **Payload creates a missing database.** `connect()` runs `CREATE DATABASE` when the database does not exist (`createDatabase.js`), unless `disableCreateDatabase` is set.
- **No lock around migrations.** `migrate.js` reads `payload_migrations`, then runs each pending migration in its own transaction. Nothing (no advisory lock, no table lock) stops two servers from doing this at the same time.

**Decision:**
- **Start at boot** (`src/instrumentation-node.ts`, called from `register()`, production only, skipped during `next build`). Next.js awaits `register()` before the server takes requests, so migrations and the check run before any visitor arrives.
- **The startup check** (`checkDatabaseAtStartup`, `src/lib/startup.ts`) runs right after `getPayload` resolves, so after `prodMigrations`.
  - It verifies every table the config defines and every migration record (`verifyDatabaseSchema`, the same check as db:verify).
  - If anything is missing, it logs one `ERROR` line naming only the missing tables and migrations, and the server exits with code 1.
  - Then it logs the `SECURITY: there are no user accounts` error if there are none. That was in `onInit` and only appeared on the first request.
  - It is not in `onInit`, because of the retry finding above.
- **What happens on failure** (`startWithRetry`, `src/lib/boot.ts`):
  - **schema incomplete:** exit 1 at once;
  - **database missing:** exit 1 at once;
  - **database unreachable** (Payload's "cannot connect to Postgres"): six attempts, with waits of 1, 2, 4, 8 and 15 seconds (about 30 seconds), then exit 1. A brief outage or database restart does not crash the server, and a long one does not keep it hanging;
  - **anything else:** exit 1 at once.

  The host's restart policy decides what happens after an exit. Each attempt takes at least about 30 seconds, so there is no tight crash loop.
- **Messages:** every message from the startup code is fixed text plus attempt counts and table or migration names. None repeats an error's message, so none can contain a URL, user name or password. `tests/unit/boot.spec.ts` feeds in errors that do contain a URL, user and password, and checks that they never come out.
- **`disableCreateDatabase: true`.** A mistyped database name now stops the server ("does not exist"). Before, it would have produced an empty database, run every migration into it, and left first-register open to anyone. Nothing relied on auto-creation: CI's container creates `ogserc`, the workflow creates `ogserc_e2e` with `psql`, docker-compose uses `POSTGRES_DB`, and Neon branches come with their database.
- **Several instances:** because Payload takes no lock, two instances starting together can both run the same pending migration. One then fails and exits, and a migration that doesn't fail on a second run could apply twice. **Apply migrations in one deploy step before traffic starts** (RUNBOOK Section 3): run `pnpm migrate` from a full checkout of the deployed commit, or start one instance and scale out once it is healthy.
- **On Vercel,** `register()` runs once per cold start of each server instance. That adds a few small queries to each cold start, and the instance-concurrency rule above applies.

**Tested in CI** (e2e job, throwaway Postgres container only; each step prints the server's output and fails on any `postgres://` in it):
- **A write in db:verify's read-only session is refused** (`scripts/ci/read-only-probe.ts`). `CREATE TABLE`, `INSERT` and `CREATE DATABASE` must each fail with SQLSTATE 25006, then a normal session confirms nothing was written.
- **`pnpm build` with `DATABASE_URL` on a port where nothing listens** succeeds, so the build never connects. The same was shown locally on 2026-10-20.
- **Incomplete database** (all migrations recorded, `media` dropped): the server exits non-zero with `Missing tables: media.` and the incomplete message.
- **Missing database:** the server exits with the "does not exist" message, and the database was not created.
- **Unreachable database** (port 5999): the server retries five times and exits with the unreachable message.
- **Brief outage:** Postgres is stopped, the server starts and reports attempt 1, then Postgres is restarted. The server must report that it started and answer `/api/users/init` (which needs the database). A cleanup step restarts Postgres whatever happens.
- A step that times out fails with "did not exit within …s" and prints the log.

**Not verified:**
- Vercel's cold-start behaviour.
- Whether the boot-time `getPayload` shares its cached instance with the route handlers. Check for one `Database:` log line per server start in the CI server log.

### Part 3: `pnpm migrate` must confirm itself (2026-10-20)

**What happened:** on the first CI run of part 2 (a47ddb1), "Verify the database after migrations" failed. For `ogserc` on `localhost:5432` it reported all 10 tables missing and all 3 migrations unrecorded, straight after `pnpm migrate` had passed.

**How the cause was decided** (the CI logs could not be read from the developer's machine, so this rests on the workflow file and Payload's source):
- **Not a different database (b).** Neither step sets step-level variables, so both get the same job-level `DATABASE_URL`, `TEST_DATABASE_URL`, `SITE_URL` and `PAYLOAD_SECRET`. Neither finds a `.env` file in CI, and db:verify reported the database `pnpm migrate` targets.
- **Not the wrong schema or place (c).** db:verify reads the `public` schema, where Payload's adapter creates its tables, with the same code that found 10 tables and 3 migrations on the Neon dev database. A missing `payload_migrations` table explains why all 3 migrations were reported as unrecorded.
- **So (a): `payload migrate` exited 0 without applying anything.** That is the silent exit already seen with `payload run` (D-047), whose Watch note named `pnpm migrate` in CI as a likely case.
- **Why no earlier run noticed:** before part 2, the production server applied `prodMigrations` itself on its first request during `pnpm test:e2e`, so the tables appeared anyway. db:verify is the first step that looks at `ogserc` before any server starts.
- **Why the test database was fine:** its reset applies migrations through `payload run` with a confirmation file (D-047), and has been passing in CI.

**Decision:**
- **`pnpm migrate` is now `scripts/db-migrate.ts`.**
  - It runs `scripts/db-migrate-payload.ts` through `payload run`.
  - That script checks the live connection is the database in `DATABASE_URL`, applies the compiled migration list from `src/migrations` (the same list the server applies as `prodMigrations`), runs the same schema check as db:verify, and only then writes a confirmation file.
  - The wrapper deletes the file before each attempt and counts success only from a fresh one, with one retry (migrating is idempotent). Otherwise it fails with "Exited with code 0 but did not confirm that it ran (attempt 2 of 2)".
  - A migration that fails still makes Payload exit with code 1.
  - `--show-target` works as for db:verify.
- **Shared code:** both wrappers use `scripts/confirmed-run.ts`. The confirmation variable is now `DB_SCRIPT_CONFIRM_FILE` for both.
- **Payload's own command** remains available as `pnpm payload migrate`, without this protection. Only use it to diagnose.
- **db:verify stays a separate CI step.** It is read-only and independent of the migrate script, so a fault in the new migrate path is still caught.

**Not verified:** why `payload migrate` stalled in CI. That needs the step's log. The fix does not depend on the reason.

### Part 4: the boot check uses its own Payload instance (2026-10-20)

**What happened:** on the CI run for 7c2a685, one database test failed: `tests/e2e-db/media.spec.ts` "HEIC and HEIF files are rejected". It expected the Media hook's staff message and got `{"errors":[{"message":"The following field is invalid: file"}]}` (400). The test had passed on every run before part 2.

**Cause (from Payload 3.90.2's source and the production build output):**
- Payload's REST error handler (`routeError` → `formatErrors`) includes an error's `name` and `data` (where the per-field messages are) only if `err instanceof ValidationError` or `APIError`. Otherwise it returns `{ errors: [{ message }] }`, exactly the body CI received. So the hook ran and threw its message, but the details were dropped.
- `instanceof` failed because there were **two copies of Payload in one server process**. The production build bundles Payload into each server entry. The instrumentation entry has its own copy of Payload and of our config, Media hook included, in chunks separate from the API route's copy. That was confirmed by searching `.next/server/chunks` for Payload's `ValidationError` and the Media hook.
- `getPayload` caches its instance on a **process-wide global** (`global._payload`). So the instance created at boot (part 2) was also the one every route handler got. Its hooks threw the instrumentation copy's `ValidationError`, which the route copy's `formatErrors` did not recognise.
- Status codes and top-level messages survived, so only tests that read an error's details failed.
- **Q: do the boot-time `getPayload` and the route handlers share one instance?** Yes, they did, and that was the bug.

**Decision:**
- The boot check (`startPayloadAtBoot`) creates its own instance (`new BasePayload().init({ config })`), runs the startup check, and closes it (`destroy()`, also after a failed attempt). It never calls `getPayload`.
- Route handlers then start their own instance from their own bundle on the first request, as they did before part 2.
- The migrations have already run at boot, so the second start finds nothing pending.
- Expect **two `Database:` lines per server start**: one from the boot check, one when the first request starts the routes' instance.
- Retries are cleaner too: each attempt is a fresh instance with its own `onInit` and its pool closed.

**Tests that pin it:**
- The media test, unchanged.
- `tests/e2e-db/users.spec.ts` "a validation error keeps the details of the field that failed": a 400 from Payload's own field validation must keep the `roles` field path and a field-level message in `data.errors`. The test prints the status and body on every run.
- `tests/unit/boot.spec.ts`: `src/instrumentation-node.ts` never calls `getPayload`, and it destroys its own instance in a `finally`.

**Watch:** any other code that runs outside the route handlers and calls `getPayload` in the same process would hit the same problem. Examples: another `register()` step, or a job runner started at boot. Give it its own instance, or call it only from route code.

**Error names in the production build (2026-10-20):**
- The first version of that test also asserted `errors[0].name === 'ValidationError'`. It received `"A"`.
- **Why:** Payload sets an error's name from its class (`this.name = this.constructor.name`, `payload/dist/errors/APIError.js`), and the production build minifies class names. In `.next/server/chunks` the class is `class A extends h.f{…"error:followingFieldsInvalid"…}`. So error names are not stable in production.
- **The fix still works:** `formatErrors` only adds a `name` on its `instanceof` branch, which always includes `data`. The fallback branch of the part 4 bug had no `name` at all, so a name of "A" itself shows the error was recognised. The media tests (their message is only in `data.errors`) pass.
- **Rule:** never compare an error's `name` or `constructor.name`, in code or tests. Compare status codes, `instanceof` against the same copy of Payload, or our own `code` property (as `classifyStartError` does).
- **Checked on 2026-10-20:**
  - The only such comparison in `src/`, `tests/` and `scripts/` was this assertion. Other matches are Playwright project names or a document's `name` field.
  - The drafts scenario records `name: message` but only checks whether an error happened, and runs unbundled.
  - Payload's only runtime name comparison is `formatErrors`' Mongoose fallback, which our errors never reach.
- The Step 3 lockout rewrite (an `afterError` hook) must follow this rule.

**Depends on Payload 3.90.2 (re-check after every Payload upgrade, including Dependabot PR #17):** the part 4 fix relies on Payload internals that a release may change:
- `BasePayload` being exported, with `init({ config })` and `destroy()`;
- `getPayload` caching on the process-wide `global._payload`;
- `formatErrors` using `instanceof`;
- the adapter's `connect()` applying `prodMigrations` before `init` resolves;
- Payload being bundled separately into the instrumentation entry.

After an upgrade, before merging:
- read those parts of the new source;
- rebuild and check `.next/server/chunks` again;
- confirm in CI that the media and error-details tests pass, with two `Database:` lines per server start in the database test log.

## D-052 Staff sign-in and account safety: sessions, cookies, CSRF, lockout, last administrator (2026-10-21)

Step 3 plan commit 2, in seven code commits plus this one (`f881738`, `407ee4e`, `4b171f6`, `7a0caf7`, `4582f40`, `2f171dd`, `edf077a`, `71fa28e`). Each was tested in CI on the production build. The settings are pinned in the assembled config by `tests/unit/users-auth.spec.ts`.

### What Payload 3.90.2 does (read in its source)

- **Defaults:** `maxLoginAttempts` 5, `lockTime` 10 minutes, `tokenExpiration` 7200 s, sessions on, API keys off, cookie `SameSite=Lax`, HttpOnly always, `Secure` off.
- **Sessions:** the token check (`auth/strategies/jwt.js`) only looks for the token's session id in the account's `sessions`; it never reads the session's age. Each refresh extends the session again, so an active session never ended.
- **Password changes** end sessions already: an update that sets a password keeps only the caller's own session (`collections/operations/utilities/update.js`), and reset-password clears all. **A role change ended none.**
- **Failed sign-ins:** an unknown email or a wrong password gives "The email or password provided is incorrect."; a locked account gives "This user is locked…". Both 401, so the message showed whether an account exists.
- **CSRF** (`auth/extractJWT.js`): only cookie-authenticated requests are checked. The `Origin` header is compared as a string with the `csrf` list, to which Payload appends `serverURL` as written. Without `Origin`, `Sec-Fetch-Site` must be same-origin, same-site or none. The `Authorization` header is not checked.
- **`removeTokenFromResponses`** removes the token from REST and Local API login, me, refresh and reset-password. First-register signs in through the Local API login, so it returns no token and an empty cookie too.
- **Bulk update and delete** process their documents **in parallel** within one shared transaction (`collections/operations/update.js`, `delete.js`), unless the adapter's `bulkOperationsSingleTransaction` is on (it is off). A transaction always exists before `beforeOperation` runs, and `beforeOperation` runs before access is checked.
- The Local API `unlock` is typed as needing a password but reads only the email (`auth/operations/unlock.js`).

### Decision

| Setting | Value | Why |
|---|---|---|
| Token | 1 hour (`tokenExpiration: 3600`) | Short-lived; the admin refreshes it while in use (below). |
| Absolute session limit | 12 hours from sign-in (`limitSessionAge`, `src/lib/auth/session-cap.ts`) | A refresh is refused (403) unless the new token would end before 12 hours from sign-in, so no token outlives it. The start time is read from the database in the request's transaction. |
| Token in responses | never (`removeTokenFromResponses: true`) | Only in the HttpOnly cookie, out of reach of page scripts. |
| API keys | off (`useAPIKey: false`, explicit) | No long-lived credentials for staff. |
| Cookie | `HttpOnly`, `SameSite=Strict`, `Secure` when `NODE_ENV=production` (unchanged) | The admin is same-origin, so the cookie is never needed cross-site. |
| CSRF | `csrf: [origin of SITE_URL]`, and `serverURL` the same origin (`siteOrigin`, `src/lib/env.ts`) | Payload compares strings, so a `SITE_URL` with a trailing slash or path would have refused every cookie sign-in. Shown: with the raw value, the same-origin test failed. |
| `SITE_URL` in production | must be https; plain http only for localhost, 127.0.0.1, [::1] | `Secure` cookies and passwords never sent unencrypted. CI and the Docker check use localhost. |
| Lockout | 5 failures, 15 minutes | Slows password guessing; an administrator can unlock sooner. |
| Failed sign-in reply | one fixed 401 body for every failure (`genericLoginError`, an `afterError` hook) | It says nothing about whether the account exists or is locked. Decided by the endpoint (POST `/api/users/login`) and the status (`error.status`), never the error's class or name (D-051). Shown: without it, the locked replies differed. |
| Emergency unlock | `pnpm auth:unlock <email>` | For when no administrator can sign in. Same guards as `db:verify` (RUNBOOK 4.1). |
| Role change | ends every session of that account (`endSessionsOnRoleChange`) | The person signs in again under the new roles. Shown: before, the old session still worked. |
| Self-delete | refused (`isAdminNotSelf` delete access, plus a `beforeDelete` second layer) | Nobody removes themselves by mistake, alone or in a bulk delete. |
| Last administrator | the whole operation is refused (409) if it would leave none (`protectLastAdministrator`, `src/lib/auth/last-administrator.ts`) | Decided once per operation over **all** its targets, under a transaction-scoped advisory lock, because bulk documents run in parallel and the lock is re-entrant within a session. The signed-in caller is not counted as removed when access is enforced, because Payload already refuses their own role change and deletion. Also applies to trusted code. |

**Last administrator, shown in tests:**
- Two administrators demoting, or deleting, each other at the same moment: one 200 and one 409 in every one of 5 rounds, and exactly one administrator left.
- Without the rule, and again with the count but without the lock, the first round returned 200 and 200, leaving none.
- A REST bulk demote or delete matching every administrator leaves exactly the sender; the same through the Local API with a user leaves exactly that user.
- Trusted code removing every administrator is refused whole and changes nothing (rather than keeping exactly one: choosing who survives is not the code's job).

### What the admin panel does (observed 2026-10-20, temporary 5-minute token, not committed)

- **Refresh:** only on a page change in the token's last 2 minutes. Typing or scrolling does not count.
- **Warning:** otherwise a "Stay logged in" dialog opens 1 minute before the end ("Stay logged in" / "Log out").
- **At the end:** with no answer, it moves to `/admin/logout-inactivity`, then the login page.
- **First user:** after "create first user" the screen goes to `/admin` and then cleanly to `/admin/login`, with no error; the new administrator signs in. (This corrects the plan, which said first-register would still return a token.)

### Trade-offs and open items

- **Anyone who knows a staff email can lock that account for 15 minutes at a time.** Rate limiting (D-081) slows guessing but cannot prevent this: any per-account protection can be triggered by someone else. Two-factor authentication (Step 3 plan commit 6) makes a guessed password useless on its own. Keep at least two administrators; `pnpm auth:unlock` is the emergency route (RUNBOOK 4.1).
- **Timing:** unknown and locked accounts are answered faster than a wrong password, because no password hash is computed, so response time can still hint that an account exists. Rate limiting reduces how much can be learned this way; a constant-time reply is not implemented.
- **Strict cookies:** a link to `/admin` opened from email or chat (a cross-site navigation) arrives without the cookie, so the page shows the login screen until it is reloaded or the person signs in.
- **Open: unsaved work at sign-out.** The forced page change at the token's end, and the 12-hour limit's sign-out (a refused refresh, which goes straight to the inactivity page with **no** warning), can discard what someone typed in a long form. Decided 2026-11-23 (D-089): drafts with autosave, so work resumes after signing in again.
- **Unverified:** how the admin panel shows the last-administrator 409 (for example when demoting the last administrator from the edit screen).
- **Re-test with two-factor authentication:** Strict cookies must be checked again with the 2FA plugin (its verification cookie and redirects, plan commit 6).

### Watch (re-check after every Payload upgrade, including Dependabot PR #17)

This decision relies on Payload 3.90.2 behaviour that a release may change:
- the CSRF comparison in `extractJWT` and `serverURL` being appended to `csrf`;
- `afterError` receiving the original error, and the HTTP status being `error.status`;
- `beforeOperation` receiving `operation` (`update`/`delete` also for by-id), `overrideAccess`, and `args.id` or `args.where`, before access is checked;
- bulk documents processed in parallel in one transaction;
- the `sessions` array with `createdAt`, and refresh not checking a session's age;
- `removeTokenFromResponses` covering the Local API login (and so first-register).

The D-051 boot fix (its own `BasePayload` instance) still applies and has its own list in D-051.

## D-053 Staff password policy, enforced on every path that sets a password (2026-11-19)

(Numbered in order but written after D-054 to D-080: the code cited it from 2026-10-21.)

**Decision:** A staff password has 12 to 128 characters (code points) and must not contain "ogserc", the email's local part (if 3 or more characters) or any piece of it of 4 or more characters, and must not be in SecLists' 10,000 most common passwords (`data/common-passwords/`, MIT). The rules are in `src/lib/auth/password-policy.ts` and checked by `src/lib/auth/enforce-password-policy.ts` in three hooks on the Users collection:
- `beforeValidate` on create (including the first user) and on any update that sets a password, checking both the stored and the submitted email;
- `beforeOperation` refusing a bulk update (by query) that sets a password, whatever the password;
- `beforeOperation` on `resetPassword`, which finds the account by the same token query Payload uses next and checks the new password before Payload hashes it.

There is no exemption: trusted server code with `overrideAccess` obeys it too. If the common-passwords list cannot be read, passwords are refused (500), never accepted unchecked. Refusals are a 400 on the `password` path with fixed messages that never include the password.

**Why:**
- **Length over composition rules** (NIST SP 800-63B): a minimum of 12 and a list of known-bad passwords stop the guessable ones without forcing patterns staff then write down. The 128 maximum bounds hashing work; strings over 512 UTF-16 units are refused before they are counted.
- **A hook on Payload's own reset instead of a replacement endpoint** (the plan's first idea): Payload's `beforeValidate` on reset runs after it has already hashed the password, so a check there is too late, but `beforeOperation` sees the password first. Keeping Payload's endpoint keeps its token handling, expiry and session behaviour. With no valid token the hook does nothing, so Payload's own 403 follows and the reply never depends on the password. A refusal rolls the transaction back, so the same link works for a corrected password.
- **No bulk password changes:** one password for many accounts is never legitimate, and refusing it keeps every password check to one account at a time.
- **Tests:** unit tests for each rule; `tests/e2e-db/password-policy.spec.ts` for every REST path (create, own change, administrator change, email change, bulk, reset link, invalid link) and, through `tests/support/password-probe.ts`, the Local API with `overrideAccess`.

**Breach check (added 2026-11-19):** after every local rule passes, `src/lib/auth/breach-check.ts` asks Have I Been Pwned's Pwned Passwords range API whether the password has appeared in a data breach, and refuses it if so. Only the first 5 characters of the password's SHA-1 hash leave the server (k-anonymity); `Add-Padding` hides even the reply's size; no API key or account is needed; built-in `fetch` and `crypto` only, no new library.
- **Fails open:** if the service cannot answer within 3 seconds, or answers with anything but 200, the password is accepted on the other rules and a fixed warning (no password) is logged. A failure elsewhere must not stop staff from setting or resetting a password, and the common-passwords list still applies. A fail-closed check would turn an outage at a third party into a lockout here.
- **`PASSWORD_BREACH_CHECK=off`** skips it. The database tests set it (they never call the service; the check has its own unit tests with a fake fetch). The server warns at startup if it is `off` in production.
- **Privacy:** the 5-character prefix matches hundreds of unrelated hashes, so neither the service nor anyone watching learns the password. No account, email or other personal data is sent. The server needs outbound HTTPS to `api.pwnedpasswords.com`.

**Watch (re-check after Payload upgrades):** `resetPassword` calling `beforeOperation` with the plain password in `args.data` before hashing, and finding the account by `resetPasswordToken` and `resetPasswordExpiration` (Payload 3.90.2, `auth/operations/resetPassword.js`).

## D-054 First deploy: OGSERC's VPS with Docker Compose and Caddy, as a closed preview (2026-10-28)

(Written on `main` while Step 3 was unmerged. D-053, the Step 3 password policy, is written above.)

**Decision:** The owner asked to host the site on OGSERC's own VPS (AlmaLinux 8.10, 2 vCPU, 4 GB RAM, 100 GB SSD) at `ogserc.org.ng` before Phase 1 is complete. `docker-compose.prod.yml` runs the app, PostgreSQL 17 and Caddy 2.11.7 on that server. Until Step 3 is merged, `deploy/Caddyfile` closes `/admin` and `/api` (404), sends `X-Robots-Tag: noindex, nofollow`, and shortens HSTS to one day without `includeSubDomains`. The image is built on the server. `deploy/backup-db.sh` keeps 14 days of nightly `pg_dump` files. Steps are in RUNBOOK Sections 5 and 6.

**Why:**
- **What is deployed is `main`:** the design system and homepage. Staff sign-in is not ready for the internet: 2FA, rate limiting and the audit log are still to come, and the Users hardening (D-052) is on an unmerged branch. Public pages read through Payload's Local API inside the app and nothing public calls `/api`, so closing both paths at the proxy removes the whole staff surface without changing the app.
- **Caddy** (owner approved): one small config file, HTTPS certificates obtained and renewed automatically, HTTP to HTTPS redirect, HTTP/2 and HTTP/3. nginx with certbot does the same with more configuration and a separate renewal job. Swapping it later only changes this front door.
- **PostgreSQL on the VPS** instead of a hosted database: no extra cost, plain PostgreSQL (portability rules), and not reachable from the internet (no published port). The cost is that backups and off-server copies are ours to run (open item in RUNBOOK Section 6).
- **Building on the server:** the build needs no database (the Dockerfile sets placeholders), and pulling from a private registry would put a registry token on the server. 4 GB of swap covers the build's memory peak. If builds become slow or disturb the live site, build in CI and pull instead.
- **Short HSTS during the preview:** the app sends two years with `includeSubDomains`, which would make browsers refuse plain HTTP on every subdomain of `ogserc.org.ng` (webmail or a control panel, for example) for two years. The full header returns once every subdomain is confirmed to serve HTTPS.
- **noindex:** content is still placeholder ("[Sample, OGSERC to supply]"), and must not appear in search results as OGSERC's information.
- **File uploads:** none are possible while `/admin` is closed. The S3-compatible storage adapter still arrives with Step 4 (D-013).

**Not done here:** monitoring, off-server backups, a tested restore and spend limits remain step 13. Vercel stays possible: nothing in this change is VPS-specific inside the app.

## D-055 sharp falls back to WebAssembly on CPUs without x86-64-v2 (2026-10-28)

> **Did not fix the VPS: see D-056.** The WebAssembly build also needs a CPU feature (SSE4.1, for WebAssembly SIMD) that the VPS hides.

**Problem:** The first build on OGSERC's VPS failed while collecting page data: `Could not load the "sharp" module using the linuxmusl-x64 runtime. Unsupported CPU: Prebuilt binaries for Linux x64 require v2 microarchitecture`. Since 0.35, sharp's native Linux x64 binary refuses to load on a CPU that does not report x86-64-v2 (SSE4.2, POPCNT, SSSE3, CX16). The VPS's virtual CPU model hides those instructions. Next.js (image optimisation) and Payload (uploads) both load sharp, at build time and at run time, so building elsewhere would not help.

**Decision (owner approved):** Add `@img/sharp-wasm32` 0.35.5, pinned to the same version as `sharp`, as a direct dependency. sharp already tries it when no native binary loads (`dist/sharp.cjs`), so no code changes. On CPUs with x86-64-v2 (CI, developers, most hosts) the native binary still loads first and nothing changes.

**Checked:**
- `scripts/check-sharp-wasm.mjs` blocks every native sharp binary and resizes an image to AVIF and WebP. It passes from the repo and from `.next/standalone` (the bundle the Docker image ships: Next.js traces the package into it), and sharp fails with the VPS's error when the WebAssembly package is blocked too.
- CI runs the same check inside the built Docker image.

**Cost:** 9 MB in the image. WebAssembly image processing is slower than native, which matters only when an image is first resized (uploads, and the first request for each optimised size; Next.js caches the result). The package is by sharp's author, licensed Apache-2.0, LGPL-3.0-or-later (libvips) and MIT, the same as the native libvips packages already shipped.

**Better fix, still open:** ask the host to change the VM's CPU type to "host" or "x86-64-v2". Then native sharp loads again by itself. Keep the dependency anyway, so the site still runs on any x86 host (portability rules). **Remove it** only if every target host is confirmed to have x86-64-v2.

## D-056 Temporary: the VPS runs without image processing (`IMAGE_PROCESSING=off`) (2026-10-28)

**Problem:** D-055's WebAssembly fallback did not help. The next build on the VPS failed with `WebAssembly.Module(): Wasm SIMD unsupported`: sharp's WebAssembly build needs WebAssembly SIMD, which Node.js provides only on CPUs with SSE4.1. The VPS's virtual CPU hides even that (a generic model such as QEMU's `qemu64`). D-055's check blocked the native binary but ran on a CPU with SIMD, so it could not catch this. No sharp build can run on that CPU as configured, and building sharp from source is not possible on Alpine (libvips 8.17; sharp 0.35.5 needs 8.18.7 or newer). OGSERC has asked Truehost to change the CPU type ("host" or "x86-64-v2"); no answer yet.

**Decision (owner approved, to get the preview up):** A setting, `IMAGE_PROCESSING=off`, set only in the VPS's `.env`:
- `src/payload.config.ts` imports sharp only when the setting is on (importing it on that CPU throws) and otherwise starts Payload without it. Uploads would keep their original size and get no focal point; no uploads happen while `/admin` is closed (D-054).
- `next.config.ts` sets `images.unoptimized`, so images are served as they are instead of through the optimiser, which needs sharp. Next.js reads this at build time, so `docker-compose.prod.yml` passes it as a build argument as well as at run time.
- Everywhere else the setting is unset (on), and nothing changes.

**Cost:** the homepage serves its images at full size: hero photograph 142 KB (JPEG, not AVIF or WebP), wordmark 115 KB, crest 187 KB, instead of small optimised versions. This is against the low-bandwidth goal (NFR performance), acceptable for a closed preview only.

**Side effect:** sharp is now imported when Payload's config loads instead of at module import, so a host where sharp cannot load no longer fails the build: it logs the error and `/admin` and `/api` fail when first used. Normal hosts are unaffected.

**Checked:** `scripts/block-sharp-binaries.mjs` makes every sharp binary fail to load, as on the VPS. With it, a standalone build without the setting logs the VPS's error; with `IMAGE_PROCESSING=off` the build never mentions sharp, and the standalone server serves the homepage and every image without the optimiser. CI repeats this in the "Builds and serves without sharp" job.

**Undo when the CPU is fixed** (RUNBOOK Section 11): check `grep -cw sse4_2 /proc/cpuinfo` is above 0, remove `IMAGE_PROCESSING=off` from the VPS's `.env`, redeploy. Then remove this setting, its CI job and the helper, and decide on D-055's package (`@img/sharp-wasm32`): it helps only on CPUs with SSE4.1 but without x86-64-v2, which are rare, so removing it is likely.

## D-057 Real contact details and social links in the footer before the CMS exists (2026-10-29)

**Decision:** The footer summary, office address, phone, email and five social accounts (LinkedIn, Facebook, Instagram, X, TikTok) supplied by the owner replace their placeholders in `src/lib/placeholder-content.ts`. Email and phone are `mailto:` and `tel:` links in the footer and the homepage contact section. The footer shows the OGSERC wordmark on a white panel, because the green wordmark barely shows on the darkest-green footer. The social icons are outline marks added to `Icon.tsx` in its 24px, 2px-stroke style (shapes follow the common Lucide and Tabler outlines), so no icon library is added. Social links open in the same tab.

**Why:** The site is live as a preview (D-054) and `/admin` stays closed until Step 3 is merged, so staff cannot edit this yet. These are OGSERC's own published details, not invented content. This widens the D-028 exception only for these values. Step 4's seed must move them into the CMS, so the exception still ends at launch.

**Links as supplied, corrected:** the owner replaced the first LinkedIn link (admin-only) and Facebook link (a share link) with the accounts' own addresses. The Facebook address loses its redirect parameters and uses `www` instead of `web`. TikTok had no `https://`. A tracking parameter was removed from Instagram.

**Hero and favicon (same day):** slide 1's headline is OGSERC's tagline "Electricity for all in Ogun State", and its button reads "Learn more", with "about OGSERC" added for screen readers (WCAG 2.4.4), pointing to About Us (the "being prepared" page until About is built). The headlines on slides 2 and 3 were drafted for the owner to match their buttons. The introduction on slide 1 ("Transparent oversight and robust regulation of Ogun State's power sector.") reuses the words of OGSERC's footer summary. The favicon (`src/app/icon.png`) and home-screen icon (`src/app/apple-icon.png`) are the logo's "O" with the Ogun State map, cut from `public/brand/ogserc-logo.png`. At tab size the full wordmark would be unreadable. They are static files, so they need no image processing on the VPS (D-056).

**Tests:** the header-and-footer link test fetches only the site's own links and checks email, phone and social links by their form, so it never depends on another site being up.

## D-058 The office map loads only when the visitor asks (2026-10-29)

**Decision:** The office map (homepage contact section, and the contact page when it is built) is a panel with "Show map" and "Open in Google Maps". Google's embedded map (`www.google.com/maps/embed`, no API key) loads only after "Show map" is pressed, and focus then moves to it. Without JavaScript only the link shows. The link is OGSERC's own Google Maps link. The embed address uses the place it resolves to (OPIC Tower, 7.1344754, 3.3396073). Both are in `placeholder-content.ts` with the other contact details (D-057). Chosen by the owner over an always-loaded map or a link only.

**Why:** an always-loaded Google map adds roughly 1 MB on mobile data and sets Google cookies on every visit (which would need a cookie notice, FR-WEB-06). Loading on request keeps pages light (NFR performance), and nothing goes to Google unless the visitor chooses. No library is needed. The component is a small client component in `src/components/ui/OfficeMap.tsx`.

**Later:** the strict CSP (build step 12, D-011) must allow `frame-src https://www.google.com`. The privacy notice should say that showing the map loads content from Google. If OGSERC prefers the embed address from Google Maps' "Share > Embed a map", replace `embedUrl` only.

**Tests:** `tests/e2e/office-map.spec.ts` checks that no request goes to Google before the click (Google is never reached from tests; the embed is answered locally), that the map appears and takes focus after it, and that only the link shows without JavaScript.

## D-059 Contact page and enquiry form, before email sending exists (2026-10-29)

**Decision:** `/contact` (SRS 6.12) follows the layout the owner chose from a reference screenshot: a dark green header band ("Get in touch", "Contact OGSERC"), then Head office, Department contacts and Office hours cards beside a "Send a message" form, then the office map (D-058). OGSERC supplied the inbox (`info@ogserc.org.ng`), the consumer complaints address (`ccu@ogserc.org.ng`), the licensing and registration address (`registration@ogserc.org.ng`) and the hours (Monday to Friday, 8:00am to 5:00pm). The introduction and department descriptions were drafted and the owner agreed the enquiry types. Weekends and public holidays are shown as closed. No reply time is promised, because none was given. Content sits in `placeholder-content.ts` with D-057's details, for the step 4 seed.

**Form:** a server action (`src/app/(frontend)/contact/actions.ts`) with `useActionState`, so it works without JavaScript (full page load) and with it (focus moves to the result or to a GOV.UK-style error list). Validation is in `src/lib/contact/enquiry.ts` and runs on the server: name, email and message required, formats for email and phone, lengths, enquiry type from the list. Single-line fields have line breaks collapsed, so nothing typed can add an email header later. The browser's own validation is off (`noValidate`) so every visitor sees the same messages. Nothing typed is logged.

**Spam protection (owner's choice: invisible checks, not Cloudflare Turnstile):** a hidden trap field (a bot that fills it is told "sent" and nothing is kept), and a signed timestamp issued with the page (`src/lib/contact/form-token.ts`, an HMAC with a key derived from `PAYLOAD_SECRET`). A form sent within 3 seconds, after 24 hours, or with a changed token is asked to send again, keeping the message. The page therefore renders per request (`connection()`).

**Sending (owner's choice: decide later):** no email is sent yet. A valid message gets "the online form cannot send messages yet" and an "Email your message" `mailto:` link that carries the subject and message, so nothing typed is lost. Rate limiting is also deferred: there is nothing to limit until the form sends. **Before sending is switched on**, the sending slice must add rate limiting (CLAUDE.md security rules), a configurable inbox in an environment variable (FR-CNT-02), the confirmation message, and the domain's SPF, DKIM and DMARC (launch checklist item 13). The choice is between OGSERC's Microsoft 365 (SMTP AUTH on one mailbox) and a sending service.

**Measured (D-041):** the homepage's JavaScript went from 186.0 KB to 186.5 KB gzipped with the map component (production build). The contact page adds nothing to the homepage.

## D-060 The first Order, published before the Documents collection exists (2026-10-29)

**Decision:** OGSERC's first Order, *Order on the Commencement of Operations of the Commission and the Mandatory Registration of Licensees and Electricity Operators in Ogun State, 2026* (OGSERC/ORD/2026/001), is published at `/regulatory-instruments/orders-and-directives/ogserc-ord-2026-001`. A listing page (`/regulatory-instruments/orders-and-directives`) shows it as a card. Both follow the reference screenshots the owner supplied, with OGSERC's design system. The owner chose this over waiting for Step 3 and the Documents collection (option A). The documents are listed in `src/lib/documents/catalogue.ts`, a temporary exception like D-028. Its fields follow FR-DOC-02, so step 6 can move each entry into the CMS unchanged. Only non-draft documents are ever listed or served.

**The files:**
- **Signed copy.** OGSERC's scan is 20 pages, 14.3 MB, with no text layer. The site serves a 150 dpi copy built from the same page images (2.5 MB, checked legible, with the title and language set in the PDF properties) at `public/documents/orders-and-directives/ogserc-ord-2026-001.pdf`. The full-resolution scan is not in the repository: it would add 14 MB to git history for good. It can be offered once object storage exists.
- **Full text.** It comes from OGSERC's Word file. A conversion script turned it into structured blocks (headings, sub-paragraphs, the definitions list, the schedule tables, the signatories) in `src/lib/documents/text-ogserc-ord-2026-001.ts`. The text was compared with the signed scan: dates, every fee in Schedule 3, the filing email and the wording match. The word count of the page text equals the Word file's, apart from the title lines shown in the page header and Word's formatting codes. Two paragraphs split by page breaks in the Word file (8(5) and 18(5)) are joined. The wording must not be edited by hand; corrections come from OGSERC as a new file.
- **Not committed.** Neither the Word file nor the original scan is committed. Both stay in the git-ignored `incoming/` folder.
- **Signatures.** The signed copy shows the signatures of the Chairman/CEO and the Secretary, and initials on every page. The owner confirmed OGSERC is content for it to go online, as paragraph 27 of the Order requires publication on the website. The web text lists the signatories' names and roles, not their signatures.

**Page design and how it differs from the reference:**
- **Status.** Status uses the SRS set (Published, Superseded, Revoked), not "Active".
- **No download counts.** These would need visitor tracking (FR-WEB-07 allows only privacy-friendly analytics).
- **Summary.** The summary is paragraph 1 (Citation) of the Order itself, so nothing is written for it. "Questions?" points to `registration@ogserc.org.ng`, the address paragraph 10(2) gives for filings and enquiries.
- **PDF preview.** It shows only at 1024px and wider (`PdfPreview.tsx`, with Hide and Show): most phone browsers cannot show a PDF in a page, and a phone should not download 2.5 MB unasked. Phones get Open and Download buttons.
- **Full text.** It has a Contents list and anchors for each Part, paragraph and Schedule (`#paragraph-10`). Its tables scroll sideways on narrow screens inside a focusable region.
- **Category sidebar.** It lists the eleven SRS Regulatory Instruments categories from `navigation.ts`, with counts. It is a sideways-scrolling row of pills on phones.
- **Not yet built.** Filters (FR-DOC-04) and related documents wait for more than one document (step 6).

**Shared pieces:** the dark header band (`PageBand`) and white sidebar cards (`Panel`) are now components, also used by the contact page.

**Found in review:** at 360px both pages first scrolled sideways (about 1,400px wide). The hidden screen-reader count in each category pill is positioned absolutely; with no positioned ancestor it escaped the scrolling row. The grid column also grew to fit the row. Fixed with `relative` on the links and `min-w-0` on the columns. A test now checks that neither page scrolls sideways at 360px.

**Later:** the strict CSP (step 12) needs `frame-src 'self'` for the preview. Site search (step 10) should index the full text, which is why the text is kept as data, not only in the PDF.

## D-061 "Our Mission" becomes "Vision, Mission & Values", one page (2026-10-29)

**Decision:** The About OGSERC menu item "Our Mission" (SRS Section 4) is renamed **Vision, Mission & Values** and opens one page at `/about/mission`. The page shows OGSERC's vision, mission and five values (PRIDE: Predictability, Responsiveness, Integrity, Data, Excellence), with anchors `#vision`, `#mission` and `#values`. The owner supplied the wording, and it is used as given, except that each value's description starts with a capital because it stands on its own. The menu keeps four items. The content sits in `placeholder-content.ts` with the other OGSERC-supplied details (D-057), for the step 4 seed.

**Why:** the owner first suggested adding "Our Vision" beside "Our Mission", with both opening the same page. That would put two menu links to one page, which can look like a mistake, and screen-reader users hear two different link names for the same place. One item named for everything on the page avoids both. The three statements are short and read best together.

**Sitemap change note (SRS 2.5):** this changes the wording of the approved Section 4 sitemap; no page was added or removed. OGSERC to confirm in writing with the other sitemap items at sign-off.

## D-062 Homepage: real updates only, Tenders and Events hidden, taller hero on phones (2026-10-30)

**Decision:** Following the owner's review of the live preview:
- **Latest updates** shows only real items. The six sample news cards are gone. The one item is Order OGSERC/ORD/2026/001, linking to its page. The registration forms come next. The items sit in `latestUpdates` in `placeholder-content.ts` until the News collection exists (step 9). With a single item, the row has no focusable scroll region (there is nothing to scroll to) and the card fills a phone's width. From two items on, the scroll-snap row (D-030) comes back on its own.
- **Tenders** and **Events** are hidden from the homepage until OGSERC has real ones. The components and sample data stay, so bringing them back takes one line each in `page.tsx`. FR-WEB-02 lists both sections, so they must return or be signed off as removed before launch.
- **Hero** is at least 70% of the small viewport height (`70svh`) on phones, with the slide content centred vertically. From 640px up it keeps its content height. `svh` rather than `vh`, so the hero does not jump when the mobile browser's address bar hides.

- **Public notices** keeps its section but shows only real notices: the Order's publication on the website (30 October 2026), linking to the Order. The second notice, that the registration forms are available to download, is added when the forms are published, so the site never announces something it does not have yet.
- **Added with the forms (D-063):** a Latest updates card and a Public notice for the registration forms, both linking to `/regulatory-instruments/forms`. With two updates the scroll-snap row is back.
- **"View all news"** still points to the news page, which step 9 builds (owner's choice).

## D-063 Registration forms as static Word files, before the Documents collection exists (2026-10-30)

**Decision:** The eleven registration forms (REG-01A to REG-01K, Version 2026.1) under the Commencement and Registration Order (OGSERC/ORD/2026/001) are published at `/regulatory-instruments/forms` as static Word files in `public/forms/registration/`, with OGSERC's exact file names. The page shows the Registration Form Selection Guide as text first, then the forms A to K, each with one Word download, then how to submit. The source files are kept unchanged in `docs/source/` (the guide's Word file and its verbatim Markdown text). They are only for the record and the tests; the page does not read them, and Docker leaves `docs/` out of the image.

**Why:** the Order is in force from 2 November 2026 and operators need the forms now. The Documents collection (step 4) does not exist yet. This follows D-060 (the Order as a static PDF).

**Rules, from the owner:**
- **Two ways to submit, no other:** by hand at the Commission's Registry, or by email to `registration@ogserc.org.ng`. The page never mentions an online portal. Paragraph 24 of the Order says the Commission *may* issue one; that is the Order's own text, on the Order page only.
- **Word only.** No PDF versions and no preview in this round, on purpose. Both can be added later (a PDF per form, and D-060's desktop preview).
- **The guide is text on the page only.** No download of the guide, and no Word or PDF version of it on the site. Its wording, amounts and paragraph references are used exactly as in `docs/source/registration-guide.md`, and a test compares the page with that file. Its closing italic line ("Forms are available from…") is left out; the "How to submit" box replaces it.
- **Link text** uses each form's own title in sentence case (form D: "Generation of 1 MW to below 10 MW"). "Who it is for" uses the guide's wording ("1 MW to less than 10 MW"). Both are OGSERC's.
- **Sizes** are read from the files when the page is built, never typed in.
- **Guide table on phones:** below 640px each row shows as a card (the category letter large, then "Who registers", "Form" and "Fee" with small labels). The table keeps its caption (the guide's subtitle), `<th scope>` cells and explicit table roles, because some browsers drop table semantics when rows change display; the header row stays for screen readers only, and the small labels are hidden from them so nothing is read twice. Each form code links to that form's entry (`#reg-01c`). From 640px it is an ordinary table.
- **Office hours** on the page reuse the contact page's 8:00am to 5:00pm (owner, 2026-10-30).
- **Registry address** uses the guide's wording, "5th and 6th Floors, OPIC Building, Oke-Ilewo, Abeokuta". The footer's "Floors 5 & 6, OPIC Towers" is also correct (owner); they need not match.

**Exception to lowercase URLs (CLAUDE.md Conventions):** the download addresses keep OGSERC's file names, with capitals and underscores, for example `/forms/registration/OGSERC_Form_REG-01C_Generation_10MW_and_above.docx`. The rule is for page addresses; these are file addresses, and the owner asked for the names unchanged so the downloaded file matches the Registry's copy.

**Step 4:** the forms move into the CMS Documents collection, category Forms. The same public download addresses must keep working, or redirect permanently to the new ones, because they will be shared in emails and letters. `*.docx` is marked binary in `.gitattributes` so git never alters the files.

## D-064 About Us, Our History and OGSERC's Structure, before the Pages collection exists (2026-11-01)

**Decision:** The remaining three About OGSERC pages go live with text the owner supplied on 2026-11-01: `/about` (About Us), `/about/history` (Our History) and `/about/structure` (OGSERC's Structure). The text sits in `placeholder-content.ts` (`aboutUs`, `ourHistory`, `ogsercStructure`) beside the vision and mission (D-061), for the step 4 seed. All four About pages share a row of section links under the page band (`AboutNav`), so a visitor can move between them without reopening the menu.

The text is used as given, except for these changes, all confirmed by the owner on 2026-11-01:
- **Typo:** "Executive Chaiman" is corrected to "Executive Chairman".
- **Division name:** the text lists "Legal, Licensing, Consumer and Consumer Affairs"; the organogram says "Legal, Licensing and Consumer Affairs". The page uses the organogram's name.
- **Short titles on "What we do"** (Licensing, Tariffs, The Ogun State Electricity Market, Performance, Consumer protection, Regulations, codes and standards) are ours, drawn from each item so the cards can be scanned. OGSERC can still change them.
- **Key dates** on Our History repeat the dates already in the text, as a timeline. Nothing is added.

**Organogram:** drawn in HTML from the owner's organogram image, not shown as the image. Headings and lists are read by screen readers and by site search, scale to a 360px phone, and need no alt text that could fall out of step. The Office of the Chairman (one of the five divisions in the text) holds the three units the organogram draws beside the Chairman / CEO: Internal Audit, Public Affairs and Stakeholder, and Registry (confirmed by the owner). Unit names are copied as drawn (for example "Engineering Standard", "Finance and Account").

**Still to come (SRS Section 4):** the Structure page is to cover commissioners and management too. The owner has put this on hold (2026-11-01), so no placeholder people are shown until they ask for it.

## D-065 Public Notices in the Media Center menu, and the registration notice (2026-11-01)

**Decision:** Media Center gets a fifth menu item, **Public Notices**, after News, at `/media-center/notices`. It lists OGSERC's notices newest first, and each notice has its own page at `/media-center/notices/<slug>`. The first is OGSERC's public notice "Commencement of Operations and Mandatory Registration of Electricity Operators" (issued at Abeokuta, 26 October 2026, under Order OGSERC/ORD/2026/001). The homepage's Public notices and Latest updates list it first, and its "View all notices" link now opens the list. The notices sit in `src/lib/notices/public-notices.ts` until build step 9 brings the Announcements collection (FR-NEWS-03); the step 4 seed must carry them over.

**Why a menu item:** the owner first asked for the notice under News. The document is a public notice, the homepage already has a Public notices section with a "View all notices" link, and FR-NEWS-03 makes "public notice" a category of its own. Putting notices under News would mix them with news stories. A Public Notices page that only the homepage links to would be hard to find again. The owner chose the menu item.

**Sitemap change note (SRS 2.5):** SRS Section 4's Media Center lists News, Tenders, Events, Photos & Videos. This adds Public Notices. OGSERC to confirm in writing with the other sitemap items at sign-off (see D-061).

**The text is the notice as issued**, except:
- "license" is spelt "licence", to match the Order and the rest of the site (owner, 2026-11-01). "licensed" and "licensee" are unchanged.
- The semicolon before the bank details is a colon.
- The bank details get a heading, "Payment details", so the page's sections can be navigated.

Every date, deadline, fee, penalty and threshold in the notice was checked against the Order's text on the site, and all match. The notice's "transfer of oversight ... on 23 June 2025" matches the Order's recital 4.

**Bank accounts:** published at the owner's request (2026-11-01), digit for digit as in the notice: Zenith Bank 1313352257 (processing fees) and Sterling Bank 0150934805 (administrative charges), each "50% of Applicable Registration Rate". A test checks both numbers, so a later edit cannot change them by accident. They are shown as one card per account rather than a table, because a five-column table does not fit a 360px phone.

**Dates:** the homepage lists sort by the date the notice went on the site (1 November 2026), as the earlier homepage notices do. The notice's own pages show the issue date, 26 October 2026.

## D-066 Forms page: bank accounts before the rules, contact person hidden (2026-11-02)

**Decision:** At the owner's request, the Forms page shows OGSERC's two bank accounts for registration fees in a **Payment details** box inside the selection guide, after the table and before "Rules for choosing". The accounts come from the registration notice's data (D-065), so the two pages always show the same numbers. A shared `BankAccounts` component draws both. The account name, account number and bank are bold, and the number is large, so they are hard to miss. The box has a gold border and links to the notice, so it reads as separate from the guide's own text (Form REG-GUIDE, which stays word for word as OGSERC's source, D-063).

The "Contact person" line in How to submit is hidden until OGSERC names one: `formsSubmission.contactPerson` is `null`, and setting a name shows the line again.

Tests check that the five values are bold (font weight 700), that the box comes between the table and the rules, and that the rules still match the source.

## D-067 Resources > Downloads lists every file on the site (2026-11-02)

**Decision:** `/resources/downloads` lists every document and form the site offers, to download, grouped by document type. Today that is Forms (REG-01A to REG-01K, Word) and Orders & Directives (Order OGSERC/ORD/2026/001, signed PDF). Each entry shows its reference or form code, file type and size, and its date and status (documents) or version (forms). It links to its own page: the document page, or the form's entry on the Forms page.

**How it stays complete:** the page has no list of its own. `src/lib/downloads.ts` reads the documents catalogue and the registration forms, the same data their pages use, and groups them by the Regulatory Instruments categories in menu order, leaving empty groups out. A new document added to the catalogue appears under its category on both its category page and Downloads, with nothing else to update. In build step 4 both sources move into the Documents collection, and the page reads that instead (FR-CMS-02 lists Downloads as a CMS section).

**Categories** are the Regulatory Instruments menu's (Rules & Regulations, Energy Caps, Guidelines, Forms, …, Orders & Directives), so a document has the same type everywhere on the site. A test compares the page's downloads with every PDF, Word and Excel file under `public/documents` and `public/forms`, so a file published elsewhere but missing here fails the build.

**Accessibility:** each Download button's accessible name names the file ("Download REG-01C (Generation of 10 MW or more), Word, 406 KB"), starting with its visible text, so the twelve buttons are told apart by screen readers and voice control.

## D-068 Media Center > News lists the Latest updates, before the News collection exists (2026-11-02)

**Decision:** `/media-center/news` is live. It lists every item in the homepage's Latest updates (`latestUpdates` in `placeholder-content.ts`), newest first, as cards in a grid: today the registration notice (D-065), the registration forms and Order OGSERC/ORD/2026/001. Each card links to the item's own page. The menu's News item and the homepage's "View all news" link now open it.

**Why:** after the registration notice went live under Public Notices, the owner noticed that News still showed "This section is being prepared". The notice was first meant for News. The Latest updates items are already the site's news (the comment on `latestUpdates` says build step 9 moves them into the News collection), so News shows them rather than repeating them in a second list. The registration notice therefore appears on both News and Public Notices; it has one page, under Public Notices.

**Adding news until step 9:** add an entry to `latestUpdates`. It appears on the homepage and on News. In build step 9 the page reads the News collection instead (FR-NEWS-01: author, category, featured image, attachments), and the branded image placeholder gives way to real photographs.

## D-069 News stories have their own pages, with a photo gallery (2026-11-16)

**Decision:** news stories live in `src/lib/news/news-articles.ts` until build step 9 brings the News collection (FR-NEWS-01). Each story has its own page at `/media-center/news/<slug>`: the title band with the date, the first photograph leading the story, the text (paragraphs and an optional highlighted list), then the other photographs as a gallery. Stories feed the homepage's Latest updates and the News page (D-068), where their card shows the lead photograph instead of the branded placeholder. The first story is "OGSERC Visits NERC to Strengthen Regulatory Collaboration" (13 November 2026), with seven photographs, text as supplied by the owner. Only the title's capitals were changed to title case.

**Photographs:** resized and re-encoded before commit (full size up to 1600px wide, and a 640px thumbnail for cards and the gallery), with their metadata removed. The VPS serves images as they are (`IMAGE_PROCESSING=off`, D-056), so small pages need small files in the repo. There are no captions or names (owner). Each photo has a plain description as alt text that does not guess who is who.

**Gallery:** each thumbnail is a link to the full-size photo, so without JavaScript it simply opens the image. With JavaScript it opens a viewer: a native modal `<dialog>` like the menu drawer (D-036), with previous and next buttons, arrow keys, Escape, a close button, a click outside the photo to close, Tab kept inside, page scroll locked and focus returned to the thumbnail. It fades in with `@starting-style`, and the fade is skipped for reduced motion. Its CSS is in `globals.css` (D-041). The client JavaScript loads only on story pages.

**Adding a story until step 9:** put the photos through the same resize (full and `-thumb`), add them under `src/assets/news/<slug>/`, and add an entry to `newsArticles`. The step 4 seed must carry the stories and their photos into the CMS.

## D-070 Order OGSERC/ORD/2026/002, the transitional adoption of NERC instruments (2026-11-16)

**Decision:** OGSERC's second Order, *Order on the Transitional Adoption of NERC Regulatory Instruments in the Ogun State Electricity Market* (OGSERC/ORD/2026/002), is published at `/regulatory-instruments/orders-and-directives/ogserc-ord-2026-002`, beside Order 001 and in the same way (D-060). It should have gone up with Order 001; the owner supplied the signed copy on 2026-11-16.

**Dates come from the signed copy.** It was made on 2 November 2026 ("Dated at Abeokuta this 2nd day of November 2026", page 9), and paragraph 2 says it takes effect on 3 November 2026. The owner first asked for 26 October and 2 November, to match Order 001. They agreed 3 November once paragraph 2 was pointed out, but still wanted 26 October as the date made. The site shows 2 November because the signed instrument on the same page says so, and the site must not show a regulatory instrument as published before it was signed. If OGSERC issues a corrected signed copy, the dates follow it.

**The files:**
- **Signed copy.** OGSERC's scan (HP Scan, 11 pages at 200 dpi, 3.4 MB, no text layer) is served as supplied. Unlike Order 001 it was small enough not to need a reduced copy.
- **Full text.** No Word file was supplied, so the text was typed from the scan and checked against it page by page. It keeps the Order's own spelling and slips as signed: "license", "regularization", "allow a state set up" (recital B), "Option B:" in paragraph 12(4), paragraph 17(2) ending at item (e) with "; or", and Schedule 1's note that "The Check column is for the legal team and is removed before signature". Schedule headings use Order 001's form ("Schedule 1: Adopted instruments" with "(Section 5)" beneath), so they get `#schedule-1` anchors and a Contents link. If OGSERC supplies the Word file, compare the text against it.
- **No "Questions?" box.** The Order names no address for enquiries.

**Homepage and News (owner, 2026-11-16):** Order 002 is a Latest update (so it is also on News) and a homepage public notice. Both are dated 2 November 2026, the Order's own date, as Order 001's update carries 26 October. The notice is worded as the Order's title, not "is now published", because the date shown is the Order's date, not the day it went online.

## D-071 Consultation: paper OGSERC/CP/2026/001 and the draft State Grid and OGEM Order (2026-11-17)

**Decision:** Regulatory Instruments > Consultation is built (`/regulatory-instruments/consultation`) and lists OGSERC's first consultation: Consultation paper OGSERC/CP/2026/001, *Regularization of Unlicensed Electricity Distribution in the Sagamu Interchange, Ota and Agbara Areas, and Gas Supply for Embedded Generation*, and the draft Order it consults on, *Order on the Establishment of the Ogun State Grid and the Ogun Electricity Market, Gas Supply for Embedded Generation Connected to the State Grid, and the Regularisation of Unlicensed Distribution and Third-Party Investment in Industrial Distribution Zones in Ogun State*. Each has its own page. They sit in `catalogue.ts` like the Orders (D-060), and Downloads picks them up.

**Consultation details (FR-DRAFT-01, FR-DRAFT-02).** Documents can now carry a `consultation` field: closing date, hearing, email, hand-delivery address and subject line. A document with one shows a "Have your say" panel first in its sidebar, and a "Comments by" badge on its card and page. The email link pre-fills the paper's subject line. Comments go by email or by hand only; there is no online form (Phase 2). The badge states the closing date, not "open" or "closed", because the pages are static and a computed state would go out of date.

**Taken from the documents, not supplied separately.** The owner said there was no consultation date, but the paper gives one: issued 16 November 2026, responses by 30 November 2026, hearing in Abeokuta on 3 December 2026 (cover, document control table, "How to respond", Section 13). The site shows those. The owner gave `info@ogserc.org.ng` for comments, which matches the paper.

**Status of the draft.** The draft Order is listed with status Published: in FR-DOC-02 and the CMS, "draft" means not yet public, and drafts are never served (D-060). It shows as a draft through its type ("Draft Order"), its reference, and its own cover wording as the summary: "Not yet made by the Commission; no legal effect."

**Shown as printed.** The draft's cover leaves its numbers blank ("OGSERC/ORD/2026/[●] (draft)", "Consultation Paper OGSERC/CP/2026/[●]"), and the site shows them that way. The owner is content with this. The paper calls it Order No. OGSERC/ORD/2026/003, and the draft's paragraph B.1 names CP/2026/001.

**Files.** Both are Word exports with a text layer (24 and 63 pages, 1.0 and 1.3 MB). No full text is typed into the site this time: site search (step 10) can index the PDFs' text layer. The paper is served as supplied.

**One correction to the draft, at the owner's request.** Article 47.3 (page 50) gave `info@ogserc.gov.ng`; the owner confirmed it should be `info@ogserc.org.ng` and asked for it to be fixed. No Word file was supplied, so the PDF was corrected as a standard incremental update: page 50's content stream is appended with "gov" changed to "org", and a new cross-reference section points back to the original. Every original byte is kept, and nothing else changed. It is not an email link, so no link needed changing. Checked: the text layer reads `info@ogserc.org.ng`, the file still has 63 pages, and page 50 renders cleanly. OGSERC's Word source still has `.gov.ng`, so it should be corrected there before the final Order. The original file is kept in the git-ignored `incoming/` folder.

**Shared pieces.** The Orders listing and document page are now `DocumentCategoryPage` and `DocumentDetail`, used by both categories. Document pages now show related documents (FR-DOC-03), and the paper and the draft link to each other.

**Homepage and News (owner, 2026-11-17):** the consultation is a Latest update (so it is also on News) and a homepage notice in the "Consultation notice" category (FR-NEWS-03). Both link to the paper's page and are dated 16 November 2026, the date of issue. At the owner's request the update card has a graphic instead of the branded placeholder (`src/assets/updates/consultation-cp-2026-001.jpg`, 960×540, 56 KB, no metadata). It combines hero photo 2 under a deep-green overlay, the two documents' cover pages (rendered with pdf.js), the gold bolt, "Public consultation", "Have your say" and the closing date. Like every card image it is decorative (empty alt): the card's title and summary carry the same information.

**Raised with the owner, left as supplied (owner, 2026-11-17):** the paper is version 2026.2 and the draft 2026.1. The paper's recovery terms differ between sections: 42 instalments after a six-month moratorium (summary, Q12 "48 months"), but 60 months with 54 instalments in Section 6. Its compensation look-back reads "[6] years" in Section 6 and "5-year" in Q9. Some bracketed blanks remain ("[60] days", "[60] months"). Section 2 has a slip: "It particularly from five groups". Corrections come from OGSERC as new files.

## D-072 Next.js 16.4.3 to 16.4.6 for GHSA-mfr8-8qww-v76h (2026-11-17)

**Decision:** `next` and `eslint-config-next` go from 16.4.3 to 16.4.6, the latest patch release. 16.4.3 is affected by GHSA-mfr8-8qww-v76h (moderate): information disclosure across root params when a `'use cache'` function is called through `unstable_cache()`. It is fixed in 16.4.5. The site does not use `unstable_cache`, but Next.js 16.4.3 stopped `next dev` and `next build` with a security notice that only a retry got past. That would break CI and deploys, so the upgrade could not wait.

**Checked:** Payload 3.90.2 accepts Next.js `>=16.3.3 <17.0.0`. Lint, typecheck, build (no security notice) and the full Playwright suite against the production build pass. `pnpm audit` no longer lists the advisory. No code changes were needed.

## D-073 A consultation's documents appear together on each of their pages (2026-11-17)

**Decision (owner, 2026-11-17):** the paper and the draft Order work together, so each page now has a "Documents in this consultation" section showing both files, the page's own document first: what each one is, its reference and file details, Open and Download, and a link to the other's page. Before, the homepage card led to the paper's page, where the draft Order showed only in the sidebar's Related documents. The sidebar panel stays (FR-DOC-03). A document belongs to a consultation when it carries the same `consultation` details (`consultationDocuments` in `catalogue.ts`).

**Previews start closed on consultation pages (owner).** Showing two inline PDFs at once would download 2.3 MB before anyone asked. On these pages each preview starts closed and loads its PDF only when "Show preview" is first pressed. Orders keep their preview open, as before (D-060). With two files on a page, the Open, Download and preview buttons name their file for screen readers (for example "Show preview of Draft Order for consultation, version 2026.1"), and each preview has its own id.

## D-074 Legal pages: Privacy Policy and Terms of Service only (2026-11-17)

**Decision:** The footer's legal links are **Privacy Policy** (`/privacy-policy`) and **Terms of Service** (`/terms-of-service`). At the owner's request, the Cookie Notice, Accessibility Statement and Sitemap links are removed. Both pages carry OGSERC's text as the owner supplied it on 2026-11-17, word for word, in `src/lib/legal/legal-pages.ts` until build step 4 moves them into the Pages collection (the seed must carry them over). One `LegalPageView` component draws both: title band, "Last updated", then numbered sections. The contact sections link the address from `contactDetails`, so it stays in step with the footer.

**Cookies:** FR-WEB-06 asks for a cookie notice only if non-essential cookies are used. Today none are: analytics is to be cookie-free (FR-WEB-07) and the Google map loads only when a visitor asks for it (D-058). The owner chose to cover cookies as a section of the Privacy Policy rather than a page of its own. OGSERC's text has no cookies section yet, so section 7 "Cookies" shows "[Sample, OGSERC to supply]" and the supplied "Contact Us" becomes section 8. That placeholder must be replaced before launch.

**Accessibility and Sitemap:** dropping the Accessibility Statement removes a page, not the commitment: the site still meets WCAG 2.1 AA (NFR, every page tested with axe). Dropping the human-readable Sitemap link does not affect `sitemap.xml` for search engines (build step 11).

**For OGSERC's legal advisers to review (not changed on the site):** the text describes features that come in Phase 2 (accounts and login details, complaints, petitions, uploads), and the Privacy Policy does not yet mention the Nigeria Data Protection Act 2023, a retention period, or the other NDPA rights (access, deletion, objection, complaint to the NDPC), which NFR-SEC-19 and the SRS's privacy requirements expect to be confirmed with them.

**SRS change note (SRS 2.5):** FR-WEB-06 and SRS Section 4's footer list Privacy Policy, Terms of Service, Cookie Notice, Accessibility Statement and Sitemap. This keeps the first two. OGSERC to confirm in writing with the other sitemap items at sign-off (see D-061).

## D-075 Main menu: User Profile removed, Consumer Complaint last (2026-11-17)

**Decision (owner):** the main menu has six items: About OGSERC, Regulatory Instruments, Mandate, Media Center, Resources, Consumer Complaint. **User Profile** is removed, because it and Consumer Complaint lead to the same consumer complaint portal; Consumer Complaint stays and moves to the end. Its link still goes to "This section is being prepared" until the Consumer Complaint page is built.

**Scope:** online complaint submission, tracking and user accounts are Phase 2 (SRS Section 5). In Phase 1 the Consumer Complaint page gives information only (how to complain, what to include, contacts), per CLAUDE.md. The portal is to be planned with the owner before any Phase 2 work starts.

**Layout:** with six items the menu bar has more room at 1024px; the overflow and wide-fallback-font tests (D-032) still run against it.

**Sitemap change note (SRS 2.5):** SRS Section 4 lists seven main-menu items, with Consumer Complaint fourth and User Profile seventh. OGSERC to confirm in writing with the other sitemap items at sign-off (see D-061).

## D-076 Audit: GHSA-fc5q-39xc-vjpf (picomatch) ignored until a fix exists (2026-11-17)

**Decision:** advisory **GHSA-fc5q-39xc-vjpf** (`picomatch` <=4.0.7, high: a crafted glob pattern with repeated extglobs can make matching very slow, ReDoS) is added to `pnpm.auditConfig.ignoreGhsas` in `package.json`, as GHSA-vfj7-8cjw-p6xm (`braces`) was at scaffold time. Published on 2026-11-17, it turned the CI audit red on every branch, `main` included.

**Why ignoring is safe for now:** no patched version exists (`patched: <0.0.0`), so no update or override can fix it. `picomatch` is reached through ESLint (`eslint-config-next`), `sass`'s file watcher (`chokidar`) and Payload's type generator (`json-schema-to-typescript`). All of these match glob patterns written in our config and code. No visitor input, form field or URL ever becomes a glob pattern, so the website cannot be slowed down this way.

**Remove the ignore** as soon as a fixed `picomatch` is released, and update the packages that bring it in (or add a pnpm override).

## D-077 Visitor statistics: Umami, self-hosted on OGSERC's server (2026-11-18)

**Decision (owner, 2026-11-18):** the site counts visits with **Umami 3.5.0**, run as a fourth container in `docker-compose.prod.yml` on OGSERC's VPS (FR-WEB-07). This brings forward part of build step 11.

**Why Umami, and why on OGSERC's server:**
- **Privacy:** it sets no cookies and builds no visitor profiles, so no cookie banner is needed (D-074).
- **Data location:** the data stays on OGSERC's own server rather than with a foreign provider, which keeps the Nigeria Data Protection Act position simple.
- **Cost:** it is free and open source.
- **Portability:** it needs only PostgreSQL, which the server already runs.
- **Alternatives:** Plausible or Umami's hosted service would need no upkeep, but they hold the data abroad and cost money.

**What it records:**
- pages viewed;
- the referring site;
- browser, operating system, device type, and country (from the IP address);
- words typed into site search, which the owner chose to keep, because they show what people look for.

It does not record names, accounts or form contents, and staff pages are never tracked: the script is only in the public layout. Browsers that send Do Not Track are not counted at all (`data-do-not-track`).

**How it is wired:**
- **No outside domain:** Caddy serves the tracker at `/pulse/p.js` and the endpoint it reports to at `/pulse/e` on the site's own address. Pages therefore load nothing from another domain, and the strict CSP (step 12) needs only `'self'` for it. The neutral names also mean fewer visits go uncounted because of ad blockers.
- **Prefix stripped by Caddy (fixed 2026-11-18):** the tracker sends visits to the folder its script came from plus the collect endpoint. With `TRACKER_SCRIPT_NAME=pulse/p.js` and `COLLECT_API_ENDPOINT=/pulse/e`, browsers posted to `/pulse/pulse/e` and got 404, so nothing was counted. A direct curl to `/pulse/e` had worked, which hid the fault. Umami now serves `p.js` and `/e`, and Caddy removes `/pulse` (`uri strip_prefix`).
- **Size and loading:** the script is about 2 KB and loaded with `defer`, so it never delays the page.
- **When it is on:** `UMAMI_WEBSITE_ID` switches it on. Static pages are rendered during `next build`, so it is also a Docker build argument, like `IMAGE_PROCESSING`. It is not a secret.
- **Off everywhere else:** without the setting there is no script tag, so development and previews are never counted. CI uses a made-up ID to test the tag.

**Database:** Umami has its own database and its own non-superuser role (`umami`) in the existing PostgreSQL container, created by `deploy/create-analytics-db.sh`. `CONNECT` is revoked from `PUBLIC` on both databases, so Umami cannot reach the site's data. `deploy/backup-db.sh` dumps it nightly alongside the site's database.

**Dashboard:** at `stats.<domain>`. Every user has their own account with two-factor sign-in turned on (Umami 3.3+, `TWO_FACTOR_ENCRYPTION_KEY`).
- **No shared password in front:** an extra Caddy password was considered and dropped. It would be one login shared by everyone, which CLAUDE.md does not allow.
- **Default account:** Umami's default `admin` account must have its password changed at first sign-in (Umami 3.5 enforces this). It is then renamed or replaced by named accounts.
- **Read-only access:** managers who only need to read can be sent a share link instead of an account.

**Upgrades:** Dependabot watches only the `Dockerfile`, not compose images, so the pinned Umami version is reviewed with the other planned upgrades (RUNBOOK Section 10). Umami's own update notice on the dashboard is left on. Security releases (for example 3.4.1) are applied promptly.

**Privacy Policy:** section 7 first read "[Sample, OGSERC to supply: cookies and visitor statistics]". On 2026-11-18 the owner asked for wording, because the site is already public. It is now "7. Cookies and Visitor Statistics", drafted from what the site actually does and approved by the owner in a deliberately short form:
- no tracking or advertising cookies;
- statistics on OGSERC's own server, recording general information (pages, referring site, device and browser, approximate location, site searches);
- no cookies, no stored IP address, no identification;
- Do Not Track honoured;
- not shared or sold;
- kept for two years;
- the Google map's cookies, only when a visitor loads it (D-058).

Before publishing, two claims were checked on the server:
- **No stored IP address:** no Umami table has an IP column. The only columns matching `%ip%` were the `description` fields of `board` and `report`.
- **Search words recorded:** Umami keeps the page address, which includes `?q=`.

OGSERC's legal advisers should review it with the rest of the policy (D-074).

**Two-year retention:** the owner chose two years. That is long enough to compare one year with the next and short enough to meet the storage-limitation principle. Umami has no retention setting when self-hosted, so `deploy/prune-analytics.sh` deletes visitor data older than two years once a month.
- **What it deletes:** `website_event`, `event_data`, `session_data`, `revenue`, `error_event`, `heatmap_event` and `session_replay`, then each `session` with no page views left.
- **What it keeps:** accounts, websites, reports, boards, share links and replays staff saved.
- **How it is written:** a fixed list of table names, so the SQL never contains outside input. It skips with a warning, rather than failing, if a Umami upgrade renames a table, and `--dry-run` reports and rolls back.
- **Backups:** dumps live for 14 days, so deleted rows leave the backups two weeks later.

**To check on the server:** the VPS's virtual CPU lacks SSE4.1 and SSE4.2 (D-056). If Umami's container fails for the same reason, statistics stay off and the site is unaffected: the app does not depend on it, and Caddy does not wait for it.

## D-078 Search engines may list the site (2026-11-18)

**Decision (owner, 2026-11-18):** OGSERC is happy for the site to be found. The preview's `X-Robots-Tag: noindex, nofollow` is removed from `deploy/Caddyfile`, and the site gains what search engines and link previews need. This brings part of build step 11 forward.

**Checked before the switch:**
- **No placeholder text is public:** none of the 14 public pages showed "OGSERC to supply" or "[Sample …]" on 2026-11-18.
- **Unfinished menu items stay out of results:** they lead to `/being-prepared`, which carries its own `noindex`, as does the design-review page.
- **Unchanged:** the closure of `/admin` and `/api` at Caddy (until Step 3) and the one-day HSTS. Neither affects search.

**What is added:**
- **`robots.txt`** (`src/app/robots.ts`): everything public may be crawled, `/admin` and `/api` are excluded, and it names the sitemap.
- **`sitemap.xml`** (`src/app/sitemap.ts`):
  - **Sources:** the menu's ready pages, the two legal pages, and every news item, public notice, order and consultation document.
  - **Dates:** each content item carries its own date as `lastmod`.
  - **Maintenance:** it is built from the same lists as the pages, so new content appears without editing it.
  - **Not used:** `changefreq` and `priority`, which Google ignores.
- **Canonical links:** `alternates.canonical: './'` in the public layout resolves to each page's own path without its query string. Filtered listings, `www.` and other variants therefore all point to one official address.
- **Link previews** for WhatsApp, Facebook and X: Open Graph and Twitter card tags take each page's existing title and description. The image is `opengraph-image.png`, generated once from `public/brand/ogserc-logo.png`: the logo, trimmed and centred on white, at 1200×630. Every page already had its own title and description, so no new public wording was written.

**Site address at build time:** canonical links, previews, `robots.txt` and `sitemap.xml` are built in advance, so `SITE_URL` is now also a Docker build argument. `src/lib/site-url.ts` reads it and **stops a production build if it is missing**, rather than tell search engines the site lives on `localhost`. The compose files and CI pass it.

**After deploying:** verify the domain in Google Search Console with a DNS `TXT` record, submit the sitemap, and import the site into Bing Webmaster Tools (RUNBOOK Section 8). Bing's index also serves DuckDuckGo and Yahoo.

## D-079 Server log report (GoAccess), and disk and backup alerts (Healthchecks.io) (2026-11-18)

**Decision (owner, 2026-11-18):** three additions to the VPS's monitoring, beside Umami (D-077) and UptimeRobot.

**1. Visit log.** Caddy now writes one JSON line per request on the main site to the `caddy_logs` volume.
- **Rotation:** `roll_at 00:00` starts a new compressed file each night, and `roll_keep_for 336h` deletes files after 14 days. `roll_size` is only a safety cap.
- **IP addresses:** the owner chose full addresses for 14 days. They are needed to see and block attacking addresses. Masking was the alternative. Privacy Policy section 2 already lists IP addresses among the technical information collected, and the statement in section 7 that no IP address is stored refers to the visitor statistics tool, which is true.
- **Not logged:** the `stats` subdomain.

**2. GoAccess report** (`deploy/log-report.sh`, nightly at 02:40).
- **What it shows:** what Umami cannot see, because Umami counts only browsers that run its script:
  - PDF and other file downloads;
  - crawlers, including Googlebot;
  - 404s and other errors;
  - probes and attack attempts;
  - bandwidth.
- **How it runs:** GoAccess 1.12 runs from its pinned Docker image (`allinurl/goaccess:1.12`), with nothing installed on the server. The logs belong to root inside the Caddy container, so they are read there and piped to GoAccess, which runs as the deploy user.
- **Where the report lives:** `/var/backups/ogserc/reports/report.html` (folder 700, file 600), replaced every night.
- **How it is viewed:** the owner chose to download it with `scp` (RUNBOOK Section 8) rather than publish it, because the report contains IP addresses. A page on `stats.<domain>` would have needed a shared password, which CLAUDE.md does not allow. Downloaded copies should be deleted after viewing, to keep within the 14 days.

**3. Disk and backup alerts through Healthchecks.io's free plan.** The server cannot send email (that arrives with the contact form, step 5), and UptimeRobot's heartbeat monitors are not on its free plan.
- **Disk:** `deploy/check-disk.sh` runs every 30 minutes. It pings with the usage of `/`, Docker's data and the backup folder, and sends `/fail` at **80%** or more.
- **Backup:** `deploy/backup-db.sh` pings when the nightly backup succeeds and sends `/fail` when it fails. Without `HC_BACKUP_PING_URL` it runs as before.
- **Missed pings:** Healthchecks.io also alerts when pings stop arriving, so a dead server or a broken cron job is noticed too, which a status page watched by UptimeRobot could not do.
- **The ping URLs:** they are kept in the server's `.env` and treated as secrets.
- **What leaves the server:** only the ping and the disk percentages. No visitor data is sent.

## D-080 Off-server backups: restic to Backblaze B2, encrypted (2026-11-18)

**Decision (owner, 2026-11-18):** each nightly backup is also copied off the VPS, encrypted, to **Backblaze B2** (EU Central). Copies are kept as **7 daily, 4 weekly and 3 monthly**. This closes RUNBOOK Section 6's open item: until now the dumps lived only on the same server, so losing the server meant losing them.

**How:**
- **The tool:** `deploy/offsite-backup.sh` runs **restic 0.19.1** from its pinned Docker image (`restic/restic:0.19.1`), so nothing is installed on the server. restic encrypts on the server before upload (NFR-SEC-16), uploads only changes, and applies the retention policy with `forget --prune`.
- **What is copied:**
  - the latest site and statistics dumps;
  - the server's `.env`, because a restored database is unusable without `PAYLOAD_SECRET` and the other secrets.

  They are staged under fixed names, so every copy covers the same paths and retention can group them. The host name is fixed (`ogserc-vps`) for the same reason.
- **When:** `deploy/backup-db.sh` runs it after the nightly dumps once `OFFSITE_REPOSITORY` is in `.env`. A failure fails the Healthchecks.io backup check (D-079), so the owner is alerted.
- **Secrets:**
  - they live in the server's `.env` as `OFFSITE_*`;
  - they are passed to Docker by name (`-e NAME`), never as values on a command line;
  - the B2 key is restricted to the one bucket.
- **Provider-neutral:** it uses B2's S3-compatible endpoint, so any S3-compatible store works by changing `OFFSITE_REPOSITORY` and the key (CLAUDE.md, Portability). The region is taken from the endpoint name where present.
- **Restore test:** `deploy/test-restore.sh` restores the latest copy into a throwaway PostgreSQL container with no published port. It checks that the site's tables and migrations are there, and counts statistics page views. It then removes everything. RUNBOOK Section 6 also gives the steps after losing the server.

**Why B2:** the copies are a few megabytes, well inside B2's free 10 GB, and B2 needs no payment card to start. It can also hold the CMS's uploaded files in Step 4, so one provider serves both. Cloudflare R2 was the alternative. Storage in Nigeria was considered and can replace B2 later without code changes.

**Retention and the Privacy Policy:** with at most 3 months off the server and 14 days on it, data deleted under the two-year statistics promise (D-077) leaves every backup within 3 months.

**Cross-border storage:** the copies are held in the EU but are encrypted before they leave the server with a key that only OGSERC holds, so the provider cannot read them. OGSERC's legal advisers may want to note this for the NDPA (D-074).

**Risks the owner should know:**
- **Losing the password:** if `OFFSITE_PASSWORD` is lost, the copies cannot be opened by anyone. It is kept in the password manager, separately from the server.
- **Attackers on the server:** someone who takes over the server could use the bucket key to delete the copies. B2 Object Lock (write-once retention) would prevent that, and can be added later if wanted.

## D-081 Rate limits on staff sign-in, forgotten passwords and reset links (2026-11-20)

**Decision:** Fixed-window limits, checked in `beforeOperation` on the Users collection before any other work (`src/lib/auth/rate-limit.ts`):

| Action | Per address | Per email |
|---|---|---|
| Sign in | 10 attempts in 15 minutes | 10 **failed** attempts in 15 minutes (counted in `afterError` on a 401) |
| Forgotten password | 5 per hour | 3 per hour (inactive since D-085: the request is refused) |
| Reset link | 10 per hour | none (the token is the secret) |

Above a limit the reply is a 429 with `Retry-After` and one fixed message ("Too many attempts. Try again in N minutes."), the same whether or not the account exists. Counts live in a hidden `rate_limits` table (`src/collections/RateLimits.ts`, migration `20261120_054654_rate_limits`, deny-all access) and are written with parameterised SQL on the connection pool, outside the request's transaction. Only REST requests are limited; trusted server code (the Local API) is not. The visitor's address is the last entry of the header named in `CLIENT_IP_HEADER`, which production requires.

**Why:**
- **Outside the transaction:** a refused sign-in rolls its transaction back, which would undo a count made inside it, so failures would never add up.
- **Failed sign-ins only, per email:** a correct password never uses up the allowance, so staff are not slowed by someone else's guesses from elsewhere. Every attempt counts per address.
- **10 per email, above the lockout's 5:** Payload's lockout still protects real accounts at 5 and keeps its single reply (D-052). The email limit adds a limit for addresses that do not exist (which never lock), so after 10 tries known and unknown addresses get the same 429.
- **The same 429 for known and unknown accounts** on every action, so a limit never shows that an account exists.
- **HMAC keys:** the table never holds an address or email in readable form; `PAYLOAD_SECRET` keys the HMAC, so keys change if the secret is rotated, which simply resets the counts.
- **The last entry of `X-Forwarded-For`:** behind Caddy every request comes from Caddy, so the socket address is useless. Caddy sets the header itself and does not trust a value sent by the visitor; even where a proxy appends, the last entry is the one our own proxy added, and anything earlier can be made up. An unparseable value falls into one shared "unknown" bucket rather than being trusted.
- **Production refuses to start without `CLIENT_IP_HEADER`:** without it every visitor would share one address limit, and one person could block sign-in for everyone. `docker-compose.prod.yml` sets it to `X-Forwarded-For`; another host sets the header its own proxy uses.
- **Postgres, not memory:** counts survive a restart and would be shared by several app instances. The table stays small: about one request in 20 deletes ended windows.
- **No new library and no outside service.**
- **The 429's body is written by an `afterError` hook (`rateLimitReply`), decided by status:** in the production build Payload's formatter does not recognise the thrown error (class names are minified, D-051) and answered "An unknown error occurred." CI caught this; the status and `Retry-After` were already right.

**Not covered (planned elsewhere):** limits on the rest of the admin area and API, and bot protection, come with Turnstile (Step 5) and the firewall/CDN layer (Step 13). The two-factor code check gets its own limit with 2FA (Step 3 plan commit 6). Someone who knows a staff email can still trigger that account's 15-minute lockout (D-052).

**Watch (re-check after Payload upgrades):** `beforeOperation` running before the password check for `login`, `forgotPassword` and `resetPassword`; `afterError` receiving the 401 with `req.data` parsed; the error route adding `req.responseHeaders` to its reply (Payload 3.90.2, `utilities/routeError.js`); `forgotPassword` answering 200 whether or not the account exists.

## D-082 Stay on the Truehost VPS, with images prepared before upload ("option A") (2026-11-18, confirmed 2026-12-17)

**Decision (owner, 2026-11-18; confirmed for launch 2026-12-17, Step 13 plan decision 3):** the site stays on
OGSERC's Truehost VPS (D-054) at launch, even though its virtual CPU lacks SSE4.1/SSE4.2 and so cannot run sharp,
the library Next.js and Payload use to resize images (D-056: `IMAGE_PROCESSING=off`).
- **Images are prepared before they reach the site:** images committed to the code are resized and converted first
  (`scripts/optimise-images.mjs`, D-127, D-141); staff resize photos before uploading, within the CMS's tighter image
  size limit, as the staff guidance says.
- **The Truehost ticket stays open** asking for CPU type "host" or "x86-64-v2". When `/proc/cpuinfo` shows `sse4_2`,
  follow D-056's undo list (RUNBOOK Section 11) and image processing comes back with no other change.
- **Why:** moving host before launch would add cost, a migration and risk for one capability that the measures above
  replace; mobile PageSpeed scores are already in the 90s (D-127, D-145). Revisit if Truehost cannot fix the CPU and
  image handling becomes a burden for staff.

## D-083 Audit log of sign-ins, account changes and images (2026-11-20)

**Decision:** An `audit-log` collection (`src/collections/AuditLog.ts`), written only by server hooks (`src/lib/audit/`), records:

| Event | Where it is caught |
|---|---|
| Sign-in succeeded | `afterLogin`, only for the login endpoint (a reset link also signs in, but is recorded as a reset) |
| Sign-in failed (wrong password, account locked, unknown account), limited (429), account locked | `afterError` on the login endpoint; the lock state is read before the attempt (`noteLockBeforeLogin`) so "this attempt locked it" is told from "it was already locked" |
| Signed out | `afterLogout` |
| Password reset requested / completed | `afterForgotPassword` (Payload runs it only for an email that has an account) / `afterOperation` for `resetPassword` |
| Password changed (own, or set by another account) | `beforeValidate` notes that the update carries a password (`notePasswordChange`), because Payload hashes it and removes it from the data before `afterChange`, which then records it |
| Account created / updated (field names) / roles changed (old and new) / deleted | `afterChange`, `afterDelete` |
| Account unlocked (admin panel or API, or server code such as `pnpm auth:unlock`) | `afterOperation` for `unlock` |
| Image uploaded / changed (field names) / deleted | `afterChange`, `afterDelete` on Media (`contentAuditHooks`, which Step 4's collections will reuse) |

Each entry holds the time, the actor (a link to the account and a copy of its email), the target (type, id, and the email or file name at the time), the internet address and browser, and `details` built from an allow-list: changed field names, old and new roles, a reason, and how it was done. Administrators can read it, with filters; nobody, administrators included, can create, change or delete an entry through the admin panel or API.

**Retention (owner's choice, 2026-11-20):** `deploy/prune-audit.sh`, run monthly by cron, blanks the address and browser after 90 days and deletes entries after 2 years. Both are `.env` settings (`AUDIT_IP_RETENTION_DAYS`, `AUDIT_RETENTION_DAYS`), so OGSERC can change them without a code change (NFR-SEC-19). The statements are in `deploy/prune-audit.sql`, which the database test runs against the test database too. Dumps are kept 14 days on the server and up to 3 months off it (D-080), so removed data leaves every backup within 3 months.

**Why:**
- **In the request's transaction for successful changes:** a change is never saved without its entry, nor an entry without its change; if the entry cannot be written, the change fails.
- **On its own for refused sign-ins:** their transaction is rolled back, which would remove the entry; a failure to write it is logged with fixed text and does not change the reply.
- **What is never stored:** passwords, hashes, salts, tokens, reset links, sessions, file contents, and the email typed for an unknown account (people sometimes type a password there). Every value passes through `auditData`, which only builds known fields, caps text at 320 characters and drops any `details` key not on the list, so a later mistake in a hook cannot write a secret. Saves that change none of the listed fields (Payload storing a reset token or a session) leave no entry.
- **Address and browser** come from `CLIENT_IP_HEADER` (D-081) and the `User-Agent` header. They are personal data, hence the 90-day blanking.
- **Copies of the email and file name:** an entry still reads correctly after the account or image is deleted (the account link is set to empty on delete).
- **Unknown emails at "forgot password"** leave no entry, because Payload stops before its hook; repeated requests are still rate limited (D-081).

**Not covered yet:** two-factor events (Step 3 plan commit 6, which adds them to the action list with a migration); content changes on Step 4's collections; a staff privacy notice about this log, which is OGSERC's to write (the public Privacy Policy covers visitors, not staff).

**Watch (re-check after Payload upgrades):** `afterLogin` also running for `resetPassword`; `afterForgotPassword` running only for known accounts and receiving `args.req`; `afterOperation` for `resetPassword` and `unlock` running after the commit; `forgotPassword` saving the account through `payload.update` (so `afterChange` sees it); failed sign-ins incrementing `loginAttempts` outside any transaction (Payload 3.90.2, `auth/operations/login.js`); the plain password being gone from `data` by `afterChange` (CI caught this: the first version looked for it there and recorded nothing).

## D-084 Two-factor sign-in for staff with payload-totp, guarded (2026-11-20)

**Decision:** Staff sign in with their password and then a 6-digit code from an authenticator app (NFR-SEC-01), using `payload-totp@3.0.7` (MIT, pinned exactly; the plugin and an administrator reset without recovery codes were chosen in the Step 3 plan) with `forceSetup: true` on `users`. Codes are SHA-1, 6 digits, 30 seconds, issuer "OGSERC", which every common authenticator app supports. A staff session that has not entered this session's code gets **no access** to any collection, through the admin panel or the API; an account that has never set it up can only read its own account, to set it up. The plugin is registered in `src/lib/auth/two-factor.ts` and runs last (`order` = `Number.MAX_SAFE_INTEGER`, with `denyByDefault` one below), so it wraps every rule that `denyByDefault` leaves.

Its three endpoints (`/api/setup-totp`, `/api/verify-totp`, `/api/remove-totp`) are wrapped (`guardTotpEndpoint`) with what the plugin lacks:

| Gap in the plugin | Guard |
|---|---|
| A code can be used again within its window (about 90 seconds) | A code accepted for an account is refused for 90 seconds (the `rate_limits` table, marked before the plugin checks it, so two requests with one code cannot both pass) |
| Set-up accepts any secret the browser sends | Secrets under 160 bits are refused (the plugin's own screen generates 256) |
| No limit per address | 10 code checks per address per 15 minutes (D-081), on top of the plugin's own lock after 5 wrong codes (3.0.6) |
| No audit entries | `2fa.enrolled`, `2fa.verified`, `2fa.failed` (wrong code, code already used, too many attempts, set-up key too short), `2fa.removed` (D-083); `2fa.reset` is for the administrator reset |

`guardTotpEndpoints` fails the build if the plugin no longer has exactly those three endpoints, so an upgrade cannot quietly drop a guard.

**Public reads:** the plugin's wrapper refuses visitors who are not signed in. Media keeps public reads with `PUBLIC_READ` (`custom.totp.disableAccessWrapper.read`). A read that differs between the public and staff (`publishedOnly`, from Step 4) uses `publicOrTwoFactor`: visitors get the public rule, signed-in users go through the 2FA check. `users.admin` (may this user open the admin panel) is not wrapped and must not be: a session that owes a code has to reach the panel to enter it, and the plugin's screens send it to the code page.

**`src/proxy.ts`:** the plugin's admin screens need the current path, which a server component cannot read; the proxy passes it as a request header (overwriting any value the browser sends), for `/admin` only, so public pages never run it.

**Why this plugin:** it covers the admin screens (QR code, set-up, verify), the API and the Local API, keeps access rules in one place, and its four published advisories (brute force, another collection overwriting a secret, an open redirect, set-up enforced only in the admin panel) were fixed in 3.0.5 and 3.0.6. Writing our own would mean writing and maintaining those screens and the session handling. It adds `otpauth`, `qrcode` and `jsonwebtoken`; `pnpm audit` is unchanged.

**Accepted limits (owner informed 2026-11-20):**
- **The secret is stored unencrypted** in `users.totp_secret`. The database is not reachable from the internet, the API never returns it (tested), and the off-server copies are encrypted (D-080).
- **The "code entered" cookie is not tied to one sign-in.** It is signed with `PAYLOAD_SECRET`, names only the account, expires with the 1-hour session and is deleted at sign-out. Misusing it needs the cookie and the password.
- **No recovery codes** (Step 3 plan): a lost phone needs an administrator reset, or, for the last administrator, the emergency command (Step 3 plan commit 6, part B). Keep at least two administrators.

**Tests:** every database test signs in through `tests/e2e-db/support/auth.ts`, which now sets up and enters codes (RFC 6238 with `node:crypto`, no extra library). `tests/unit/config-access.spec.ts` audits the rules as written with 2FA off (`portalConfig({ twoFactorSignIn: false })`, which only tests use) and, by behaviour, that on the live config a session owing a code gets only public reads and the admin shell. The drafts scenario builds its config with 2FA off, because its in-process REST requests have no Next.js request for the plugin to read its cookie from; the last-administrator probe marks its administrator as verified (`_strategy: 'totp'`).

**Reset (part B, 2026-11-20):** `src/lib/auth/reset-two-factor.ts` clears the account's secret and the plugin's wrong-code count (`totp-attempts`), ends every session of the account, unlocks it if it is locked (the plugin locks the account itself after too many wrong codes, with the same 5 attempts and 15 minutes as wrong passwords, so a person who mistyped codes on a new phone would otherwise stay locked out; Payload's own unlock is used, which writes its usual "Account unlocked" entry), and records `2fa.reset` with how it was done and whether the account had two-factor sign-in, in one transaction. Two ways in:
- `POST /api/users/:id/reset-2fa` and a button on the account screen: only for an administrator whose own session has entered its code (custom endpoints are outside the plugin's access wrapper, so the endpoint checks `_strategy` itself), never on their own account (an administrator who reset their own would lock themselves out), and only for a whole-number id.
- `pnpm auth:reset-2fa <email>`, for when no administrator can sign in: the same safeguards as `pnpm auth:unlock` (D-052): `--show-target`, refuses production mode, checks that the live connection is the database in `DATABASE_URL`, reads the account back and confirms itself. Audited as server code.

**Watch (re-check after every payload-totp or Payload upgrade):** the three endpoint paths and their `{ ok, message }` reply; `verify-totp` validating with `window: 1`; the strategy reading its cookie through `next/headers`; the access wrapper's checks on `_strategy` and `hasTotp`; Payload catching a strategy's error and trying the next strategy; new advisories at https://github.com/GeorgeHulpoi/payload-totp/security. The Postgres adapter's `db.updateOne` is an upsert (insert, then update on conflict), so a partial row with a column of the main table fails Postgres's NOT NULL check before the conflict is seen: the reset clears the secret with `payload.update` (access overridden, as the plugin saves it) and uses `db.updateOne` only for `sessions`, which live in their own table (CI caught this).

## D-085 The site sends no email; forgotten passwords are reset by an administrator (2026-11-20)

**Decision (owner, 2026-11-20):** In Phase 1 the site sends no email at all: no mail provider (Brevo, Postmark and Amazon SES were offered) and not OGSERC's Microsoft 365 (offered through Microsoft Graph, since Microsoft turns off password-based SMTP sending by default at the end of December 2026).
- **`src/lib/email/no-send.ts`** is Payload's email adapter: it sends nothing and logs one fixed line. Payload's default without an adapter writes every email it would send to the log, password-reset links included (NFR-SEC-20), which the live preview did until this change (harmless only because `/api` was closed).
- **Forgotten passwords:** `POST /api/users/forgot-password` is refused with 403 and one fixed message ("Password resets by email are switched off. Ask an administrator to set a new password for you."), the same for every email, so it shows nothing about which accounts exist. `refuseForgotPassword` runs first in `beforeOperation`, so the request does no other work and is not counted or audited. An administrator sets a temporary password instead (RUNBOOK 4.3), which already ends every session of the account; the person changes it after signing in, with two-factor sign-in as usual. Trusted server code can still issue reset tokens (the tests use it); the reset-link endpoint stays, with its policy, limit and audit.
- **The contact form** keeps its `mailto:` link (D-059): the visitor's own email program sends the message to OGSERC's inbox.
- **`publicErrorReply`** writes the reply for errors marked for the visitor, because the production build's formatter loses the message of an error thrown from our code (D-051, D-081).

**Why:** no outside service or account to run, no secrets to rotate, no SPF/DKIM changes for a new sender, nothing personal sent to another processor, and one way in fewer for attackers. A small staff team can ask an administrator. Running our own mail server on the VPS was ruled out: cloud addresses are widely blocked or sent to spam, and hosts often block outgoing mail.

**Costs:** no self-service password reset; at least two administrators must exist (already required), so one can always reset the other. **Phase 2** (public accounts, complaint updates) needs real email: decide the route then, and replace this adapter (the forgotten-password limits in D-081 are kept, inactive, for that).

## D-086 Uploaded files in a Backblaze B2 bucket through Payload's S3 adapter (2026-11-20)

**Decision (owner approved 2026-11-20):** Uploaded files (Media images now, documents from Step 4) are stored in an S3-compatible bucket through Payload's official adapter `@payloadcms/storage-s3@3.90.2` (MIT, pinned to Payload's version; it brings Amazon's S3 client libraries). On OGSERC's VPS the bucket is a **second, separate Backblaze B2 bucket** in the account that holds the backups (D-080), with its own key limited to that bucket. Files never touch the server's disk.
- **Settings:** `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (`src/lib/uploads/s3-settings.ts`, `src/lib/uploads/storage.ts`). All five or none. Path-style URLs, which every S3-compatible provider accepts, so changing provider is a change of settings (portability rules).
- **Production refuses to start** with no S3 settings unless `MEDIA_STORAGE=local` says local files are acceptable (only CI and the local Docker check set it), and with some but not all of them. `docker-compose.prod.yml` refuses to start the app without them.
- **Without settings** (development, CI), files go to a local folder (`MEDIA_DIR`) as before.
- **Schema the same either way:** the adapter adds a hidden `_objectKey` field (migration `20261120_210425_media_object_key`) only when enabled, so Media defines the same field itself, which the adapter replaces. Without it, a migration generated without S3 settings would drop the column.
- **Serving:** files keep going through Payload (`/api/media/file/...`), so read access still applies (private files for draft documents, D-045, Step 4). The bucket stays private.

**Why this, not a Docker volume:** the app container had no storage of its own, so every upload would have been lost at the next deploy and never backed up. A volume would need adding to the backups and copying at every move; a bucket survives deploys and host moves, and D-013 already chose S3-compatible storage.

**Protection against deletion:** the bucket keeps previous versions of changed or deleted files for 90 days (B2 lifecycle rule), so a file deleted or replaced by mistake can be restored from the Backblaze console. The files are **not** in the restic off-server copies (D-080): those hold the databases and `.env`. The database dump names every file, and Backblaze stores each file redundantly. Copying the bucket elsewhere as well can be added if OGSERC wants a second copy.

**Data note:** images and, later, documents are published material, held in the EU (Backblaze EU Central) like the backups.

## D-087 The admin panel opens to one address for the first administrators (2026-11-22)

**Decision:** The Caddyfile's preview block (D-054) keeps `/admin` and `/api` closed to everyone except `ADMIN_ALLOW_IP`, a setting in the server's `.env` that is present only while OGSERC creates the first two administrators (RUNBOOK 4.0) and then removed. Without it, compose passes 192.0.2.1 (TEST-NET-1, RFC 5737), an address no visitor can have, so the site stays closed exactly as before; compose's default also replaces an empty value, which Caddy would otherwise turn into a matcher with no addresses.

**Why:** Payload's "create first user" screen makes whoever reaches it first an administrator (RUNBOOK Section 4). Opening `/admin` to everyone, even for a few minutes, would race anyone who finds the address. Caddy sees each visitor's own address (it is the site's front door; no proxy in front of it), so the rule cannot be bypassed with a header. A setting instead of editing the Caddyfile on the server keeps the server's files identical to the repository.

**After the window:** the preview block is removed altogether (RUNBOOK Section 11) once the administrators exist and sign-in has been checked in a real browser; until then `/admin` stays closed.

**Done (2026-11-23):** the owner and a second administrator signed in from the allowed address and set up two-factor sign-in; `ADMIN_ALLOW_IP` was removed and `/admin` checked closed from outside. The owner then chose to open `/admin` and `/api` to everyone, so the `@staff` block and the compose setting are gone. From now on the sign-in protections carry the load: password policy and breach check (D-053), rate limits (D-081), lockout after 5 failures, two-factor codes (D-084) and the audit log (D-083). Known cost: anyone who knows an administrator's email can keep that account locked 15 minutes at a time (RUNBOOK 4.1); the second administrator can unlock it.

## D-088 Registered Operators page and quick service (2026-11-23)

**Decision:** A sixth homepage quick service, "Registered Operators", after the five FR-WEB-02 lists, links to a new page at `/registered-operators`. The page is a numbered table of operator name and registration number, in registration order, starting with VERGE POWER LIMITED (OGSERC/REG/2026/F-DIS/0001). The list lives in `src/lib/operators/registered-operators.ts` until the Licencees collection (build step 8) moves it into the CMS.

**Why:** the owner asked for it on 2026-11-23, with the first operator's name and number. Registration under the registration notice (D-065) is not a licence, so this is a separate list from the licencee register (FR-LIC) at `/licences`, which is still to be built. The page shows only what OGSERC supplied; columns such as activity or location are added when OGSERC supplies them. The page is not in the SRS Section 4 menus; the homepage card is its entry point, and the sitemap lists it.

## D-089 Before Step 4: work survives a sign-out; uploaded files are public (2026-11-23)

**Decision (owner, 2026-11-23):**
- **Unsaved work at sign-out (D-052's open question):** someone signed out in the middle of a form must be able to sign in again and carry on where they were. Step 4 turns on Payload's built-in drafts with autosave (`versions.drafts.autosave`) for every content collection, so the form is saved as a draft every few seconds while they type, and the published version does not change until they publish. After signing in again they open the item and find their draft. No new library. The token length (D-052) stays as it is.
- **Files of draft documents (D-045's open question):** not private. Documents' files, like images, can be read by anyone with the file's address from the moment they are uploaded, before the document that uses them is published. No separate access-controlled collection and no `published` flag on files.

**Why:** the owner chose resuming over a longer token, so a forced sign-out costs at most the last few seconds of typing, whatever its cause (the token's end, the 12-hour limit, a closed laptop). For files, OGSERC publishes public regulatory documents; keeping drafts' files private would add a second upload collection and access rules for little gain.

**Consequences:**
- Autosave applies to collections with drafts. Forms without drafts (staff accounts, for example) are short and are not covered.
- A draft's file address is not listed on any public page, in search or in the sitemap (D-049), but anyone who has it can open the file. **Staff must not upload anything confidential**, or anything that must not be seen before its publication date; the staff guide (Step 4) says so.
- To check in Step 4 with a real form: sign-out in the middle of typing, sign in again, the draft is there and the published page unchanged; and that an editor's autosave on a published item creates a draft, not a change to the live page (`guardPublishedContent`).


## D-090 Step 4 foundation: one setup for content, document files, content audit, scheduled publishing (2026-11-23)

**Decision:** Step 4's first slice (`docs/step-4-plan.md`) adds what every content collection shares, before any of them exists:
- **`contentCollection()`** (`src/collections/content/content-collection.ts`) builds each content collection with drafts saved automatically every 2 seconds while someone types (D-089), scheduled publishing, up to 100 versions per item, public reads of published items only (`publicOrTwoFactor(publishedOnly)`), `canSaveContent` with `guardPublishedContent`, publishers delete, and the audit hooks. The test-only `e2e-drafts` collection is built with it, so the existing draft tests run on exactly what the real collections use.
- **`slugField()`** (`src/fields/slug.ts`): lowercase words and hyphens, unique, made from the title when left empty.
- **`document-files`** (`src/collections/DocumentFiles.ts`): PDF, Word (.docx) and Excel (.xlsx), 25 MB (the upload ceiling, owner 2026-11-23), checked by content before Payload stores them (`src/lib/uploads/document-signature.ts`). A Word or Excel file must be a ZIP whose list of entries is that of a real .docx or .xlsx; an entry named `vbaProject.bin` (macros) is refused; old .doc and .xls files are refused and must be saved in the newer format. Payload then runs its own checks, including that a PDF has an end marker and cross-reference table. Public reads from upload (D-089); editors upload, publishers replace and delete, as for Media. In the S3 bucket under the `document-files/` prefix, so a file name used by both collections never clashes; the `prefix` field is defined in the collection, like `_objectKey`, so the schema is the same with or without S3 (D-086).
- **Audit log** (FR-CMS-05): `content.created`, `content.draft-saved`, `content.published`, `content.unpublished`, `content.deleted` for every content collection, told apart by the target type (the collection's slug, a value each slice adds), with the names of the fields that changed; `file.uploaded`, `file.updated`, `file.deleted` for document files. Autosaves are not logged one by one; version history keeps them, and the next manual save or publish is logged.
- **Scheduled publishing** (FR-CMS-04): Payload's `schedulePublish` job. The admin panel's scheduling screen checks that the person may publish, and the job runs in their name, so an editor's schedule is refused like their publish (tested: `guardPublishedContent` refuses the job). Payload's defaults let any signed-in user run, queue or cancel jobs; here `jobs.access` lets only a request carrying `JOBS_RUN_SECRET` run them (compared in constant time), nobody queue them through the API, and administrators cancel. `deploy/run-jobs.sh`, a cron job every 5 minutes on the VPS, calls the runner from inside the app container, so the secret is never in the process list. Finished jobs are deleted.

**Why:**
- One setup means a new collection cannot forget a rule; the access audit (`tests/unit/config-access.spec.ts`) checks the result.
- A cron job instead of Payload's `autoRun`: `autoRun` keeps a timer inside the app process, started when Payload first loads, which D-051 rules out (startup code and route handlers are separate bundles) and which stops whenever the app restarts until a request arrives. A cron job is visible, works the same on any host, and keeps no state in memory. The cost is up to 5 minutes' delay, acceptable for notices and documents.
- Macro-enabled Office files can run code on a reader's computer; regulatory forms never need macros.
- Document files are public from upload (D-089), so the file check is the only gate before a file is reachable; it runs for trusted server code too.

**Tested:** unit tests for the file check (including OGSERC's eleven real registration forms), slugs, the job runner's key, the content audit hooks and the startup check; database tests for uploads (PDF, a real Word form, Excel, a macro file, HTML disguised as PDF, a PDF declared as Word, editor and publisher rights, the audit entries) and, in the drafts scenario, autosaves by an editor on a published item (the public version is unchanged and the newest draft holds the typing), an autosave trying to publish (refused), scheduling by an editor (refused) and by a publisher run through the job runner with the key (published), the runner refusing requests without the key and a signed-in publisher, and the audit entries for each.

**Watch:**
- Until slice 2 the deployed config has no collection that schedules publishing, so its job system is off and `/api/payload-jobs/run` does not exist (404). The `payload_jobs` tables exist already, because migrations are made with the test collection. Install the cron job only after slice 2 is deployed (RUNBOOK Section 6).
- Payload's `alwaysInsertFields` for the storage adapter becomes the default in Payload 4; the fields defined here then match what it inserts.
- Autosave saves versions, not the main record, until someone saves or publishes. With 100 versions per item and a save every 2 seconds of typing, a long editing session can push out older versions; raise `MAX_VERSIONS_PER_ITEM` if staff need a longer history.

## D-091 The Documents collection (2026-11-23)

**Decision:** One `documents` collection (`src/collections/Documents.ts`), built with `contentCollection()` (D-090), holds every Regulatory Instruments category (FR-DOC-01). Fields follow FR-DOC-02 and `src/lib/documents/types.ts`, so the documents in `catalogue.ts` and the registration forms (D-063) move in unchanged in build step 6:
- **Category:** a fixed list of the eleven menu entries; the value is the page address (`orders-and-directives`), so a listing page finds its documents by its own address. A new category needs a developer (a menu entry, a page, a migration), which matches the SRS fixing the menu.
- **Status** (`documentStatus`): Published (in force), Superseded, Revoked. Separate from the CMS's draft and published state: "draft" in FR-DOC-02 is the CMS draft, never public; superseded and revoked documents stay public and labelled (FR-DOC-05), with an optional "superseded by" link.
- **File** from `document-files` (required to publish), with a short description ("Signed copy, scanned"), an optional cover image from Media, and the optional **full text** as rich text, for reading and search (FR-SRCH-04 extracts text from PDFs in step 10).
- **Consultation** fields (FR-DRAFT-01), shown for the Consultation category: closing date, where comments go (email, address, subject line), public hearing date and place, and the final document once adopted. Comments themselves stay by email or by hand (FR-DRAFT-02).
- **Code family** (FR-CODE-01), shown for the Codes category: free text such as "Distribution Code", so OGSERC can name its own families.
- **Enquiries** (only when the document itself names an address), **related documents** (never the document itself) and **tags**.

**Why:** one collection keeps one workflow for every instrument (FR-CODE-02, FR-CMS-03) and one place for search (step 10). A select instead of a categories collection: the categories are the menu, which the SRS fixes, and pages can be built for each.

**Tested:** `tests/e2e-db/documents.spec.ts` over HTTP on the running server: an editor's draft is invisible to visitors (also when they ask for drafts), the editor cannot publish, change the published version, unpublish or delete; a publisher publishes; an editor's later draft leaves the public version unchanged; a superseded document stays public with its status; web addresses are unique; each step is in the audit log. In a real browser: an editor's typing is saved without pressing anything, and is there after the session ends without warning and they sign in again (D-089).

**Since this collection, scheduled publishing is live** on the deployed config: `/api/payload-jobs/run` exists and refuses requests without `JOBS_RUN_SECRET` (401). Install the `deploy/run-jobs.sh` cron job after deploying it (RUNBOOK Section 6).

## D-092 News, Announcements, Events and Tenders collections (2026-11-23)

**Decision:** Four content collections, each built with `contentCollection()` (D-090), so each has autosave drafts, scheduled publishing, versions, the draft rules (D-049) and audit entries:
- **News** (`news`, FR-NEWS-01): title, date, author, category, summary, featured image, story (rich text), a gallery of the story's own photographs, attachments (document files), related documents. Author and category are optional free text: the SRS names no list and OGSERC has none yet.
- **Announcements** (`announcements`, FR-NEWS-03, FR-WEB-04): one of the four SRS categories (public notice, regulatory notice, service announcement, consultation notice), the date posted on the site (lists sort by it), the date on the notice if different, summary, text, attachments, related documents.
- **Events** (`events`, FR-NEWS-02): name, start and optional end (date and time), venue, summary, description, an optional registration link (https only), attachments, related documents.
- **Tenders** (`tenders`, SRS Section 4 and FR-WEB-02): title, reference, published date, closing date and time, summary, details, optional enquiries email, the tender documents. There is no "open/closed" field: pages work it out from the closing date, so a tender never shows as open after it closes because someone forgot.

Shared field builders (`src/fields/common.ts`) keep dates, attachments, related documents and summaries alike everywhere.

**Why:** the fields are the SRS's lists, nothing more; anything else (news categories, an announcements archive) waits until OGSERC asks. The real news story and public notice now in code move in during slice 5, their pages in step 9.

**Tested:** `tests/e2e-db/news-events.spec.ts`: for each collection over HTTP, an editor's draft is invisible to visitors (also asking for drafts), the editor cannot publish, a publisher can, visitors then see it, and the audit log has both steps; a plain-http registration link and an unknown announcement category are refused.

## D-093 Reports, FAQs, Pages, Galleries and site settings (2026-11-23)

**Decision:** Four more content collections built with `contentCollection()` (D-090), and one global:
- **Reports** (`reports`, FR-REP-01/02): title, type (the seven FR-REP-01 kinds: annual, quarterly, regulatory performance, market, consumer, research, statistics), period as free text ("Q3 2026"), date, summary, file (required), optional thumbnail and infographics (FR-REP-03). Data tables are a spreadsheet attached as the file until OGSERC supplies some and a page needs more.
- **FAQs** (`faqs`): question, answer, a topic OGSERC names, and an order number. No web address of their own; the FAQs page groups them by topic.
- **Pages** (`pages`): title, web address, optional summary, text. For information pages staff should be able to change (FR-CMS-01, FR-CON-01, FR-MET-01); step 5 decides which existing pages read their text from here.
- **Galleries** (`galleries`, FR-NEWS-04): title, date, summary, photos (from Media, with optional captions) and videos embedded from YouTube or Vimeo only (https), never uploaded: video files are large for the VPS and for visitors on mobile data, and the CSP (step 12) then needs only those two hosts.
- **Site settings** (global `site-settings`): contact details (address lines, phone, email, Google Maps link and embed address, the embed limited to Google Maps' own address, D-058), office hours, departments, social links, footer summary and the homepage slides (photograph, headline, text, button text, screen-reader text and link: a page of this site or an https address, never `javascript:` or `//`). Public to read (`allowAll`, listed in the access audit), changed by publishers and administrators, with 50 versions kept and a `settings.updated` audit entry naming the changed fields. Not a draft: a change shows straight away, which suits a phone number or office hours.

**Changed plan:** the homepage switch to the CMS moves from this slice to slice 5, with the import of the real news, notices and settings. Switching first would have emptied the live homepage's lists until the import.

**Tested:** `tests/e2e-db/content-collections.spec.ts` (was `news-events.spec.ts`): the draft rules and audit entries over HTTP for all eight collections after Documents; site settings readable by visitors, refused to editors, saved by publishers and audited; unsafe slide links refused. Unit tests for the link, map and video checks.

## D-094 `pnpm seed`: sample content for review databases only (2026-11-23)

**Decision:** `pnpm seed --database <name>` (`scripts/seed.ts`, `scripts/seed-payload.ts`, `src/lib/seed/sample-content.ts`) adds clearly marked sample content of every type (FR-CMS-08): a document per Regulatory Instruments category (one superseded, one consultation with its fields, one code with its family), three items of each other content collection, a sample PDF and three plain green images. Every title reads "[Sample …, OGSERC to supply]"; nothing is regulatory content (no fees, tariffs, licence data, real dates of events or legal text). In each collection one sample is a draft titled "must never show on the site", for checking the D-049 rule by eye. Site settings are not seeded: slice 5b's migration puts OGSERC's real contact details and slides in every database.

**Safeguards (owner's choice, 2026-11-23: never on the production database):**
- It refuses `NODE_ENV=production`, and runs only as `--database <name>` with the name `--show-target` printed; the live connection must be that database.
- It refuses any database whose audit log has a content, file, image or settings entry made by a staff account (D-083). That tells a database people work in from one only migrations and the seed have filled, which a rule such as "only samples present" could not once slice 5b's migration adds OGSERC's real news and notices to every database.
- It is idempotent (it skips samples already there, by title), and confirms itself like the other database scripts (D-047).
- The images are made with Node's zlib, not sharp, so it works where sharp cannot (D-056); the PDF is a real one-page PDF that passes Payload's own check.

**Tested:** unit tests (arguments, confirmation, refusal, every title marked, one draft per collection, all eleven categories, the files pass the upload checks); on the development database, a first run added 40 items and a second added none.

## D-095 The admin import map is regenerated, and CI checks it (2026-11-23)

**Problem:** Step 4 slices 2 to 4 added rich-text fields (a document's full text, a story, a notice's text, page text, FAQ answers) and ran `pnpm generate:types` but not `pnpm generate:importmap`. The admin panel finds the rich-text editor's components through the import map, so without them those fields showed no editor on the live admin panel (deployed 2026-11-23). Nothing else was affected; no content was lost (there was none yet).

**Decision:** the import map is regenerated (the rich-text editor's components added), and CI's lint job now runs `pnpm generate:types` and `pnpm generate:importmap` and fails if either file differs from the committed one. Both are generated without S3 settings, as in CI; the S3 adapter's client upload handler is not needed, because client uploads are off (D-086).

## D-096 The homepage, news, notices and contact details come from the CMS (2026-11-24)

**Decision (owner approved the approach on 2026-11-23):** Step 4 slice 5b moves the real content that sat in code into the CMS and switches the pages that show it:
- **How the content got in:** a data migration, `src/migrations/20261124_103400_real_content.ts`. The live server runs only the built site (no Payload command line) and its database is not reachable from outside, so a script cannot load the content from here; a migration runs by itself when the app starts after a deploy, in every database (live, CI, development, tests), so everyone sees the same content. It reads a frozen copy of the content (`src/migrations/data/content-2026-11.ts`, exported on 2026-11-24 by loading the old code files, so every word is as it was) and the photographs in `src/assets/` (now copied into the production image). It adds an item only if no item has its web address, an image only if none has its file name, and the site settings only if no contact email is set, so it never changes what staff made. Its `down` removes only what it added (not the settings).
- **What went in:** the NERC story with its seven photographs (the first as the featured image, the green "key points" box as a block in the rich text), the other five Latest updates items, the registration notice in full (sections, How to register, payment accounts, enquiries, sign-off, the Order it is issued under), the other four Public notices items, and the site settings (contact details and map, office hours, departments, social links, footer text, the three homepage slides with their photographs).
- **New fields:** News and Announcements get **"Link instead of a page of its own"**: an item such as "Order 002 is published" points at the Order and needs no text (the text is required otherwise); and **related links** (buttons beside the item). Announcements also get the **place of issue**, **issued under** (for example Order No. OGSERC/ORD/2026/001, shown under the title), **payment details** (bank accounts, which the Forms page also shows, D-066), **enquiries** and **sign-off**. Media gets a **card** size (640px wide), made only where sharp runs; on the VPS (D-056) pages use the original, which is why staff resize photographs before uploading. The site settings get the contact page's introduction. YouTube gets an icon, as the settings offer it.
- **Pages:** the homepage (slides, Latest updates, Public notices, contact section), the footer, the contact page, the legal pages' contact email, the Forms page's payment accounts and office hours, the News and Notices pages and their item pages, and the sitemap now read the CMS. The Notices page lists every published announcement (all five today) instead of only those with a page of their own. Uploaded images are given to `next/image` by their site-relative address (`src/lib/media-path.ts`): with SITE_URL set, Payload gives full URLs, which `next/image` refuses for a host it does not list, and the page failed with a 500 (caught by the database tests before merging). Rich text is drawn by Payload's own converter in the site's styles (`src/components/content/RichText.tsx`, no new library); a link in it is kept only if it is a page of this site, an https address, or an email or phone link (`src/lib/safe-href.ts`).
- **Every query runs as a visitor** (`overrideAccess: false`, no user), so only published items reach a page (D-049); `src/lib/cms/content.ts` is the only place pages read content from. Pages use their own Payload instance (`getPayload({ key: 'public-pages' })`): sharing the default one let a page start it with the page bundle's copy of Payload, and the API's error replies then lost their details (the production build's `instanceof` check failed across copies; CI's first-user test caught it, the D-051 trap). The cost is a second connection pool and some memory. Pages are made per visit (`connection()`), because the build has no database; React's `cache` shares a result within one request only (D-051). Caching across visits is for the step 11 performance pass.
- **Deleted:** `src/lib/placeholder-content.ts` (D-028), `src/lib/news/news-articles.ts`, `src/lib/notices/public-notices.ts`. The About OGSERC pages' text moved to `src/lib/about/content.ts` until step 5 (RUNBOOK Section 11), the contact form's enquiry types to `src/lib/contact/enquiry-types.ts` (part of the form) and the Forms page's submission details to `src/lib/forms/submission.ts`.

**Why a migration and not `pnpm seed`:** the seed is for samples in review databases and refuses the live one (D-094); this is real content that must exist everywhere, once.

**Tested:** the full main suite (desktop and 360px, with axe) against a test database holding only the migrations, as in CI; `tests/e2e-db/public-pages.spec.ts`: drafts on no public page, not at their own address and not in the sitemap; a published story shows without a deploy; an editor's draft of a published story leaves the public text unchanged; the real content is present. Unit tests for the link check and the "text or link" rule.

**Watch:** the first start after this deploy runs the migration, which uploads 11 photographs to the bucket; it took about 30 seconds against the hosted development database. A deploy that fails half way leaves photographs in the bucket without records; running it again is safe.

## D-097 The content migration's photographs are repaired on the live site (2026-11-25)

**Problem:** after D-096 was deployed, the owner saw that many photographs had changed. Checked from outside: the records were right (file names, sizes and descriptions), but ten of the eleven files in the bucket were copies of the first slide's photograph. With S3 storage, the storage plugin keeps the first file of a request in `req.context._payloadCloudStorage` and, for every later upload in the same request (the migration uploads all eleven in one), falls back to it (`getIncomingFiles`). Without S3 (development, CI) files go to disk directly, so no test saw it.

**Decision:**
- A repair migration, `20261125_090000_repair_content_photos`, uploads each original from `src/assets/` again over its own record, under the same file name (`overwriteExistingFiles`), clearing the plugin's saved file before each. Only the content migration's records are touched (file name and description both match); a photo staff have replaced or deleted is left alone. Pages, links and staff edits are unchanged.
- The content migration clears the saved file before each upload too, so a fresh database (for example after a move to another host) never gets the copies.
- **Rule for any future migration or script that uploads several files in one request:** clear `req.context._payloadCloudStorage`, `req.file` and `req.payloadUploadSizes` before each upload.

**Checked:** on the development database (local files), the repair ran and the files match the originals byte for byte. After the deploy, every live photograph is compared with its original from outside (sha256), the check that found the problem. Staff did not need to upload anything again.

## D-098 The About OGSERC pages come from the CMS (2026-11-25)

**Decision (owner approved the Step 5 plan on 2026-11-25, `docs/step-5-plan.md`):** the four About OGSERC pages (About Us, Our History, Vision, Mission and Values, OGSERC's Structure) read an **About OGSERC** global (`src/globals/AboutOgserc.ts`), one tab per page, with fields that match each page's layout: paragraphs, the "What we do" cards (title, text and an icon chosen from a list), the key dates, the PRIDE values, the organogram's description in words, the office beside the Chairman / CEO, and the divisions with their units. Each page's search engine description is a field too. Section headings ("What we do", "Key dates", "Our values: PRIDE", "Organogram") stay in code.
- **Why fields and not one rich-text box:** the approved layouts (cards, timeline, organogram) are drawn from the parts; a free-form box would lose them, or let an edit break them.
- **Why a global without drafts:** like the site settings (D-093), it is one set of text that is always public. Publishers and administrators change it (editors cannot), each change shows straight away, it is in the audit log (`settings.updated`, target "About OGSERC pages"), and the last 50 versions are kept, so a change can be undone from the admin panel. Read access is `allowAll`, listed in the access audit.
- **How the text got in:** `20261125_135900_about_content`, a data migration reading a frozen copy (`src/migrations/data/about-2026-11.ts`) of `src/lib/about/content.ts` and the pages' descriptions and organogram note, word for word. It fills the global only while it is empty, so it never replaces what staff wrote. `src/lib/about/content.ts` is deleted (RUNBOOK Section 11).

**Tested:** the About tests (desktop and 360px, with axe) read the same text from the CMS; `tests/e2e-db/content-collections.spec.ts`: visitors read the global, an editor cannot change it, a publisher's change shows on the page and is in the audit log.

## D-099 The repository moved to OGSERC's organisation and is public (2026-11-26)

**Problem:** on 2026-11-25 GitHub stopped running CI: the private repository on the owner's personal account had used more than the free plan's 2,000 Actions minutes a month (each run takes about 20 billable minutes across its jobs; November had about 150 runs), the overage ($12.52) was billed, and the payment failed. Nobody had set a budget, and the docs did not warn that CI could cost money.

**Decision (owner, 2026-11-25 and 26):**
- The repository moved from the owner's personal account to OGSERC's **`Ogserc-ICT`** organisation (it belongs to OGSERC; D-017's "stays on the personal account" is replaced), and the owner made it **public**: CI on public repositories uses no paid minutes. The charge stays with the personal account: the owner was given a waiver request for GitHub Support and the steps to set a $0 Actions budget there.
- **Branch protection is now enforced on `main`** (RUNBOOK 2.5): a pull request, with the five CI checks required, no required approvals (one reviewer, who cannot approve their own pull request), no force pushes or deletion; administrators can bypass it in an emergency only. This replaces "a rule to follow, not a setting" (D-019); the pre-push hook, the Claude Code deny rules and the gitleaks job stay.
- **What being public means:** anyone can read the code, the docs and the full history. Before and after the move: the gitleaks job scans every commit on every run and has always passed; no real IP addresses were ever committed; the benchmark screenshots were removed from `docs/reference/` (copies remain in old history, not worth a history rewrite for layout references); commit author emails in history are visible (owner informed). Nothing that is not fit to publish is committed from now on (CLAUDE.md): in particular, draft OGSERC documents stay local until published, and the draft Customer Service Standards regulation is in `.gitignore`.
- The server's copy now fetches from the new address (`git remote set-url`; the read-only deploy key moved with the repository); first deploy from it on 2026-11-26.

**If it is ever made private again:** set a $0 Actions budget with "stop usage" first, and expect CI to stop part-way through busy months.

## D-100 The Privacy Policy and Terms of Service come from the CMS (2026-11-26)

**Decision (Step 5 slice 2, `docs/step-5-plan.md`):** the two legal pages (FR-WEB-06, D-074) read their text from **Pages** entries with the web addresses `privacy-policy` and `terms-of-service`, so staff change them in the admin panel like any content: drafts with autosave, a publisher publishes, every change is in the audit log and version history. Pages gains a **Last updated** field (shown under the title as "Last updated: …"); the summary is the search engine description. The pages' addresses and titles stay in `src/lib/legal/legal-pages.ts` for the footer and the sitemap; if a page is unpublished, its address answers "not found", never a draft.
- **How the text got in:** `20261126_182700_legal_pages`, a data migration reading a frozen copy (`src/migrations/data/legal-2026-11.ts`), word for word: each numbered section becomes a heading, then its paragraphs and bullet list; the "Contact Us" line links the contact email from the site settings at the time the migration runs (info@ogserc.org.ng). It adds a page only if none has its address.
- **One difference from before:** the email in "Contact Us" was read from the site settings on every visit; it is now a link in the text, so if the contact email changes, staff change it on these two pages too.
- **Look:** drawn by the site's rich-text converter, with the legal pages' larger section headings and spacing kept by a `.legal-text` rule in `globals.css`.

**Tested:** the legal page tests (desktop and 360px, with axe; the same headings, quote, date and email link) against the CMS text; `tests/e2e-db/public-pages.spec.ts`: the pages come from the CMS, and an editor's unpublished change leaves the public text unchanged.

## D-101 The Consumer Complaint page: text from the draft regulation, unpublished until it is approved (2026-11-27)

**Decision (Step 5 slice 3, `docs/step-5-plan.md`; owner, 2026-11-27):** `/consumer-complaint` (FR-CON-01/02) reads a **Pages** entry with the web address `consumer-complaint`, like the legal pages (D-100). Its first text is a plain-English summary of OGSERC's **draft** Customer Service Standards and Protection Regulations, 2026 (marked "Draft for Commission review, not for gazette publication"; received 2026-11-25, kept out of git). Because the Regulations are not yet approved, the text goes in **as a draft** and stays unpublished until OGSERC confirms approval; then a publisher checks it against the final Regulations and publishes it in the admin panel. No code change is needed to go live.
- **Sections:** your rights, your obligations, how to complain (the escalation steps: the company's Customer Complaints Unit first; 15 days plus at most 15 more; after 30 days OGSERC's Customer Complaints Resolution Desk, acknowledgement in 3 working days, decision in two months; appeal in 10 working days), what to include (from the draft's Form 1), service standards (Chapter V and Schedule 5), billing and meter reading, disconnection and reconnection, fees (Schedule 2), safety, FAQs, contact. One line is a gap for OGSERC: general electrical safety advice ("[OGSERC to supply: …]", RUNBOOK Section 11). Nothing goes beyond the draft; each section's comment in `src/migrations/data/consumer-complaint-2026-11.ts` names the draft's sections it summarises. Section numbers are left out because the draft's own cross-references do not match its numbering.
- **Unpublished, the address shows "This section is being prepared"**, not a 404, because the menu and footer link to it; it is marked noindex and left out of the sitemap. So the menu entry is `ready: true` with that exception noted in `src/lib/navigation.ts` and `src/app/sitemap.ts`.
- **"On this page":** the page lists the text's section headings (h2) beside the text on wide screens and above it on phones, linking to ids made from the heading words (`src/lib/cms/outline.ts`); every rich-text h2 now carries such an id. The numbered list (the complaint steps) is drawn as numbered steps joined by a line, in plain CSS (`.consumer-text` in `globals.css`).
- **Information only:** no complaint form (Phase 2). Complaints go by email (the "complaints" department's email from the site settings when the migration ran, `ccu@ogserc.org.ng`) or by letter.
- **For OGSERC to settle in the draft before approval:** it calls the Commission's complaints office both "CCU" and "CCRD", and also mentions a "forum office"; "Report to the commission" says the Commission prepares the monthly complaints report while Form 2 says Service Providers use it; several cross-references point to the wrong sections (for example "Section 9(1)", "Section 22(a)", "Section 26(c)", "Section 39"); "Monetary standards of performance" is listed but has no text.

**Tested:** `tests/e2e-db/consumer-complaint.spec.ts` (the migration leaves it unpublished: "being prepared", noindex, not in the sitemap; published: the sections, the "On this page" links, the six steps, the email link, axe at 360px and 1280px with no overflow, in the sitemap; an editor's draft never shows; unpublished again it goes back); `tests/e2e/consumer-complaint.spec.ts` (the footer link, unpublished); `tests/unit/outline.spec.ts`.

## D-102 The first four documents move into the CMS (2026-11-28)

**Decision (Step 6 slice 1, `docs/step-6-plan.md`, approved by the owner on 2026-11-28):** Orders OGSERC/ORD/2026/001 and 002, consultation paper CP/2026/001 and the draft Order it consults on now live in the **Documents** collection (D-091), so staff can change, replace or withdraw them without a developer. `src/lib/documents/catalogue.ts` is deleted; the pages read the CMS through `src/lib/documents/store.ts` (as a visitor, `overrideAccess: false`: published documents only, and unpublished related documents left out, D-049).
- **How they got in:** `20261128_154400_documents`, a data migration reading a frozen copy (`src/migrations/data/documents-2026-11/`): each PDF is uploaded to the document files (the Backblaze bucket on the server, D-086) under its download name, clearing the storage plugin's saved file before each (D-097), then each document is created, published, with the same title, reference, dates, description, status, file description, tags, enquiries and consultation details; related documents are linked once all four exist. A document whose web address is taken is left alone. The PDFs moved from `public/documents/` to `src/assets/documents/` (the Docker image copies that folder), because a fresh database still needs them.
- **Full text:** the Orders' text goes into the rich-text field word for word. Two Payload blocks hold what plain rich text cannot: **Table** (`documentTable`: caption, column headings, rows of cells) and **Signatories** (names, roles, organisations; never signatures). Bold opening words ("WHEREAS:"), italic reference lines and indented items are kept. The page turns the rich text back into the blocks it drew before (`src/lib/documents/rich-text.ts`), so the look and the anchors (`#part-iii`, `#paragraph-10`, `#schedule-3`) are unchanged. Text is shown as plain words: a link or other formatting staff add inside a paragraph is not shown, as an issued document is reproduced as written.
- **Page count:** Documents gains an optional **Number of pages** field (`filePages`, schema migration `20261128_154308_step6_document_pages`), shown as "PDF, 2.5 MB, 20 pages". Sizes come from the uploaded file.
- **Old file addresses:** `/documents/<category>/<file>.pdf` (shared before the move) answer with a 308 redirect to the document's current file (`src/app/documents/[...path]/route.ts`), so a replacement file staff upload is found too. Only those four addresses exist; the redirect uses a relative address, so it works behind any proxy.
- **Consultation dates:** CP/2026/001's closing date is 7 December 2026 and its hearing 16 December 2026 in Abeokuta, extended from 30 November and 3 December (owner, 2026-11-28). The consultation paper PDF still prints the original dates.
- **Still in code until slice 2:** the registration forms and their guide (D-063); moved in by D-103.

**Tested:** `tests/unit/document-text.spec.ts` (both Orders' text goes into rich text and comes back block for block and word for word); `tests/e2e-db/document-pages.spec.ts` (the migration's four documents and their files on a fresh database; a draft document is in no list, Downloads or the sitemap, and its address is a 404; an unpublished related document is left out; an editor's draft leaves the public page unchanged); the Orders, Consultation and Downloads tests against the CMS files, and the old addresses' redirect.

## D-103 The registration forms and their guide move into the CMS (2026-11-28)

**Decision (Step 6 slice 2, `docs/step-6-plan.md`):** The eleven registration forms (REG-01A to REG-01K, version 2026.1, D-063) are now **Documents** in the **Forms** category, and the Registration Form Selection Guide's title, subtitle and rules are a **Pages** entry (`registration-form-selection-guide`). Staff can replace a form, correct a fee or edit the rules without a developer. `src/lib/forms/registration.ts` is deleted; the Forms page, Resources > Downloads and the Instrument types counts read the CMS as a visitor (`overrideAccess: false`, D-049).
- **Migration order:** the schema migration is dated before slice 1's data migration (`20261128_154400_documents`), not after it. Data migrations write through the current config, so on a fresh database `154400_documents` already inserts the new columns and fails if they do not exist yet. On the live server, where `154400_documents` has run, Payload still runs the new migration, as it runs every migration not recorded in the database. Rule for later: a migration that adds columns to a collection must sort before every data migration that writes to that collection.
- **New fields on Documents** (schema migration `20261128_154350_step6_form_fields`): an optional **Version** for any document, and, for the Forms category only, a **Registration form** group with the **Schedule 3 category** letter and the **Registration fee**. A form's description is the guide's "Who registers" text; its reference is the form code; its address and anchor are the code in lower case (`reg-01c`).
- **The guide's table is made from the forms**, not kept as a table in the guide page. This differs from the plan, which put the table in the page's text with the table block: built from the forms, each fee is held in one place (the form), so the table and the form entries can never disagree, and the table keeps its form-code links to each entry and its phone layout (D-063). The page holds the rest of the guide: title, subtitle (the table's caption) and "Rules for choosing" with its rules, which staff edit as ordinary rich text. The Commission's name above the title and the column headings stay as on Form REG-GUIDE. The payment details box stays between the table and the rules (D-066). The guide shows only while its page is published and at least one form has a Schedule 3 category; forms without one are listed under "Other forms".
- **How they got in:** `20261128_222100_registration_forms`, a data migration reading a frozen copy (`src/migrations/data/forms-2026-11.ts`): each Word file is uploaded to the document files under OGSERC's file name (clearing the storage plugin's saved file before each, D-097), then each form is created, published, dated 30 October 2026 (the day the forms went on the site); then the guide page, published. A form or page whose address is taken is left alone. The Word files moved from `public/forms/registration/` to `src/assets/forms/registration/` (the Docker image copies that folder).
- **Old file addresses:** `/forms/registration/<OGSERC file name>.docx`, shared in the public notice, emails and letters, answer with a 308 redirect to the form's current file (`src/app/forms/registration/[file]/route.ts`). Only those eleven addresses exist.
- **Forms have no pages of their own yet:** a form's link goes to its entry on the Forms page (`/regulatory-instruments/forms#reg-01c`), and the sitemap leaves forms out (the Forms page itself is listed). Step 6 slice 3 decides document pages for every category.
- **Downloads:** forms are listed in reference order with their date, version and status, and the same download names as before ("Download REG-01C (Generation of 10 MW or more), Word, 406 KB").

**Tested:** `tests/e2e/forms.spec.ts` (the guide still matches `docs/source/registration-guide.md` row for row and rule for rule; each form's download is its Word file from the CMS; the old addresses redirect); `tests/e2e/downloads.spec.ts`; `tests/e2e-db/forms-cms.spec.ts` (the migration's eleven forms and guide on a fresh database; a draft form is not on the Forms page, in Downloads or in the sitemap; an editor's unpublished change to the guide or a form leaves the page unchanged).

## D-104 One page design for every Regulatory Instruments category, and the overview with filters (2026-12-06)

**Decision (Step 6 slice 3, `docs/step-6-plan.md`):** Every Regulatory Instruments category is now a live page, built from one design, and `/regulatory-instruments` lists every published document with filters (FR-DOC-01, FR-DOC-03, FR-DOC-04, FR-CODE-01).
- **One list of categories** (`src/lib/documents/categories.ts`): value (the page address), label and a one-line introduction. The Documents collection's choices, the menu, the category pages and the overview's category filter all read it, so a category is added or renamed in one place. The introductions only say what a category holds ("Guidelines issued by the Commission."); they are navigation text, not regulatory content. The schema is unchanged (same values), so no migration.
- **Routes:** `/regulatory-instruments/[category]` and `/regulatory-instruments/[category]/[slug]` replace the hand-built Orders & Directives and Consultation pages; the addresses are unchanged. An unknown category, or a document asked for under another category, is a 404. A category with no documents says "No documents have been published in this category yet" (owner, 2026-11-28). Consultation keeps its note on how to comment (FR-DRAFT-02). All eleven menu entries, the overview and the footer's "Regulatory Framework" link are live, and the sitemap lists all eleven category pages.
- **Forms keep their own page** (`/regulatory-instruments/forms`, which takes precedence over `[category]`), and **forms still have no page of their own**: each is an entry at its anchor (`#reg-01c`) beside the selection guide and how to submit (D-103). A Word form has no text to show, so a separate page would only repeat the entry and split the guide from the forms. This settles D-103's open point.
- **Codes page** (FR-CODE-01): documents grouped under their **code family** (the existing field, D-091), families in alphabetical order, documents without one last under "Other codes".
- **Overview filters** (FR-DOC-04): category, year and status (published, superseded, revoked; drafts are never public), and newest or oldest first by publication date. A plain GET form: works without JavaScript and a filtered list has its own address to bookmark or share. Each value is checked against a fixed list (the year: four digits); anything else is ignored, and nothing from the address reaches a database query: the page filters the published documents it has already read as a visitor (`overrideAccess: false`, D-049). The canonical link of a filtered list is the overview itself. No paging yet: the store reads up to 500 documents; add paging when OGSERC's documents approach that.
- **Document pages for any file:** the PDF preview shows only for PDFs (Word and Excel files are downloaded), and the reference and kind of document are left out when a document has none.

**Tested:** `tests/unit/document-filters.spec.ts` (parsing, filtering, sorting, code families); `tests/e2e/regulatory-instruments.spec.ts` at 360px and desktop with axe (overview, filters without JavaScript, empty category, Codes, 404s, every menu entry live); `tests/e2e-db/document-pages.spec.ts` now also checks a draft never appears in the overview or a filter result it would match (D-049).

## D-105 Status notices, links both ways between documents, and consultations that close (2026-12-06)

**Decision (Step 6 slice 4, `docs/step-6-plan.md`):** A document's page shows its standing and its links to other documents from the fields the Documents collection already has (`supersededBy`, `related`, `consultation.finalDocument`, D-091). The schema is unchanged, so there is no migration.
- **Superseded and revoked (FR-DOC-05):** the page keeps its address and opens with a notice ("This document has been superseded" or "has been revoked", then "It is kept on this site for reference."). A superseded document names and links its replacement when that is published, and its details list "Replaced by". The replacement's details list "Replaces" for each published superseded document that names it. A `supersededBy` value left behind after the status changes back is ignored. Lists already label every status (D-104).
- **Related documents show on both documents:** a document page adds the published documents that name it as related to those it names itself, without duplicates. A related document that is not in force shows its status.
- **Consultations open and close by date (FR-DRAFT-01):** open until the end of the closing date, **Lagos time** (`src/lib/documents/consultation.ts`), whatever the server's time zone. Every page is made per visit (`cms()` calls `connection()`), so the change happens on the day with no deploy. Open: "Open for comments until 7 December 2026" and the "Have your say" panel with the email, address and subject line. Closed: "Closed for comments" and a "Consultation closed" panel with the closing date and hearing, without asking for comments. The final document shows once a staff member links it and it is published.
- **Drafts never show through a link (D-049):** every link is read as a visitor (`overrideAccess: false`), so an unpublished document comes back as a bare id and is left out: as a replacement, a final document, a related document or one naming this document.
- **The sitemap** already lists every published document with a page of its own from the CMS (D-102, D-104); nothing to add.
- **CP/2026/001 closes on 7 December 2026:** from 8 December its pages say "Closed for comments". `tests/e2e/consultation.spec.ts` expects whichever state the date gives.

**Tested:** `tests/unit/document-consultation.spec.ts` (Lagos date, open on the closing day, closed after it); `tests/e2e-db/document-links.spec.ts` (superseded notice and link, "Replaces", related on both documents, revoked notice, closed consultation with its final document, open consultation with a draft final document that never shows, a draft naming a document never shows); `tests/e2e/consultation.spec.ts` works on either side of the closing date.

## D-106 Tariff data in the CMS: licencees, customer categories and tariff schedules (2026-12-07)

**Decision (Step 7 slice 1, `docs/step-7-plan.md`, approved 2026-12-07):** Tariffs are structured records (FR-TAR-03), in three new content collections built with `contentCollection()` (drafts, scheduled publishing, versions, audit log, the published-content guard; the public reads only published items, D-049). One migration, `20261207_085114_step7_tariffs`. Nothing public changes in this slice.
- **Licencees** (`licencees`): name, web address, short name, licence category (the SRS Section 15 item 4 initial list: generation, transmission, distribution, trading, supply; OGSERC to confirm) and licence status. Created now with only the basics so tariffs name their provider from the same list the Step 8 register will use (owner's choice over a separate tariff-provider list). Step 8 adds the rest and the public register.
- **Customer categories** (`customer-categories`): name, optional code (as orders write it), description and display order. One list for every provider, so the lookup offers the same choices whichever provider is picked. Service bands (Band A to E) are on each rate, not categories.
- **Tariff schedules** (`tariff-schedules`): one provider's rates from a date: provider, **basis** (transitional tariff, kept by Order OGSERC/ORD/2026/002 until OGSERC's own order, or an OGSERC tariff order), the approving document (Energy Caps or Orders & Directives), effective from and optionally to (never before from), and **rates**: customer category, optional band, energy charge (₦/kWh), optional fixed charge (₦/month), optional **monthly energy cap (kWh) for unmetered customers** (owner's choice), notes. Each category-and-band pair once per schedule (`src/lib/tariffs/validate.ts`). Rates are numbers (Postgres `numeric`, no rounding), so the lookup and Step 10's search can use them. A provider's next schedule replaces the last, so earlier schedules are the history.
- **No real figures.** OGSERC has supplied none (SRS Section 15 item 5); none are copied from NERC or a licensee. The live page will say "No tariffs have been published yet" until OGSERC supplies signed-off figures.
- **Seed:** sample licencees and customer categories with the other collections, then sample schedules in a second pass (they link to them): an earlier and a current schedule for one licencee (history), one for another, a draft schedule, and in each a rate for the draft category; rates are made up with repeating digits (11.11, 22.22, 33.33 and multiples).
- **Older data migrations run with document locking off** (`src/migrations/data/without-document-locks.ts`). Every Payload update or delete first clears the document's edit locks, and on Postgres that query names a column for each collection in today's config. The first new collections since the data migrations (these three) made the 2026-11-25 to 2026-11-28 data migrations fail on a fresh database ("Failed query … licencees_id"): they run before this migration adds those columns. Each of their `up` and `down` steps now runs with `lockDocuments: false` on every collection and global (Payload's own setting, which skips the check), restored afterwards. Nobody can edit while migrations run, so nothing is lost. The live database already ran them, so only fresh databases (CI, tests, a new host) see the change. Any future data migration that updates or deletes through Payload uses the same wrapper.

**Tested:** `tests/unit/tariff-validate.spec.ts`; `tests/unit/seed.spec.ts` (samples marked, history, one draft, a rate for the draft category, made-up figures); `tests/unit/config-access.spec.ts` (visitors may read the three collections, published items only through `publishedOnly`).

## D-107 The Energy Caps page: tariff lookup, current tariffs and history (2026-12-07)

**Decision (Step 7 slice 2, `docs/step-7-plan.md`):** `/regulatory-instruments/energy-caps` becomes its own page (a static route, which takes precedence over `[category]`, as Forms does, D-104), built from the tariff data of D-106 (FR-TAR-01, FR-TAR-02). No schema change, no migration.
- **Order on the page:** the tariff lookup and its answer; **Current tariffs** (each provider's schedule in force today, Lagos date); **Coming into effect** (schedules starting later); **Tariff history** (earlier schedules, each opened with `details`, no JavaScript); **Customer categories** with their descriptions; OGSERC's text; **Energy Caps documents** (the category's documents, as before). Each part is left out while it is empty; with no published schedule the page says "No tariffs have been published yet" (the live site today: OGSERC has supplied no figures).
- **Which schedule applies** (`src/lib/tariffs/lookup.ts`): of a provider's published schedules covering the day (from its start date to its end date, if any), the one that started last. A later schedule therefore replaces an earlier one without anyone editing the earlier one's end date.
- **Lookup:** provider, customer category and date (today by default). A plain GET form: works without JavaScript and an answer has its own address. The provider and category must be ones the form offers and the date a real calendar day; otherwise there is no answer (a bad date falls back to today). Nothing from the address reaches a database query: the page filters the published schedules it has read as a visitor (D-049). The answer shows the rate for each band, with the schedule's basis, dates and approving document, or says plainly that no published tariff covers the provider on that day, or that its tariff sets no rate for the category.
- **Tables:** one row per category and band, columns only for figures given (fixed charge, monthly energy cap for unmetered customers, notes). Money as `₦62.33` (two to four decimals, as approved); caps as `150 kWh`. Each table scrolls sideways inside a focusable region at 360px, so the page never does.
- **Drafts never show:** a schedule, provider or category that is not published comes back from Payload as a bare id and is left out: a schedule without its provider is not listed, a rate without its category is not shown, and a draft category is not a lookup choice.
- **OGSERC's text** is the Pages entry with web address `energy-caps`: its summary is the page's introduction, its text the tariff methodology and review process (FR-TAR-01). The Pages list in the admin panel now names the web addresses pages are found by. Until it is published the page shows the category's one-line introduction and no such section.

**Tested:** `tests/unit/tariff-lookup.spec.ts` (schedule in force on edge days, current/upcoming/history, lookup input checks, money); `tests/e2e/energy-caps.spec.ts` (the empty state, unknown lookup values, axe and no sideways scroll at 360px); `tests/e2e-db/energy-caps.spec.ts` (with tariffs: current, upcoming and history, lookup on a past and present day, "sets no rate" and "no published tariff" answers, a draft schedule, provider and category never showing, axe and no sideways scroll at 360px with an answer).

## D-108 Licencee records: authorisations, licence categories and Registered Operators in the CMS (2026-12-07)

**Decision (Step 8 slice 1, `docs/step-8-plan.md`, approved 2026-12-07):** Each licencee is one CMS record holding every **authorisation** it has: licence, permit or registration (FR-LIC-04, Order OGSERC/ORD/2026/001). The register, verification (slice 2), Registered Operators and the tariff lookup (D-107) all read these records.
- **Authorisations** (an array on Licencees): kind, number, category, issued by (OGSERC, or NERC before the transfer), issue date, expiry date (never before issue), status (current, suspended, expired, revoked). These replace D-106's single category and status fields.
- **Numbers are unique** across all licencees, drafts included, compared without spaces or letter case (`src/lib/licences/numbers.ts`), so verification always has one answer. A hidden `numberKey` holds the compared form, filled in on save. The check queries with `overrideAccess: true` because it must see every record; it runs in the field's validation on the server and never takes values from the request into anything but that comparison.
- **Profile fields** for FR-LIC-02: logo, location (shown in the register), phone, email, website (https only), address, service area, and links to its regulatory documents and orders.
- **Licence categories** are a content collection (`licence-categories`) staff manage, not a fixed list (owner: start with "Registration" only; staff add OGSERC's confirmed categories). Slice 3 adds their details for the Licensing & Registration page.
- **Registered Operators** (D-088) now reads the CMS: published licencees' **current registrations**, by issue date where given, then by number. A suspended, expired or revoked registration leaves this list (the register, slice 2, shows every status). `src/lib/operators/registered-operators.ts` is deleted.
- **Migrations:** `20261207_112431_step8_licencee_fields_out` drops D-106's two fields (the live database has no licencees, so nothing is lost), `20261207_112512_step8_licencee_records` adds the new tables and columns, and `20261207_112600_registered_operators` adds the "Registration" category and VERGE POWER LIMITED (OGSERC/REG/2026/F-DIS/0001), exactly as supplied on 2026-11-23, with no issue date (none was given). The schema change is two migrations because `migrate:create` asks, in a terminal, whether a new enum renames an old one when one migration both removes and adds; split in two, it asks nothing.

**Tested:** `tests/unit/licence-numbers.spec.ts`; `tests/unit/seed.spec.ts` and `config-access.spec.ts` (licence categories); `tests/e2e-db/content-collections.spec.ts` (content rules for licence categories; a number refused on a second licencee whatever its case and spaces; Registered Operators shows VERGE and a published current registration, never a draft or a suspended one); `tests/e2e/registered-operators.spec.ts` unchanged (VERGE as operator 1, now from the migration).

## D-109 The licence register, licencee profiles and verification (2026-12-07)

**Decision (Step 8 slice 2, `docs/step-8-plan.md`):** Three public pages read the licencee records of D-108, published ones only (`overrideAccess: false`, D-049).
- **`/licences`, the licence register (FR-LIC-01):** every published licence, permit and registration: licencee (linking to its profile), type (the kind, plus its category where the category says more), location, number and status. Search by name, short name or number (numbers compared without spaces or letter case), and filters for type, category and status. It is a plain GET form, like the Regulatory Instruments filters (D-104), so it works without JavaScript and a search has its own address. A table from medium screens up and cards on phones, so nothing scrolls sideways at 360px; only one is displayed, so assistive technology meets the list once.
- **Status as shown is the standing today:** the record's status, except that a current authorisation past its expiry date (Lagos date, `todayInLagos`) shows as **Expired**. The register, profiles, filter and verification all use this one rule (`standingOf` in `src/lib/licences/register.ts`).
- **`/licences/<licencee>`, the profile (FR-LIC-02):** each authorisation with its number, type, issuer, issue and expiry dates and status; service area; related orders (linked documents in Orders & Directives) and its other regulatory documents; and logo and contact details. Each item shows only when the record has it. A draft licencee, or any unknown address, is a 404. A category or document that is not published is left out.
- **`/licences/verify` (FR-LIC-03):** a visitor enters a number. The page reads the published register and compares the typed number with each entry, so what is typed never reaches a database query. The answer is **Valid** (standing current), **Not valid** with the standing (expired, suspended or revoked) and the holder, or **No match found**, with a link to contact OGSERC. It always states the date it was checked against. It says only what the record says.
- **Values from the address** are checked against fixed lists (type, status), the published categories (category), or trimmed and capped at 200 characters (search, number), and are only compared.
- **Navigation:** the utility bar's "Licences" and the footer's "Licences & Permits" now open the register. The Regulatory Instruments "Licences" documents page and Registered Operators link to the register and verification. The sitemap lists both pages and every published licencee's profile.
- A licencee whose address (slug) is `verify` would be hidden behind the verification page. Staff should not use it; no real name produces it.

**Tested:** `tests/unit/licence-register.spec.ts` (standing, filters from the address, search, verification); `tests/e2e/licences.spec.ts` (axe and no sideways scrolling at 360px on all three pages, with and without answers; VERGE in the register, on its profile and verified whatever its spaces and case; no match; unknown profile 404; cards on phones; utility and footer links); `tests/e2e-db/content-collections.spec.ts` (a draft licencee, a newer draft of a published one, and a draft category never appear in the register, a profile, verification or the sitemap).

## D-110 The Licensing & Registration page: licence category details from the CMS (2026-12-07)

**Decision (Step 8 slice 3, `docs/step-8-plan.md`):** `/mandate/licensing-and-registration` (FR-LICP-01 to FR-LICP-05) lists the published licence categories beside the chosen one's details. Owner's choices (2026-12-07): Registration's text is the selection guide's own words only, and the page's buttons are links.
- **Category details (FR-LICP-02, FR-LICP-04):** each licence category gets an optional **description** (rich text), **requirements checklist** (one item per row), **application form** and **guidelines** buttons (a page of this site or an https address, with optional button words; usually "View Application Form" and "View Guidelines"), and **fees** (text, a link, or both). Each detail shows only when filled in. Links, not chosen documents, because Registration has eleven forms and its guide is a page, not a document; in Phase 3 the application form button can simply point to the online application.
- **Addresses:** each published category has its own page, `/mandate/licensing-and-registration/<category>`, so choosing one needs no JavaScript. The main address shows the first category in staff's order. On phones the list sits above the details. Any other address is a 404; the address is only compared with the published categories.
- **Registration's details** (data migration `20261207_205800_registration_category_details`), from Form REG-GUIDE version 2026.1, word for word: the description is the guide's subtitle and its first rule ("One registration covers all your activities and locations in Ogun State (para 11(4))."); the buttons go to the forms and the guide on the Forms page (`#forms-title`, `#guide-title`), and the fees link to the guide's fee table. No requirements checklist: OGSERC writes it in the admin panel. The migration fills only details that are empty, so it never replaces staff's work. The schema is `20261207_112550_step8_licence_category_details`, dated before slice 1's data migration `20261207_112600_registered_operators` because that one reads licence categories through the current config (the D-103 rule); on the live server, where `112600` has run, Payload still runs it.
- **How to apply (FR-LICP-03):** three steps titled as in the SRS (select the licence type, submit documents, receive approval), each with one line of plain instructions; step 2 links to "How to submit" on the Forms page (the Registry or email, D-103). The step text is the page's own wording, like table headings, not regulatory content.
- **Page text:** an optional Pages entry `licensing-and-registration`: its summary replaces the introduction under the title, and its text shows above the categories. None exists yet; until staff publish one, the page has a one-line introduction.
- **Links (FR-LICP-05):** the licence register, verification, and the chosen category's fees.
- Mandate > Licensing & Registration goes live; the sitemap lists each published category's page. Pages are read as a visitor (`overrideAccess: false`, D-049).

**Tested:** `tests/e2e/licensing.spec.ts` (axe and no sideways scrolling at 360px and desktop; Registration chosen, with the guide's words, no requirements, the three links; How to apply; related links; the Forms page anchors exist; unknown category 404; the Mandate menu link); `tests/e2e-db/content-collections.spec.ts` (a draft category, a newer draft of a published category's details, and a draft page text never appear on the page or in the sitemap).

## D-111 Notices of meetings: date, time and venue, flyers, and the stakeholders meeting of 16 December 2026 (2026-12-08)

**Decision (content PR, owner, 2026-12-08):** OGSERC's stakeholders engagement meeting on the draft Order and Consultation Paper OGSERC/CP/2026/001 (Wednesday 16 December 2026) goes on the site as a consultation notice with its two printed flyers, and leads the homepage slideshow.
- **Announcements gain two optional fields.** **Meeting or hearing** (date, time as printed, venue, address): with a date, the notice page shows a box with the date (and weekday), time and venue above the text, as on OGSERC's printed invitation. **Flyers** (up to four images from Media): shown below the text, each linking to its full-size file. Each image's description (alt text) gives the flyer's key details, because the details printed on a flyer are not readable to screen readers. Both are generic, so staff can reuse them for any later meeting or hearing.
- **The notice** (data migration `20261208_085100_stakeholder_meeting`): title, summary, date, time, venue, agenda, who should attend, partners and enquiries come from the two flyers and OGSERC's invitation letter, worded as issued. Links to the consultation paper and the draft Order. Enquiries: the Secretary to the Commission, info@ogserc.org.ng (both on flyer 1).
- **Where the sources differ, the notice follows two of the three:** the venue is "AAE&T Limited (formerly Park Inn by Radisson)" (the letter and flyer 2; flyer 1 says "AA Entertainment Hotel (Park Inn by Radisson Abeokuta)"), with flyer 1's street address; the time is 10:00 am to 3:00 pm (the letter and flyer 2; flyer 1 gives only 10:00 am). Confirmed by the owner (2026-12-08). The flyers themselves are published as printed; flyer 2's QR code leads to OGSERC's website (owner).
- **Homepage slide:** added first, linking to the notice, with a graphic made for it (`src/assets/notices/stakeholder-meeting-hero.jpg`: a calendar card in the brand colours, drawn from the flyers' green, gold band and pattern; rendered from HTML with the project's Playwright browser, no new library). Its content sits in the image's middle band, because the hero crops the top and bottom on wide screens. The headline and text are short so the hero keeps its height (all slides share it). The migration adds the slide only if there is room (six at most) and no slide links to the notice; it never removes staff's slides. **After the meeting, staff remove the slide** in Site Settings > Homepage slides; the notice stays as a record.
- **Migration order:** the schema migration `20261124_103350_notice_meeting_flyers` is dated just before `20261124_103400_real_content`, the first data migration that writes announcements (the D-103 rule: data migrations write through today's config, so on a fresh database the columns must exist first). On the live server Payload runs it anyway, as it runs every migration it has not recorded. Because Payload diffs new migrations against the newest snapshot by file name, the newest snapshot (`20261207_112550_step8_licence_category_details.json`) now includes these columns too (they exist at that point on every database), so the next `migrate:create` does not add them again.
- **Latest updates** (data migration `20261208_110000_meeting_latest_update`, owner, 2026-12-08): an item that links to the notice, with a 16:9 card version of the calendar graphic (`src/assets/notices/stakeholder-meeting-card.jpg`, 87 KB). The homepage shows six updates, so with only the migrations' content, Order 001 drops to the News page.
- **The consultation's older items** (data migration `20261208_085200_consultation_dates`, owner, 2026-12-08): the homepage notice's title and summary and the Latest updates item still gave the original closing date, 30 November; they now say 7 December 2026 (the extended date, D-102), and the update mentions the 16 December meeting. Each text changes only if it is still the old wording, so staff's edits are kept.
- The homepage's Public notices list shows five, so with only the migrations' content, Order 001's notice drops to the Notices page.

**Tested:** `tests/e2e/notices.spec.ts` (axe and no sideways scrolling at 360px and desktop; the date, time and venue box; headings and links; both flyers load with descriptions and open full size; listed, and the homepage's first slide leads to it); `tests/e2e/hero-carousel.spec.ts`, `homepage.spec.ts` and `splash.spec.ts` updated for four slides and the new first slide and notice. Run locally on a freshly migrated test database.

## D-112 Holding the first homepage slide: "Show only the first slide" (2026-12-08)

**Decision (owner, 2026-12-08):** the stakeholders meeting slide stays on the homepage, without the slideshow, until the meeting on 16 December 2026; afterwards the slideshow returns.
- **Site Settings > Homepage slides** gets a tick box, **Show only the first slide**. While ticked, the homepage shows only the first slide; the other slides stay in the list, untouched. Unticking it brings the slideshow back as it was. Staff can reuse it for any announcement.
- **One slide does not rotate:** the carousel runs no timer and shows no Pause button when it has a single slide (nothing moves, so WCAG 2.2.2 does not apply). This also covers a site with only one slide.
- **Migrations:** schema `20261124_103351_hero_first_slide_only`, dated before `20261124_103400_real_content` (which writes the site settings), with the column added to the newest snapshot, as for D-111. Data `20261208_110100_hold_meeting_slide` ticks the box only if the first slide is the meeting's.
- **After 16 December (staff, in the admin panel):** untick **Show only the first slide**, delete the meeting slide, save.
- **Tests:** the migrations hold the slide on every database, so the public suite checks the held homepage (one slide, "1 of 1", no button, unchanged after 20 seconds) and skips the slideshow tests, saying why. The database-backed suite lifts the hold as an administrator would (`tests/e2e-db/hero-unhold.spec.ts`), then runs `tests/e2e/hero-carousel.spec.ts` in full as the `hero-rotation` project. The carousel sets `data-hydrated` once it runs in the browser; the homepage and smoke accessibility scans wait for that instead of the Pause button.

## D-113 Tenders: open and closed lists, tender pages, and the homepage section (2026-12-08)

**Decision (Step 9 slice 1, `docs/step-9-plan.md`):** Media Center > Tenders goes live, from the Tenders collection (D-092). Published tenders only (`overrideAccess: false`, D-049).
- **`/media-center/tenders`:** open tenders first, closing soonest first, then **closed tenders**, most recently closed first, kept as a public record. With none open, the page says "There are no open tenders at the moment."
- **Open or closed** is worked out each time the page is shown: open until the closing date and time, closed from that moment (`isTenderOpen` in `src/lib/tenders/tenders.ts`). Nobody has to close a tender.
- **Times are shown in Lagos time** ("15 December 2026, 12:00 pm", `formatDateTime`), whatever the server's time zone. Staff enter them in the admin panel in their own browser's time zone, which for OGSERC staff is Lagos time; they are stored as UTC.
- **A tender's page** (`/media-center/tenders/<tender>`): its details; beside them its status, reference, published and closing dates, the tender documents (file name, type and size) and the enquiries email if given. A draft or unknown tender is a 404.
- **The homepage Tenders section returns** (FR-WEB-02), with up to three open tenders, closing soonest first, and stays out while none is open, as D-062 wanted until OGSERC has real ones. Events stay hidden until slice 2.
- File type and size helpers move from the documents store to `src/lib/cms/files.ts`, shared by tenders and, later, events and reports.
- The sitemap lists every published tender's page, open or closed.

**Tested:** `tests/unit/tenders.spec.ts` (open until the closing instant; order; Lagos time across midnight); `tests/e2e/tenders.spec.ts` (axe and no sideways scrolling at 360px and desktop; the empty page; no homepage section without tenders; unknown tender 404; menu link); `tests/e2e-db/content-collections.spec.ts` (an open, a closed and a draft tender, and a newer draft of a published one: lists, pages, documents, the homepage and the sitemap show published ones only, in the right sections).

## D-114 A Christmas hat on the header logo, 1 December to 6 January (2026-12-08)

**Decision (owner's request, 2026-12-08):** In the Christmas season the "O" of the OGSERC wordmark in the header wears a small Santa hat.
- **When:** from 1 December to 6 January inclusive, by the Lagos date (`isChristmasSeason` in `src/lib/season.ts`). It appears and goes away by itself each year; nobody has to remember to remove it. Every page is made per visit (the footer reads the CMS), so the date is checked on each visit.
- **How:** a tiny inline SVG (`src/components/layout/ChristmasHat.tsx`), no image request and no JavaScript. It is placed absolutely over the wordmark, so the header keeps its size and nothing shifts; it is `aria-hidden` and ignores the pointer, so the logo link and its name are unchanged. The OGSERC logo file itself is not altered. Only the header has it; the footer, the splash and the browser icon do not.
- **Colour:** one new theme colour, `festive` (#c8102e), for the hat only and never for text (CLAUDE.md: colours are defined once in the theme). The white fur and pom-pom are outlined in `line-strong` so they show on the white header.
- To turn it off early, or keep it off in later years, change or remove `isChristmasSeason`'s use in `Logo.tsx`.

**Tested:** `tests/unit/season.spec.ts` (the season's first and last days, and days outside it); `tests/e2e/christmas-hat.spec.ts` (the hat is there only in season, `aria-hidden`, ignores the pointer, and the logo link keeps its name). The header's existing axe tests cover it at 360px and desktop.

## D-115 Events: upcoming and past lists, event pages, and the homepage section (2026-12-08)

**Decision (Step 9 slice 2, `docs/step-9-plan.md`):** Media Center > Events goes live, from the Events collection (FR-NEWS-02, D-092). Published events only (`overrideAccess: false`, D-049). (D-114 is the Christmas hat, PR #98.)
- **`/media-center/events`:** upcoming events first, soonest first, then **past events**, most recent first, kept as a public record. With none upcoming, the page says "There are no upcoming events at the moment."
- **Upcoming or past** is worked out each time the page is shown: an event is upcoming until its end time, or, if it has none, until its start day is over in Lagos (`hasEnded` in `src/lib/events/events.ts`). Nobody has to move it.
- **Times in Lagos time**, as for tenders (D-113): "16 December 2026, 10:00 am to 2:00 pm", or both dates in full when an event runs over several days. The date tile shows the Lagos day.
- **An event's page** (`/media-center/events/<event>`): its description (or its summary when it has none); beside it whether it is upcoming or past, when and where, a **Register for this event** button while it is upcoming and has a registration link, its documents (file name, type and size) and its related regulatory documents. A past event keeps its page but no longer offers registration. A draft or unknown event is a 404.
- **The homepage Events section returns** (FR-WEB-02) with up to three upcoming events, beside Tenders, and stays out while none is upcoming (D-062). The two share one band, shown only when either has items.
- The sitemap lists every published event's page, upcoming or past.

**Tested:** `tests/unit/events.spec.ts` (past from the end time; without one, at Lagos midnight; order; how the time reads); `tests/e2e/events.spec.ts` (axe and no sideways scrolling at 360px and desktop; the empty page; no homepage section without events; unknown event 404; menu link); `tests/e2e-db/content-collections.spec.ts` (an upcoming, a past and a draft event, and a newer draft of a published one: lists, pages, documents, registration only while upcoming, the homepage and the sitemap).

## D-116 Photos & Videos: gallery list and pages; videos load only on play (2026-12-08)

**Decision (Step 9 slice 3, `docs/step-9-plan.md`):** Media Center > Photos & Videos goes live, from the Galleries collection (FR-NEWS-04, D-093). Published galleries only (`overrideAccess: false`, D-049). No migrations.
- **`/media-center/photos-and-videos`:** every published gallery, newest first, as cards with the first photo, the date, the summary and what it holds ("12 photos, 2 videos"). With none, the page says "No photos or videos have been published yet."
- **A gallery's page** (`/media-center/photos-and-videos/<gallery>`): its Photos, then its Videos. A draft or unknown gallery is a 404.
- **Photos use the site's existing photo viewer from news stories (D-069)**, with each photo's optional caption under its thumbnail and in the viewer. This **changes the plan's "No lightbox" choice**: the viewer was already built, adds no new JavaScript to load, and without JavaScript every thumbnail is still a plain link to the full-size image, which is what the plan wanted. If the owner prefers plain links, the gallery page can drop the viewer in one line.
- **Videos (owner's choice, plan question 1):** each shows as a green panel with the title, a gold play button and a "Watch on YouTube/Vimeo" link. Nothing is fetched from YouTube or Vimeo until the visitor presses play; then the player loads in privacy mode (`www.youtube-nocookie.com`, Vimeo with `dnt=1`) and takes keyboard focus, as the office map does (D-058). Without JavaScript, or for an address whose video cannot be read (a channel page, for example), only the link shows. Thumbnails from YouTube are not used, because fetching them would itself contact YouTube. Staff may paste the watch, short (`youtu.be`), embed, Shorts or live address; `src/lib/galleries/videos.ts` reads them.
- **Content Security Policy (step 12):** the strict policy must allow `frame-src https://www.youtube-nocookie.com https://player.vimeo.com`.
- The sitemap lists every published gallery's page.

**Tested:** `tests/unit/gallery-videos.spec.ts` (the YouTube and Vimeo address forms; addresses that stay links; other sites and plain http refused); `tests/e2e/photos-and-videos.spec.ts` (axe and no sideways scrolling at 360px and desktop; the empty page; unknown gallery 404; menu link); `tests/e2e-db/content-collections.spec.ts` (a published and a draft gallery, and a newer draft of the published one: the list, pages and sitemap show published ones only; in a browser, the photo and caption show, nothing is requested from YouTube before play, and pressing play loads the privacy-mode player and focuses it).

## D-117 Reports & Publications and Statistics (2026-12-08)

**Decision (Step 9 slice 4, `docs/step-9-plan.md`):** Resources > Reports & Publications and Resources > Statistics go live, from the Reports collection (FR-REP-01 to FR-REP-03, D-093). Published reports only (`overrideAccess: false`, D-049). No migrations: the collection already has every field (title, type, period, date, summary, file, optional cover, infographics).
- **`/resources/reports-and-publications`:** every published report, newest first, as cards (cover if any, type, period, date, summary), with **filters for type and year** (by the report's date). Like the Regulatory Instruments overview (D-104), a plain GET form: it works without JavaScript, a filtered list has its own address, every value is checked against a fixed list (the year: four digits), and nothing from the address reaches a database query. The filters show only once there is a report. With none: "No reports or publications have been published yet."
- **A report's page** (`/resources/reports-and-publications/<report>`): its summary, cover, a **Download the report** button with the file's type and size, its infographics in the site's photo viewer (D-069), and its type, period and date. A draft or unknown report is a 404.
- **`/resources/statistics`** (FR-REP-03): the reports of type "Statistics", newest first, each with its summary, infographics and a **Download the data** button (OGSERC's data tables are the report's file, for example an Excel workbook). Each also has its own page above. With none: "No statistics have been published yet." Data tables are not drawn as web tables: OGSERC has supplied none, and a spreadsheet download keeps the numbers exact; revisit if OGSERC wants tables on the page.
- The list of report types moves from the collection to `src/lib/reports/reports.ts`, so the collection's choices and the type filter read one list (same values, so no migration). The filter choice list is now a shared component (`FilterSelect`), used by both overviews.
- The seed's published sample is now a Statistics report with infographics, so the statistics page has something to review.
- The sitemap lists every published report's page.

**Tested:** `tests/unit/report-filters.spec.ts` (parsing, unknown values ignored, order, filters, years); `tests/e2e/reports.spec.ts` (axe and no sideways scrolling at 360px and desktop for both pages; the empty pages; unknown report 404; menu links); `tests/e2e-db/content-collections.spec.ts` (a statistics and an annual report, a draft, and a newer draft of a published one: list order, type and year filters, the report page and its download, the statistics page, 404 for the draft and the sitemap; in a browser, the filter form and a report page's infographic).

## D-118 Tariff & Metering Information, Consumer Education and Useful Links as CMS text pages (2026-12-08)

**Decision (Step 9 slice 5, `docs/step-9-plan.md`, owner's choice on question 2):** The last three Resources items become pages whose words are a **Pages** entry staff write, found by the same web address: `tariff-and-metering` (FR-MET-01), `consumer-education` (FR-CON-01) and `useful-links`. No migrations and no text: OGSERC supplies the words (nothing is invented).
- **Until its entry is published, each address shows "This section is being prepared"**, marked noindex and left out of the sitemap, exactly as the Consumer Complaint page did before its text (D-101). The menu links to the real addresses (`ready: true`, with that exception in `src/app/sitemap.ts`). Publishing the entry in the admin panel is all it takes to go live; unpublishing takes it back.
- **One route** (`src/app/(frontend)/resources/[page]/page.tsx`) serves the three, from one list (`src/lib/resources/text-pages.ts`). Downloads, Reports & Publications and Statistics keep their own folders, which take precedence; any other address under `/resources/` is a 404.
- **The page:** the title band with the entry's summary, the text with its "On this page" list made from its section headings (the Consumer Complaint page's, now a shared `OutlinedText` component), and **Related pages**: for Tariff & Metering Information, Energy Caps, Rules & Regulations, Standards and Codes (where the metering regulations and standards are published, FR-MET-01); for Consumer Education, Consumer Complaint. These are navigation, not content; staff can add any other link in the text.
- The Pages collection's admin description lists the three addresses, so staff know what to call the entries.
- The seed publishes placeholder text for Tariff & Metering Information and Consumer Education, and leaves Useful Links out, so both states can be reviewed.

**Tested:** `tests/e2e/resources-pages.spec.ts` (each menu link; unpublished: "being prepared", noindex, not in the sitemap; axe and no sideways scrolling at 360px and desktop; other `/resources/` addresses 404); `tests/e2e-db/content-collections.spec.ts` (a published page with two sections and a newer draft, and a draft page: the text, the "On this page" link, the related pages, the sitemap; the draft stays "being prepared" and the newer draft's words never show). The Consumer Complaint tests cover the shared component.

## D-119 The FAQs page: published questions grouped by topic, one anchor per question (2026-12-09)

**Decision (Step 10 slice 1, `docs/step-10-plan.md`, owner's answer to question 3):** `/faqs` goes live before search, so FAQ results have a page to link to, and the utility bar's FAQs link and the homepage quick service stop going to "being prepared".
- **Content:** published FAQs only, read as a visitor (`overrideAccess: false`, D-049), so a draft question, and a newer draft of a published answer, never show. Staff add and edit questions in the existing FAQs collection (D-093); no schema change and no migration.
- **Layout:** questions grouped under the topic staff type in (topics differing only in case or spaces are one topic); topics in the order of their first question, questions by their order number, then by wording. A "Topics" list links to each topic when there are two or more. Every answer is on the page, with no JavaScript and no accordion, so it prints, reads in any browser and can be found with the browser's own find.
- **Anchors:** each question's heading has the id `faq-<id>` (from the record, so rewording a question keeps its link); search links to `/faqs#faq-<id>`.
- **Empty:** "No questions have been published yet." The page is in the sitemap like the other list pages. Nothing is invented: OGSERC supplies the questions; the seed has clearly marked samples.

**Tested:** `tests/unit/faqs.spec.ts` (grouping, ordering, merged topics, safe unique anchors); `tests/e2e/faqs.spec.ts` (empty page, axe and no sideways scrolling at 360px and desktop, header and homepage links); `tests/e2e/mobile-drawer.spec.ts` (the drawer's FAQs link opens `/faqs`); `tests/e2e-db/content-collections.spec.ts` (two published questions in order under their topic, the anchor, the sitemap; a draft question and a newer draft answer never show).

## D-120 The search index: one row per published item, Postgres full-text search, filled by a queued job (2026-12-09)

**Decision (Step 10 slice 2, `docs/step-10-plan.md`):** the site search (slice 3) reads one hidden table, `search_index`, with a row for each published item visitors can open: regulatory instruments, tariff schedules, licencees and licence categories, news, public notices, reports, FAQs, tenders, events, photo and video galleries, and the Pages entries that have a page of their own (legal pages, Consumer Complaint, the Resources text pages, the Energy Caps and Licensing introductions, the registration guide). Nothing outside the site: plain PostgreSQL, no extension (portability rules).
- **Row:** group (for the results' headings), title, summary, date, the item's public address, and its other words as plain text (rich text, blocks included; references, tags, venues, captions and similar), cut at 200,000 characters. The mapping is one pure module (`src/lib/search/entries.ts`); a news item or notice that links elsewhere uses its link only when it is safe (D-096), and an item with no public address gets no row.
- **Full text:** `search_vector`, a `tsvector` column Postgres generates from title (weight A), summary (B) and body (C) with the built-in English configuration (word stems: "meter" finds "meters"), with a GIN index. It is added by the migration's SQL; Payload does not know the column and never writes it.
- **Only published content (D-049):** every searchable content collection gets two hooks from `contentCollection()`. After any save the item is read back as stored: drafts are kept as versions, so a draft saved over a published item leaves the published row and words; an unpublished or draft-only item has no row; deleting an item removes its row. Rows are only written when they change, so autosave costs two small reads.
- **Nobody reads or writes the table through Payload** (every access rule `denyAll`, hidden in the admin panel); server code writes it with `overrideAccess`, and slice 3 queries it with parameterised SQL.
- **Filling it on the live server:** `20261209_085200_queue_search_rebuild` queues one "Rebuild the search index" job with plain SQL; `deploy/run-jobs.sh` runs it within 5 minutes, as it runs scheduled publishing. The job reads the content with the running site's code. A migration that read the collections itself would break on a fresh database once later migrations change those tables (the lesson of D-103 and the document-locks fix). The job also removes rows whose item is gone, so queuing it again repairs the index.
- **Migration order (the D-103 rule):** the table's migration, `20261124_103352_search_index`, is dated just before the first data migration (`20261124_103400_real_content`), because data migrations write content through today's config and its hooks now write this table. On the live server Payload runs it anyway, as it runs every migration it has not recorded. Its columns are folded into the newest snapshot (`20261207_112550_…json`), so the next `migrate:create` does not add them again. **Rule for later:** a migration that changes `search_index` must also sort before every data migration that writes a searchable collection.
- The rebuild task's name is a new value of Payload's job enums, so the queueing is a second migration: Postgres cannot use an enum value in the transaction that added it.

**Tested:** `tests/unit/search-entries.spec.ts` (every collection's group and address against the site's own address helpers, plain text from rich text and blocks, unsafe links and items without an address left out, the length cap); `tests/e2e-db/search-index.spec.ts` with the test-only `tests/support/search-index-probe.ts` (a published story and FAQ indexed with their addresses; a draft never; a newer draft's words only once published; unpublishing and deleting remove rows; the full-text column finds the words and their stems; the rebuild job restores a missing row, removes a stale one and skips drafts; the API refuses visitors, publishers and administrators); the config access audit (`tests/unit/config-access.spec.ts`). Every database test run applies all migrations to an empty database, so the migration order is checked each time.

## D-121 The search page: grouped results, matching passages, "Did you mean", and a search box under the hero (2026-12-09)

**Decision (Step 10 slice 3, `docs/step-10-plan.md`, owner's answers to questions 2 and 4):** `/search` searches the index of published content (D-120) and the utility bar's Search link goes live.
- **The form** is a plain GET form (`/search?q=…`): it works without JavaScript and every search has its own address. The same form is on the search page and in a dark green band **directly under the homepage hero**. It sits below the carousel rather than on a slide, so it never moves with the slides, covers them or changes the carousel's height and tests. The band uses the gold focus outline (`.on-dark`).
- **Words:** only letters and digits are kept (any language), at most 8 words and 100 characters, so a query can never carry full-text operators. Every word must match, and each also matches as the start of a longer word ("consult" finds "consultation"). Postgres's English stems also match other forms ("meters" finds "meter"). Common words such as "the" are ignored. Fewer than 2 letters or digits: "Type at least 2 letters or numbers."
- **Results:** at most the 100 best (Postgres `ts_rank`, title above summary above text, then newest), grouped under the D-120 groups in a fixed order (regulatory instruments first), with links to each group when there are two or more. Each result has its title (the link), its date when it has one, and the matching passage (`ts_headline`) with the words marked. The marks are drawn from text, never as HTML.
- **"Did you mean" (question 2):** only when a search finds nothing. Each word that matches no word on the site, exactly or as the start of one, is replaced by the closest site word by spelling: up to 1 edit for words of 4 or 5 letters, 2 for longer ones, a swap of neighbours counting as one; then the word more items use. The site's words come from the index with Postgres's built-in `ts_stat` (no extension). The suggestion shows only if it finds results, with their number.
- **Speed (FR-SRCH-03):** one indexed query per search, plus two more for "Did you mean" after an empty search. A test checks each answer within 2 seconds. "Did you mean" reads every item's words; with PDF text (slice 4) on a large site this may need a stored word list instead.
- **Search engines:** a results page (`?q=` present) is `noindex, follow`. `/search` itself is in the sitemap like any ready page.
- **Privacy:** the app does not log search words. Umami records the page address with `?q=` (D-077), unchanged.

**Changed 2026-12-09 (owner):** no search box on the homepage. The owner removed the band under the hero after seeing it live; search is reached through the utility bar's Search link (in the menu drawer on phones) and the `/search` page's own box. The test now checks the homepage has no search box.

**Tested:** `tests/unit/search-query.spec.ts` (words, operators removed, limits, prefix query, edit distance, "Did you mean", marks); `tests/e2e/search.spec.ts` on the content the migrations load (axe and no sideways scrolling at 360px and desktop, empty and with results; grouped results with date, marked passage and a link that opens the item; prefix matching; "Did you mean" leading to results; empty, too short and unmatched searches; odd characters; under 2 seconds; the homepage box and the utility bar link); `tests/e2e/navigation.spec.ts` (the Search link opens `/search`); `tests/e2e-db/search-index.spec.ts` (the search page never shows a draft, or a newer draft's title or words: D-049).

## D-122 Text from uploaded PDFs is searched with the item that uses it (2026-12-09)

**Decision (Step 10 slice 4, `docs/step-10-plan.md`, owner's answer to question 1; FR-SRCH-04):** the words inside uploaded PDFs are searched, so a search finds a regulation, report or notice by what its PDF says, not only by its title and summary.
- **Library:** `unpdf` 3.0.0 (MIT, pinned exactly; the owner approved it). It is a build of Mozilla's PDF.js for servers, with no native parts, so it runs the same in Docker, on a VPS and on Vercel. It reads the PDF's text layer only: no OCR.
- **When:** a file's text is read once, when it is uploaded or replaced (a `beforeChange` hook on Document files that runs only when a file arrives). Editing a title costs nothing. Word and Excel files are not read yet.
- **Stored on the file:** `textStatus` ("Text found", "No text: scanned" when the PDF has fewer than 20 letters or digits, "Could not be read" for a broken or locked file, "Not a PDF") and `searchText` (spaces collapsed, cut at 200,000 characters like the index body). Only the hook sets them: whatever a request sends is replaced by what the file says. Only staff can read them; visitors still download the file itself.
- **Staff see scans:** "Searchable text" is a column of the Document files list and shows in each file's sidebar, saying to replace a scanned PDF with one that has text. Two of the site's current PDFs (Orders 001 and 002) are scans and will show "No text: scanned".
- **Searched with the item:** documents and reports (`file`) and news, notices, events and tenders (`attachments`) add their files' text to the index body after their own words (D-120), within the same 200,000 characters. Only published items have rows, so a file's text is found only through a published item that uses it (D-049); the file itself has no row. When a file's text changes (a replaced file), the published items that use it are re-indexed. The rebuild job reads every file's stored text in one query.
- **Files uploaded before this:** `20261209_160000_queue_file_text` queues one "Read the text of uploaded PDFs" job; `deploy/run-jobs.sh` runs it within 5 minutes. It takes files with no status, reads each through the storage adapter (S3 on the live server, the local folder in development and tests), saves the text, and so re-indexes the items using it. A file it cannot fetch is marked "Could not be read"; replacing the file reads it again.
- **Migration order (D-103 and D-120's rule):** the columns' migration, `20261124_103353_document_file_text`, sorts before the first data migration, because the documents migration uploads files through today's hooks, which now write these columns. Snapshot folded into `20261207_112550_…json`. The job's name is a new enum value, so queuing it is a second migration (D-120).
- **Passages:** the matching passage is now looked for in the first 50,000 characters of an item's text (was 20,000), so it is more often from the PDF; the whole text is still searched. With PDF text, "Did you mean" (D-121) reads more words; if searches with no results get slow on a large site, store a word list instead.

**Tested:** `tests/unit/pdf-text.spec.ts` on OGSERC's own published files (the consultation paper's text, a scanned order flagged, a broken PDF unreadable, a Word file not read; the file fields of each collection; file text after the item's words); `tests/e2e-db/search-index.spec.ts` (an uploaded PDF gets "Text found" for staff and no text fields for visitors; a request cannot set them; a published report is found by a word only in its PDF, in the index and on the search page; the backfill job reads a file with no status and re-indexes the report; a scanned PDF is flagged); `tests/e2e/search.spec.ts` ("waterfall", only in the consultation paper's PDF, finds it).

## D-123 The API page-size cap never applies to trusted server code (2026-12-09)

**Problem found live (D-120, D-122):** `src/lib/query-limits.ts` caps REST and GraphQL list queries at 100 rows (a request with no limit gets Payload's page of 10), so nobody can download a whole collection in one request. It told outside requests apart by `req.payloadAPI`. Queued jobs run inside the request that `deploy/run-jobs.sh` sends to `/api/payload-jobs/run`, and our server code passes that request on, so the jobs' "every row" queries (`pagination: false`) were capped too and returned only 10 rows. On the live site the first search index build held 10 of the 15 published documents, and the first PDF text job read 10 of 15 files (a second run read the rest). Tests ran the jobs directly, where the request says Local API, so they passed.

**Decision:** a query with `overrideAccess: true` is never capped. Only trusted server code can pass it: REST does not accept it and GraphQL always sends `false`. Outside requests are capped exactly as before. Code inside hooks and jobs that wants every row keeps passing `pagination: false` with `overrideAccess: true`.

**On the live server:** after deploying, queue "Rebuild the search index" once (RUNBOOK Section 6) so the 5 missing documents are indexed.

**Tested:** `tests/unit/query-limits.spec.ts` (REST and GraphQL capped, whatever limit they ask for; `overrideAccess: true` not capped inside a REST request, and only the value `true` counts; Local API, single reads and writes untouched); `tests/e2e-db/search-index.spec.ts` now runs its jobs with a REST request, as the live server does, and rebuilds 11 published news items.

## D-124 Metric-matched fallback fonts for Android and Linux while Public Sans loads (2026-12-10)

**Problem (D-032, deferred to step 11):** next/font's automatic fallback for Public Sans is one face, `local(Arial)`, resized to Public Sans's average character width. Windows and macOS have Arial, so there text keeps its width while the web font loads. Android and Linux have no Arial: the face fails and text is drawn in the system sans-serif, about 14% wider on the menu, so lines reflow when Public Sans arrives. On a slow connection that lasts longer; if the font never loads, it lasts the whole visit. Most of OGSERC's visitors are on Android.

**Decision:** our own fallback faces in `globals.css`, after Public Sans in `--font-sans`, and `adjustFontFallback: false` on next/font so there is one set of faces:

- **`Public Sans Fallback Arial`:** `local()` Arial, then its metric twins Liberation Sans and Arimo (Linux, and the Linux build of Chrome, which depends on Liberation).
- **`Public Sans Fallback Roboto`:** Android's system font.
- **A regular (400) and a bold (700) face for each**, using the local font's real bold, so bold text is not a synthesised bold of the regular face. The site uses 400, 600 and 700; 600 resolves to the bold face.
- **Values** follow next/font's own method with the metrics it ships (`next/dist/server/capsize-font-metrics.json`): `size-adjust` is Public Sans's average character width over the local font's, and the ascent and descent overrides are Public Sans's, divided by that. Bold faces match the average of Public Sans 600 and 700. Arial regular gets exactly next/font's former numbers (104.87%).
- **No new dependency**, no downloaded font files: a missing `local()` font just makes the browser try the next family.

**Not covered:** DejaVu Sans (Linux without Liberation): next/font ships no metrics for it, and desktop Linux with Chrome has Liberation. Devices with none of these fonts still fall back to the system font, as before.

**Tested:** `tests/e2e/font-fallback.spec.ts` blocks the web font and compares the widths of three sample lines at 400, 600 and 700 with and without Public Sans: each must be within 5%, and one of our fallback faces must be in use (with the old setup this fails on Linux, where no fallback face loads). Measured width ratios, fallback over Public Sans: Windows (Arial) 1.003 to 1.038 regular, 0.995 to 1.027 bold; Linux in CI (Liberation Sans) 0.986 to 1.031 regular, 0.954 to 0.996 bold. Headless Chrome on Linux rounds each glyph's advance to whole pixels at 16px: nudging the bold `size-adjust` by 1% left the Linux widths unchanged to three decimals while Windows moved by 1%, so the Linux spread is partly rounding and the computed values stand. The CI log line `[font-fallback]` prints the ratios and each fallback face's load status (on Linux both Arial-family faces load; the Roboto faces stay unloaded).

## D-125 Structured data for search engines: the Commission, breadcrumbs, news, events and documents (2026-12-10)

**Requirement:** SRS NFR SEO asks for "structured data for documents and news"; the Step 11 plan adds the organisation, events and breadcrumbs.

**Decision:** schema.org JSON-LD, built in `src/lib/structured-data.ts` from values the pages already show (all from the CMS or the site's own address, never invented), and written by `src/components/seo/JsonLd.tsx`:

- **Homepage:** `GovernmentOrganization`: name, "OGSERC", address, logo, phone, email, address and social accounts from Site Settings. A value the settings do not hold is left out, not filled in.
- **Every page with breadcrumbs:** a `BreadcrumbList` from the same trail, emitted by `Breadcrumbs.tsx`, so every inner page has one without per-page code. Crumbs without an address (section headings such as "Media Center") are skipped; the current page comes last, without an address.
- **News stories:** `NewsArticle`: headline, summary, dates, lead photo, with the Commission as author and publisher.
- **Events:** `Event`: dates, venue as the location (in person), and the Commission as organiser.
- **Documents:** `DigitalDocument`: title, reference (`identifier`), publication date, version, status as `creativeWorkStatus` ("Published", "Superseded", "Revoked", as the page shows it), and the file as a `MediaObject` with its type. Not `Legislation`: guidelines, standards and consultation papers are not legislation, and one type keeps it simple.
- **Addresses** are absolute, from `SITE_URL` (`absoluteUrl`), like the sitemap.
- **Safety:** the JSON is serialised with `<` escaped (Next.js's JSON-LD guide), so a CMS value such as `</script>` cannot end the element; this is the only reason `dangerouslySetInnerHTML` is acceptable there. A `type="application/ld+json"` block is data, never run, so step 12's strict Content Security Policy does not need to allow it.
- **No new dependency** (`schema-dts` would only add types).

**Tested:** `tests/unit/structured-data.spec.ts` (escaping, breadcrumbs skipping crumbs without an address, empty settings left out, story, event without an end time, document status and file); `tests/e2e/seo.spec.ts` checks that every sitemap page's structured data parses, uses only this site's addresses, and (except the homepage) has a breadcrumb trail starting at Home, and that the homepage, a news story and an order carry the expected types. Check in Google's Rich Results Test after deploying.

## D-126 Link previews use the page's own image where it has one (2026-12-10)

**Decision (Step 11 plan, item 3):** a page shared on WhatsApp, Facebook or X previews with its own image, and falls back to the site image (`opengraph-image.png`, D-078) otherwise:

- **News story:** its lead photo (the featured image, else the first photo).
- **Public notice:** its first flyer, such as the stakeholders meeting poster.
- **Photo gallery:** its first photo.
- **Report:** its cover image.
- **Events:** no change; events have no image field, and adding one would be a schema change for little gain. They keep the site image.

**How:** `socialMetadata()` in `src/lib/social.ts`. Next.js merges metadata shallowly, so a page that sets `openGraph` replaces the layout's whole object; the helper therefore repeats the site-wide values (site name, locale, `url: './'`), which now live in one place shared with the layout, and the title in the same "Title | OGSERC" form as the layout template. A page's own `openGraph.images` takes precedence over the `opengraph-image` file (Next.js docs). With no image the helper returns nothing, so the page inherits the site image as before.

**Image size:** the original upload, with its width and height. With `IMAGE_PROCESSING=off` on the VPS (D-056) no smaller copies exist, and staff already resize images before upload; previews only fetch the image when someone shares the link.

**Tested:** `tests/unit/social.spec.ts`; `tests/e2e/seo.spec.ts` checks that the NERC story and the stakeholders meeting notice preview with their own image (one `og:image`, absolute, with alt text, the same image for X, site name and title format kept) and that `/about` keeps the site image.

## D-127 Performance pass: small brand images in the header, and a cache header for CMS images (2026-12-10)

**Method (Step 11 plan, item 4; owner's answer: measured by hand, no new dependency):** PageSpeed Insights' API refuses requests without an API key (daily quota 0), so the pages were measured with the same engine and D-041's method: Lighthouse 13.5.0 via `npx` (not in `package.json`), default mobile preset (simulated slow 4G, 4× CPU slowdown), Playwright's Chromium, run against the live site from the owner's machine, median of 3 runs.

**Baseline, live site 2026-12-10 (before this change):**

| Page | Perf | A11y | Best practices | SEO | FCP | LCP | TBT | CLS | Weight |
|---|---|---|---|---|---|---|---|---|---|
| Homepage | 56 | 100 | 100 | 100 | 1.98 s | 7.84 s | 522 ms | 0 | 1045 KB |
| About | 90 | 100 | 100 | 100 | 1.91 s | 2.06 s | 258 ms | 0 | 555 KB |
| News list | 56 | 100 | 100 | 100 | 2.21 s | 7.27 s | 604 ms | 0 | 849 KB |
| News story (NERC) | 58 | 100 | 100 | 100 | 2.42 s | 7.68 s | 452 ms | 0 | 1183 KB |
| Regulatory Instruments | 88 | 100 | 100 | 100 | 1.91 s | 2.07 s | 318 ms | 0 | 563 KB |
| Order 002 | 83 | 100 | 100 | 100 | 2.05 s | 2.40 s | 437 ms | 0 | 574 KB |
| Meeting notice | 82 | 100 | 100 | 100 | 2.00 s | 2.35 s | 432 ms | 0 | 759 KB |
| Search | 90 | 100 | 100 | 69 | 2.10 s | 2.35 s | 238 ms | 0 | 555 KB |
| Contact | 87 | 100 | 100 | 100 | 2.20 s | 2.33 s | 276 ms | 0 | 556 KB |
| Licences | 88 | 100 | 100 | 100 | 1.97 s | 2.24 s | 250 ms | 0 | 553 KB |

Search's SEO 69 is its deliberate `noindex` (D-121). Homepage JavaScript, D-041's method: 10 scripts, 156.8 KB compressed (498.5 KB decoded), up from 149.2 KB at step 2b. The server builds a page in about 0.3 to 0.4 s (first byte minus connection set-up); HTML is gzip-compressed.

**Findings:**
- **Every page** loaded the Ogun State crest (324×319 PNG, 183 KB) and the OGSERC wordmark (640×144 PNG, 113 KB) at full size and high priority: about 296 KB of a text page's 555 KB. They are shown at most 64px and 48px tall. The VPS cannot run Next.js's image optimiser (D-056), so nothing shrank them.
- **Pages that lead with photographs** (homepage, news list, stories) have LCP around 7.5 s: the photos are served as uploaded (for example 154 KB for a 640px card), for the same reason.
- **CMS images** (`/api/media/file/...`) were sent without `Cache-Control`, so returning visitors could download them again.

**Decision:**
- **Display copies of the brand images** at twice their largest display size, as 8-bit palette PNGs: crest 130×128 (12.3 KB), wordmark 427×96 (14.8 KB), in `src/assets/brand/`, made by `scripts/brand-display-images.mjs` from the originals in `public/brand/` (which stay, unchanged; the JSON-LD logo and link previews use them). The header, footer and splash import the copies. This is D-056's "option A" (resize the site's own images in advance) and saves about 268 KB on every page. Checked by eye at 2× pixel density, phone and desktop.
- **CMS images:** `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` through Payload's `modifyResponseHeaders` on Media (honoured by the local and S3 file handlers). Media is public (`read: allowAll`), so a public cache is safe; files carry an ETag, so after a day browsers revalidate cheaply, and a replaced image shows within a day. Document files are not changed: their access rules differ.
- **Not changed here:** the photographs themselves still need resizing on the server, which needs sharp, and so a host whose CPU supports it (D-056; Truehost ticket open) or a move before launch (step 13). Until then staff resize photos before uploading. The two framework scripts (71 KB and 45 KB compressed) are Next.js and React themselves.

**Tested:** `tests/unit/brand-images.spec.ts` (each copy at its height, under 30 KB, no metadata); `tests/e2e/images.spec.ts` (the header loads copies under 30 KB; a CMS image carries the cache header). Re-measure the live site with the same method after deploying and add the numbers here.

**After** (owner's PageSpeed Insights, mobile, live site 2026-12-14, after D-145; this includes the redesign, so it is
not this pass alone): homepage 94 with LCP 2.6 s (was 56, 7.84 s), About 99, 1.8 s (was 90, 2.06 s), News 99, 2.1 s
(was 56, 7.27 s). D-145 records the page weights.

## D-128 The site's look is rebuilt from the designer's Figma file (2026-12-10)

**Decision (owner, 2026-12-10):** The public site is restyled to a designer's Figma redesign, in the slices of `docs/redesign-plan.md`. This supersedes the look set in Step 2 (D-024 to D-031), but not the structure, content model or behaviour, which stay as built.

- **What to build from:** on phones, the Figma page "Mobile · Bold Energy". On desktop, the page "Archive · Directions A and C": its frames "Bold home (earlier version)" (dark) and "Bold home · Light mode" (light) for the homepage, and its page frames for the rest. Not the page "FINAL · Bold Energy website".
- **Kept from our design:** the Public Sans font and its fallback faces (D-032, D-124). The design's own typeface is not used.
- **Buttons:** rounded (pill) everywhere. The design's slanted buttons are not used.
- **The Christmas hat** in the design's screenshots is D-114's, which runs by date. It is not part of the design and is unchanged.
- **Complaint and registration screens:** the design draws an online complaint form ("Details", "Check and send", "Received") and an operator registration flow ("Choose activity", "Download and pay", "Submit"). Online submission and payment are Phase 2 and 3 (SRS Sections 8 and 9), so in this redesign:
  - the **Consumer Complaint** page keeps its information-only content (FR-CON-01), in the new style. The design's complaint form screens are the reference look for the guest complaint form when D-121's work on `feat/complaints-intake` (PR #100) is built, under its own launch conditions;
  - **operator registration** becomes a guide on the Licensing & Registration page (FR-LICP-06): the visitor picks an activity and sees its form, fee and where to pay, with the form to download. It is made of plain links, with no form, no data sent and no payment. Activities, fees and forms come from the CMS; the design's sample fees are never copied into code or seed data.
- **The Consumer Complaint page** keeps all of FR-CON-01 (billing, disconnection, safety, FAQs), which the designer's version left out to save space.
- **Motion** follows the design's "Motion spec", within FR-WEB-10 (CSS and one small IntersectionObserver, no animation library, nothing hidden without JavaScript, opacity and transform only):
  - sections fade up 32px as they come into view, once, with a 70ms stagger in grids; images settle from 106% to 100%; section headings draw a 4px gold underline
  - cards lift 6px on hover, arrow discs fill gold and move 4px, buttons grow 3%, nav links grow a 2px gold underline
  - with `prefers-reduced-motion`, all movement becomes a 150ms fade
  - **not built:** the design's animated page transitions (Figma's Smart Animate between pages). They need client-side work for little benefit.
- **Focus ring:** the design's 3px gold ring with a 2px offset, plus D-042's green halo where the ring sits on a photograph or on gold.

**Why:** the owner commissioned the redesign and wants the site to match it. Rules that conflicted with it were changed by the owner (D-129 to D-133) rather than the design.

**Trade-off:** pages already reviewed and tested are restyled, and their screenshots and some visual tests change. The work is done before Step 11's accessibility pass, so that pass, Step 12 and Step 13 check the final look once.

## D-129 Light and dark themes, following the device, with a switch (2026-12-10)

**Decision (owner, 2026-12-10):** The site has a light and a dark theme, both drawn in the design.

- **Default:** the visitor's device setting (`prefers-color-scheme`). Without JavaScript the site still follows it, through CSS alone.
- **Switch:** a button that changes between light and dark, in the utility bar on desktop and in the phone menu. Its name says what it does ("Switch to dark theme" or "Switch to light theme"), it has a 44×44px target, and it shows the D-128 focus ring.
- **Remembering:** the choice is kept in `localStorage`, wrapped in try/catch. Where storage is unavailable, the switch still works for the current page and the site falls back to the device setting.
- **No flash:** a tiny inline script in `<head>` sets the theme before the first paint. It joins the splash script (D-038) on the list of inline scripts that the strict Content Security Policy must hash or move out (Step 12, D-011).
- **Colours:** both themes are sets of theme tokens (CSS variables behind the Tailwind theme), so components name a role such as `surface` or `text-muted`, never a theme. No hex values outside the theme.
- **Contrast:** WCAG 2.1 AA in both themes, checked by axe in both, and by calculation for text over photographs (D-037's method).
- **SRS 2.4** changes from "white backgrounds" to light and dark themes (FR-WEB-14).

**Why:** the design draws every screen in both themes, and the owner wants visitors to choose.

**Trade-off:** every page is tested twice for contrast, and one more inline script runs before paint (a few hundred bytes).

## D-130 Hero: a slide strip with progress bars, and 6 seconds a slide (2026-12-10)

**Decision (owner, 2026-12-10):** This supersedes D-042's "no arrows or dots" and its 5-second interval, and FR-WEB-08's matching sentences. The rest of D-037 and D-042 stands.

- **Slide strip:** along the bottom of the hero, one item per slide, as drawn: its number (01, 02, 03), its title and its action link, with a thin gold bar that fills while that slide shows.
  - Each item's title is a button that shows that slide (`aria-current` on the one showing). Its action link is a separate link, so no link sits inside a button.
  - On phones the strip scrolls sideways, as the design's cards do, with no horizontal overflow of the page.
- **Pause/play stays** (WCAG 2.2.2), as D-042 describes, now in the strip's corner, with its 44×44px target and halo focus style.
- **Interval:** 6 seconds (the design's), still the single constant `HERO_INTERVAL_MS`. The progress bar is a CSS animation of that length, so it stops with the slideshow and never animates for reduced motion.
- **Unchanged:** no autoplay for `prefers-reduced-motion`; pause on hover; focus entering the hero stops rotation until Play; `aria-live` "off" while playing and "polite" while paused; hidden slides inert; only the first photo loads with the page; slide 1 in full without JavaScript (the strip then shows as plain links); text over photos checked against a pure-white pixel, in both themes.
- **CLAUDE.md** (Motion and interactivity) and **SRS FR-WEB-08** change to match.

**Why:** the design's strip tells visitors what each slide offers and lets them choose one, which the owner preferred to the pause-only hero.

## D-131 Header, phone menu and footer in the new design (2026-12-10)

**Decision (owner, 2026-12-10):**

- **Header:** a rounded "pill" bar holding the wordmark, the main menu, the gold Consumer Complaint button and the Ogun State crest, under the utility bar. It shrinks from 72px to 60px and gains a blurred background once the page has scrolled 40px. Scrolling is detected with an IntersectionObserver on a marker at the top of the page, not a scroll listener, and the change uses transform and opacity only, so nothing below it moves.
- **Phone menu:** a full-screen green menu that slides down, replacing D-036's drawer from the left (FR-WEB-11). It stays a native modal `<dialog>` with everything D-036 requires: focus trapped, Escape and the close button close it, page scrolling locked, focus returned to the Menu button, closed if the window grows past 1024px, and instant opening and closing without `@starting-style`. Because it fills the screen, there is no backdrop to click.
- **Footer:** the design's footer, dark green in both themes. Its decorative pylon outline replaces D-040's grid pattern (FR-WEB-12). It is an inline SVG under the same rules: `aria-hidden`, behind the text, no overflow, and footer text at AA contrast against its lightest part.
- **Back to top** (D-043) is unchanged, restyled.

**Why:** these are the design's header, menu and footer. The behaviour rules that protect keyboard and screen-reader users are kept.

## D-132 Tenders and Events leave the homepage (2026-12-10)

**Decision (owner, 2026-12-10):** The homepage follows the design: header, hero, quick services, latest updates, public notices, contact, footer. The Tenders and Events band (D-113, D-115) leaves the homepage; tenders and events stay in the Media Center, in the sitemap and in search. This supersedes those two decisions' homepage sections and changes FR-WEB-02.

- **Quick services:** the design's six tiles, adding Registered Operators to FR-WEB-02's five.

**Why:** the owner chose the design's homepage, which has no tenders or events.

**Revisit when:** OGSERC publishes tenders or events often. Latest updates can carry an important one meanwhile.

## D-133 A registration deadline notice, switched on by staff (2026-12-10)

**Decision (owner, 2026-12-10):** The design's countdown ("24 days left: existing operators must register by …") becomes a notice that staff control in the CMS (Site Settings): on or off, the deadline date, the text and the button's link.

- **When it shows:** only while switched on and before the deadline. After the deadline it disappears by itself.
- **Open:** after the page has loaded, at most once per browser session: a bottom sheet on phones and a dialog on desktop, as drawn. It is a native modal `<dialog>` with the D-131 menu's behaviour: focus moves into it, Escape, "Not now", the close button and a click outside close it, and focus then goes to the small pill described next.
- **Closed:** a small pill ("Registration deadline: 24 days left") stays in the corner and reopens it. It never covers the pause/play button, Back to top, footer links or legal links (as FR-WEB-13).
- **It does not open by itself** for reduced-motion users, without JavaScript, or where storage is unavailable (as the splash, FR-WEB-09). The pill shows instead. Search engines see the page, not the dialog.
- **Days left** are counted in Lagos time and shown in the HTML, so the number is right without JavaScript.

**Why:** OGSERC needs operators to register before the deadline, and the design draws this notice. Making it a CMS switch lets staff use it for this deadline and later ones, without a developer.

**Trade-off:** a dialog that opens by itself interrupts visitors. The once-per-session limit, the reduced-motion rule and the pill keep the interruption small.

## D-134 The designer's Santa hat replaces the drawn one (2026-12-10)

**Decision (owner, 2026-12-10):** The Christmas hat on the header wordmark (D-114) becomes the designer's hat from the Figma redesign: a photographic Santa hat, mirrored so the pom-pom hangs on the left and tilted 8° anticlockwise, sitting on the "O". This supersedes D-114's drawn SVG and colour, and D-128's note that the hat was unchanged. When it shows (1 December to 6 January, Lagos date, `isChristmasSeason`) does not change.

- **Image:** the designer's source image is `public/brand/santa-hat.png` (700×473, transparent). `scripts/brand-display-images.mjs` mirrors and rotates it, then makes the display copy `src/assets/brand/santa-hat-66.png` (89×66, 3.8 KB, no metadata): twice its largest display size, as for the other brand images (D-127). The transform was found by matching Figma's own render of the layer (mean squared difference 42, against over 25,000 without the mirror).
- **Placement:** absolutely positioned in percentages of the wordmark, measured from the designer's frame: 20.5% of its width, 5.7% left of its left edge, its top 37% of the wordmark's height above it. The header keeps its size, nothing shifts, and it scales with the wordmark (32px tall on phones, 48px from 640px).
- **Decorative only:** empty alt text, `aria-hidden`, no pointer events, not draggable. Loaded eagerly (3.8 KB), so it never pops in after the logo.
- **Theme colour `festive` removed:** only the drawn hat used it.
- **Source:** the owner supplied it from the designer's Figma file. Its original source and licence are TO CONFIRM with the designer (`docs/ASSET-CREDITS.md`).

**Why:** the owner prefers the designer's hat.

**Tested:** `tests/e2e/christmas-hat.spec.ts` (in season: one hat image, empty alt, `aria-hidden`, no pointer events, loaded, about 20.5% of the wordmark's width, over its left end and above it; out of season: none); `tests/unit/brand-images.spec.ts` (66px tall, under 30 KB, no metadata). Placement compared by eye with the Figma export at 2× on dark and light backgrounds.

## D-135 Theme roles from the design, and dark mode off until the redesign is done (2026-12-10)

**Decision (redesign slice 1, `docs/redesign-plan.md`):** The design's colours become **theme roles** in `globals.css`, each with a light and a dark value taken from the designer's two homepage frames ("Bold home · Light mode" and "Bold home (earlier version)"). Components use the role (`bg-surface`, `text-muted`, `border-edge`), never a theme's colour, so one class works in both themes (D-129).

| Role | Light | Dark | Use |
|---|---|---|---|
| `page` | #f1fbf5 | #06231a | Page background |
| `surface` | #ffffff | #0c3123 | Cards and tiles |
| `surface-raised` | #e6f2ea | #134732 | Highlighted rows, the header bar |
| `surface-tag` | #ddefe1 | #1a5640 | Tags and chips |
| `panel` | #e6f2ea | #0e4a33 | Feature panels (contact) |
| `heading` | #0c3123 | #f1fbf5 | Headings |
| `body` | #0c3123 | #cfe6d8 | Body text |
| `muted` | #58695f | #9dbbaa | Secondary text, dates |
| `accent` | #1d7248 | #47db92 | Links, labels |
| `emphasis` | #1d7248 | #fed009 | Eyebrows, the hero's highlighted line, contact labels |
| `edge` | #cfe3d5 | #1b4a38 | Card borders (decorative) |
| `divider` | #e1ebe4 | #1b4a38 | Rules between rows (decorative) |
| `control` | #7a8c7e | #6f9884 | Form control borders |

Fixed in both themes: `mint-400` #47db92 (icon tiles, with dark glyphs 8.0:1; never text on white) and the footer colours (`footer` #0c3123, `footer-text`, `footer-muted`, `footer-subtle`, `footer-rule`), since the design's footer is dark in both. Gold (`gold-400`) and its text (`green-900`, 7.9:1) are unchanged.

- **Two changes from the design:** the dark tag is #1a5640, not #1c5b42, because the design's green text on it was 4.50:1, exactly the limit; it is now 4.8:1. The dark control border #6f9884 is ours: the design has no dark form control, and it needs 3:1 (4.4:1 on surface).
- **Contrast** (text 4.5:1, control borders 3:1), light / dark: heading on surface 14.2 / 13.4; body on surface 14.2 / 10.8, on panel 12.3 / 7.8; muted on surface 5.8 / 6.8, on raised rows 5.1 / 5.1; accent on surface 5.9 / 8.0, on tags 4.9 / 4.8; emphasis on page 5.6 / 11.3, on panel 5.1 / 7.0; control on surface 3.6 / 4.4. `tests/unit/theme-tokens.spec.ts` recomputes these from `globals.css`, so a changed value that fails is caught.
- **How a theme applies:** light by default. `data-theme="dark"` on `<html>` (or any element) gives dark. With no saved choice, `html.theme-auto` follows `prefers-color-scheme` through a media query, which also works without JavaScript. The dark values appear twice (attribute and media query); the unit test checks the copies match. `color-scheme` is set with each theme, so form controls and scrollbars follow.
- **Saved choice:** `THEME_SCRIPT` (`src/lib/theme.ts`) runs in `<head>` before the first paint and applies `localStorage['ogserc-theme']` if it is "light" or "dark", inside try/catch. A fixed string with no input; it joins the splash script on Step 12's CSP list.
- **The switch** (`ThemeSwitch.tsx`): a 44×44px button whose icon and accessible name ("Switch to dark theme" or "Switch to light theme") come from CSS, so they always match the theme in force, with no flash and nothing to hydrate. It renders only in the browser (it needs JavaScript), with a same-size placeholder so nothing shifts. It is placed in the header in slice 3.
- **Dark mode is off for visitors until the redesign's last slice** (`DARK_THEME_LIVE = false` in `src/lib/theme.ts`). Today's components are written in light colours, so turning it on now would show visitors with a dark device setting half-dark, unreadable pages. While it is off there is no theme script, no `theme-auto` class and no switch on the site, and a saved choice is ignored. Each slice moves its components onto the roles and tests them in both themes; slice 9 turns it on.
- **Review:** `/design-system` shows both themes side by side (each panel sets its own `data-theme`) and the working switch.

**Tested:** `tests/unit/theme-tokens.spec.ts` (every role in both themes, the copies match, every role Tailwind uses is defined, 34 contrast pairings, the theme script with a saved choice, an invalid one, none and blocked storage); `tests/e2e/theme.spec.ts` (while not live, a dark device setting and a saved "dark" leave the site light with no theme script; the two preview panels; the switch's names, 44px size, Enter and click, saved choice, blocked storage; axe and no horizontal scrolling at 360 and 1280px).

## D-136 Components from the design, on the theme roles (2026-12-11)

**Decision (redesign slice 2, `docs/redesign-plan.md`):** The shared components take the design's shapes and move onto the theme roles (D-135), so each works in both themes. Measured from the desktop page "Archive · Directions A and C" (light frames such as "Consultation" and "Licence Register", and their dark copies).

| Component | From the design | In the code |
|---|---|---|
| Buttons (`Button.tsx`) | Slanted gold "View" and outlined "Download" | Pills, as the owner chose (D-128): primary gold with darkest-green text; outline in the accent role (dark green in light, mint in dark); secondary filled with the accent role and the new `on-accent` text. At least 44px tall |
| Cards, panels (`Card.tsx`, `Panel.tsx`) | 24px corners with a small bottom-right corner, thin border | `rounded-3xl rounded-br-md`, `border-edge`, `bg-surface`; titles `text-heading`, meta and summaries `text-muted` |
| Document row (`DocumentCard.tsx`) | "PDF" chip, reference and date in green, title, summary, file details, View and Download | The same order. The status and consultation badges sit on the file-details line, so every document still shows its status (FR-DOC-03). The old icon tile is gone (the chip names the file type) |
| Badges and tags (`Badge.tsx`) | Chips: raised background, small semibold text | The tone names stay (green, gold, neutral, danger), so no caller changes. Green: accent on the tag colour. Neutral and danger have an outline, so they stay visible on raised rows |
| Form fields (`form.tsx`) | 44px tall, 14px corners, labels 14px semibold | The same, with the `control` border (3:1 or more in both themes; the design's own borders are 2.6:1 light and 2.9:1 dark, below the 3:1 WCAG asks of control borders). Text stays 16px, so phones do not zoom on focus |
| Tables (`table.ts`) | Dark green header row with white text, rows on white with a thin rule | Shared class names used by the tariff table and the licence register. The header is a fixed colour, `table-head` #134732, the same in both themes (white on it 10.6:1) |
| Breadcrumbs | 13px muted trail | 13px `text-muted`; links keep their underline so they differ from the current page. The `onDark` form stays for the old dark page band until slice 5 |
| Note box (`Callout.tsx`, new) | Raised panel with a gold bar on the left | For notes beside listings, first used by the document pages (slice 5) |

- **New theme roles:** `on-accent` (text on an accent fill: white / #06231a), `error` (error text and borders: #b42318 / #ff9d8f, at least 4.5:1 on page, surface and raised rows) and `focus` (the focus outline: #0d4126 / gold, at least 3:1 on page, surface and raised rows). The focus outline now follows the theme, so it stays visible on dark pages; `.on-dark` areas keep gold. The fixed `danger` colour stays for solid red fills behind white text (the PDF tile on Downloads, the revoked label on document pages).
- **Seen by visitors now:** the light values are close to today's colours, so these components change on every page as soon as this deploys, before the header, footer and page layouts (slices 3 to 8). Dark mode stays off for visitors (D-135).
- **Not in this slice:** the rich-text "key points" box (news stories, slice 7), the document page's status notice (slice 5), and page headers.

**Tested:** `tests/unit/theme-tokens.spec.ts` (the three new roles in both themes, 8 new contrast pairings); `/design-system` shows every component in a light and a dark panel, and the axe checks in `tests/e2e/theme.spec.ts` and `tests/e2e/navigation.spec.ts` scan both panels at 360px and desktop; the existing document, consultation, licence, energy caps, forms, contact and search specs cover the restyled components on real pages.

## D-137 Header, phone menu and footer built from the design (2026-12-11)

**Decision (redesign slice 3, `docs/redesign-plan.md`; behaviour from D-131):** The header, phone menu and footer follow the design's frames ("Archive · Directions A and C" for desktop, "Mobile · Menu open" for the phone menu), on the theme roles.

- **Header pill:** on desktop the utility links sit small and muted above a rounded pill holding the wordmark, the five menu sections, the gold Consumer Complaint button (still the sixth main-menu item, in the same list) and the crest. On phones the pill holds the crest, the wordmark and a gold Menu button. The header is sticky; on desktop the utility bar scrolls away first (`lg:-top-9`). The commission's name is no longer shown beside the wordmark: the design drops it, the link's accessible name carries it, and the footer shows it.
- **Shrink on scroll:** `HeaderScroll.tsx` watches a marker 40px down the page with an IntersectionObserver and sets `data-scrolled` on the header. The pill's background layer then scales from 72px to 60px (`scaleY`, desktop only) and cross-fades to a blurred glass layer. The pill's own box never changes size, so nothing below moves. Without JavaScript the header keeps its full size; with reduced motion the change is instant.
- **Phone menu:** a full-screen sheet that slides down (`.menu-sheet` in `globals.css`), on the page colour, with the design's large section toggles (+ and −), the gold Consumer Complaint button, the utility links in two columns, and the phone number and email address from the CMS's contact details. It keeps every D-036 rule except the backdrop click, since it fills the screen (D-131).
- **Footer:** dark green in both themes (`bg-footer`), with the designer's white wordmark (`public/brand/ogserc-wordmark-white.png`, a 6 KB display copy made by `scripts/brand-display-images.mjs`) instead of the green wordmark on a white panel. A pylon outline (`Pylon.tsx`, inline SVG, white at 5%) replaces D-040's grid pattern. The phone menu shows the same outline at 7%.
- **Contrast over the watermarks**, at their lightest or darkest point: the footer (#1a3d30) gives white 12.0:1, footer text 10.4:1, muted 7.8:1, small print 5.6:1 and gold icons 8.1:1. The phone menu gives, in light (#deeae4), headings 11.5:1, muted 4.7:1 and accent 4.8:1; in dark (#19352c), headings 12.5:1, muted 6.4:1 and accent 7.4:1.
- **Removed:** `drawer.css` and `footer-grid.css`. Their replacements are in `globals.css`, because a page-level CSS import becomes a separate render-blocking file (D-041).
- **Theme switch:** placed in the header (desktop) and the phone menu, behind `DARK_THEME_LIVE` (D-135), so visitors see it only from slice 9.
- **In-page links:** because the header now stays on screen, `html` has `scroll-padding-top: 6rem`, so a link to an anchor (or the skip link) stops below the header instead of under it.
- **For slice 9:** the crest image has a white square background, which shows on the dark header. It needs a transparent version before dark mode goes live.

**Tested:** `tests/e2e/header.spec.ts` (new: `data-scrolled` after scrolling, the page below does not move, the header keeps its height and stays in view, the desktop pill background measures 72px then 60px, axe on the header scrolled and not); `tests/e2e/mobile-drawer.spec.ts` (the menu fills the screen, the close button and Escape close it and return focus, phone and email links, works without the slide animation); `tests/e2e/footer.spec.ts` (the pylon is decorative, behind every link, with no overflow); the existing navigation, menu-hover, back-to-top, Christmas hat, splash and theme specs.

## D-138 Homepage built from the design (2026-12-11)

**Decision (redesign slice 4, `docs/redesign-plan.md`; content and behaviour from D-130, D-132 and D-133):** The homepage follows the design's frames ("Bold home · Light mode" and "Bold home (earlier version)" on desktop, "Mobile · Home" and "Mobile · Countdown pop-up" on phones), on the theme roles. Order: hero, quick services, latest updates, public notices, contact (D-132).

- **Hero:** the design's light hero. The photograph sits under a veil of the page colour (`.hero-veil`), so the text is dark green in the light theme and light in the dark one, and the hero runs up behind the header pill (`-mt-21`, the pill's 84px at every width). The commission's name above the headline uses a new role, `kicker`: the heading colour in light, gold in dark. The design's green (light) or gold (dark) line used the small name's accent colour too, but that is 3.4:1 over a dark photo pixel; the heading colour gives 8.4:1. The gold glow and the outline of a lightning bolt from the design are decorative (`aria-hidden`, desktop only).
- **Contrast over the photograph:** text sits where the veil is at least `--hero-veil-min` (80%) opaque. `tests/unit/theme-tokens.spec.ts` checks headline, body, kicker (4.5:1) and the highlighted line (large text, 3:1) against both a pure black and a pure white pixel, in both themes; the lowest is the highlighted line in light over black, 3.4:1. FR-WEB-08's "lightest possible pixel" was written for white text; with dark text the darkest pixel is the worst case, so both are checked.
- **Highlighted ending:** a new optional slide field, "Highlighted ending", shows the headline's last words on their own line in the emphasis colour, as the design does with "in Ogun State". The admin panel accepts only the headline's exact last words. Data migration `20261211_201200_hero_highlight` sets it for the slide "Electricity for all in Ogun State" (presentation only; the wording is unchanged). Headlines longer than the design's (34 characters) show at 80px instead of 104px on desktop, so the slide strip stays on a 1440×900 screen.
- **Slide strip (D-130):** numbered items with the slide's title (a button, `aria-current` on the one showing) and its action link (a separate link), and a gold bar that fills over `HERO_INTERVAL_MS` (6000). The slides still advance on a JavaScript interval (Playwright's fake clock controls it in the tests); the bar is a CSS animation restarted with it, still when paused and for reduced motion. Choosing a slide restarts the interval. One panel from 1024px; on phones, cards that scroll sideways within the screen. The pause/play button sits in the strip's corner (above the cards on phones). With one slide there is no strip and no button (D-112). Without JavaScript the titles are plain text and the action links work.
- **Quick services:** the six tiles from D-132, with icons drawn after the designer's (chat bubble, seal with a check, document, meter, magnifier, pylon) in the site's own line style (`Icon.tsx`), on mint tiles, and the design's gold arrow as a pill (`ArrowDisc.tsx`; no slanted shapes, D-128).
- **Latest updates:** the newest item large with its photograph, the next two beside it as cards with photographs, and three more as headlines underneath; stacked in the same order on phones. This replaces D-030's sideways-scrolling row on the homepage. Each item is still one article whose title is its only link.
- **Public notices:** the design's rows (date, category chip, title, gold arrow), the newest tinted; cards on phones.
- **Contact:** a large tinted card with office, phone and email, the gold Contact page button, and the click-to-load map (D-058) restyled as the design's stand-in: a faint grid with a pin. The contact page uses the same map card.
- **Page colour:** the homepage's sections sit on the design's page colour (`bg-page`) in both themes. The layout's body is still white with the old text colour; other pages move to the page colour as their slices restyle them.
- **Registration deadline notice (D-133):** a new Site settings tab, "Registration deadline": show the notice (off by default), the deadline (a day, in Lagos time), the heading, the text, the button's text and link. The server counts the days left in Lagos time, so the number is in the HTML; after the deadline nothing is rendered. `RegistrationNotice.tsx` is a native modal `<dialog>` (`.deadline-sheet`: a bottom sheet on phones, a centred dialog from 640px) that opens once per browser session, 800ms after the load event, except for reduced motion or where storage is unavailable. A gold pill in the bottom-left corner reopens it; without JavaScript the pill links to the button's address. The pill hides while the footer is in view and while the phone menu is open. On the homepage only, as drawn.
- **Migrations:** the new columns are `20261124_103354_homepage_redesign_fields`, dated before `20261124_103400_real_content`, the first data migration that writes the site settings (the D-103 rule). On the live server Payload runs it anyway. The newest snapshot (`20261207_112550_step8_licence_category_details.json`) includes the columns, so the next `migrate:create` does not add them again.
- **Page loading bar:** the owner reported quick links that seemed not to work on a slow connection (they did: the next page takes a few seconds to arrive). `NavProgress.tsx` shows a thin gold bar at the top while the next page loads: it starts on a click on a link to another page of this site (same tab, no modifier keys) and finishes when the address changes, giving up after 20 seconds. Next.js recommends a `loading.js` fallback instead, but that streams pages in parts, which leaves visitors without JavaScript on the fallback. Decorative (`aria-hidden`); still for reduced motion; in the layout, so every page has it.
- **Removed:** the homepage's Tenders and Events components (D-132).

**Tested:** `tests/e2e/hero-carousel.spec.ts` (6-second interval, the strip's buttons and links, choosing a slide, no buttons without JavaScript); `tests/e2e/homepage.spec.ts` (section order, the latest updates' layout within the screen); `tests/e2e/nav-progress.spec.ts` (new); `tests/e2e-db/registration-notice.spec.ts` (new: opens once per visit with focus inside and scrolling locked, Escape, Not now, close and a click outside, focus back to the pill, Tab stays inside, axe open and closed, not for reduced motion, days and link without JavaScript, clear of the footer, gone after the deadline); `tests/e2e-db/content-collections.spec.ts` (no tenders or events on the homepage); `tests/unit/homepage-settings.spec.ts` (new: the highlighted ending's check, counting days); `tests/unit/theme-tokens.spec.ts` (the hero's contrast, the `kicker` role).

## D-139 Homepage changes from the owner's review (2026-12-12)

The owner reviewed the deployed homepage (D-138) and asked for three changes before slice 5.

- **Crest without its white square.** The crest OGSERC supplied is a round seal on an opaque white square, which showed
  as a white box on the header. `scripts/clear-white-surround.mjs` makes transparent only the white that touches the
  image's edge (a flood fill from the border), so the white inside the seal stays, and takes the white back out of the
  rim's blended pixels so no pale fringe shows on dark backgrounds. `public/brand/ogun-state-crest.png` was converted
  once; `scripts/optimise-images.mjs` applies the same step when it rebuilds the crest from the source file, and
  `scripts/brand-display-images.mjs` made the 128px display copy from it. A unit test checks both files have
  transparent corners and an opaque centre. This also removes the slice 9 item about the crest in dark mode.
- **Quick-service cards on phones.** Each card stacked icon and a label-and-arrow row, so the arrow moved with the
  label's length and cards did not line up. On phones each card is now icon, label (with room for two lines, so every
  card is the same height), then the arrow at the bottom right; from 1024px they keep the single row. Tested at 360px
  and 320px: equal heights and every arrow at the same offset from its card's corner.
- **Images in Latest updates fill their frames, except flyers.** Photographs were already cropped to fill
  (`object-cover`), but flyers lost words that way (the consultation cover showed only "…LTATION" and "your"). The owner chose:
  photographs fill their frames, flyers are shown whole. Only staff know which is which, so the Media library gets a
  checkbox, **Show the whole image** (`showWhole`, default off). A ticked image is shown whole (`object-contain`) over a
  blurred, enlarged copy of itself, the same file at the same size, so it matches any flyer and adds no download. The
  migration `20261212_010000_flyers_show_whole` ticks the two existing flyers (the 16 December meeting card and the
  consultation cover, matched by file name). The schema migration `20261124_103355_media_show_whole` is dated before
  `20261124_103400_real_content`, the first data migration that uploads media (the D-103 rule), and the newest snapshot
  includes the column. Other pages can use the same checkbox when the redesign reaches them (slice 7).

**Tested:** `tests/unit/brand-images.spec.ts` (transparent crest), `tests/e2e/homepage.spec.ts` (card layout on phones;
flyers `contain`, photographs `cover`, each image exactly in its frame).

## D-140 Document pages and the page band built from the design (2026-12-13)

Redesign slice 5 (`docs/redesign-plan.md`). Phones follow "Mobile · List template · Regulatory instruments" and
"Mobile · Document template · Order"; desktop follows the Regulatory Instruments, category and Order frames on the
Archive A/C page. The owner chose (2026-12-13): the list search box filters the list itself; no new CMS fields in this
slice; the new page band goes on every inner page now; every document shows until a list passes 20.

- **Page band on every inner page.** `PageBand` is now the design's light band: the pylon photograph (the hero's
  `hero-2.jpg`, so no new image or licence) under a veil of the page colour, pulled up behind the header pill like the
  homepage hero (D-138), with breadcrumbs, a small label in the emphasis colour, the h1 and the intro. From 1024px the gold
  glow and bolt outline (now the shared `BoltOutline`) sit on the right and a short gold rule ends the band. The veil is at
  least `--band-veil-min` (92%) opaque wherever text sits, because the band's muted breadcrumbs need it to stay at 4.5:1
  over the photograph's darkest pixel; it thins only to the right of the text column on wide screens. A unit test checks
  every band text role over a black and a white pixel in both themes. The photograph loads lazily at the lower of the two image qualities: it is
  decorative and mostly veiled. Every page's band intro moved from the old light-on-dark colour to the body role, and
  `Breadcrumbs` lost its `onDark` option. The bodies of the other pages change in their own slices.
- **Category navigation.** On phones the categories are the design's chips, wrapping instead of scrolling sideways; from
  1024px a sidebar whose current item is a raised pill with a gold bar. "All instruments" comes first, as in the design.
- **List template.** Every category page and the overview have the design's search field. It is a GET form (`q`, cut to
  100 characters) that keeps only the documents with every word in their title, reference, summary, type or code family;
  it works without JavaScript and a search has its own address. The overview keeps its category, year, status and sort
  filters (FR-DOC-04) in the same form. Then the count ("Newest first"), the documents and a "Can't find a document?" card
  with the phone number and email from the CMS contact details. The design's "Load more" button waits until a list passes
  20 documents (owner); today every list shows all of them.
- **Document card.** The design's row: a mint icon tile, the category (overview) and type as chips, the date, the title,
  then reference, file size and status. On phones a gold download button sits beside the title; from 640px the summary
  shows and View and Download are pill buttons. Status always shows (CLAUDE.md).
- **Document page.** The design's details card (reference, date made or published, effective date, type, status,
  replaced by or replaces, format) and a large gold "Download PDF" button come first; then the superseded or revoked
  notice (FR-DOC-05), the consultation panel, a Summary (the document's description), the file with its preview, the full
  text, related documents as cards with a type chip, and "Questions?". The category list follows on phones and sits on
  the left from 1024px. The band's label is the type and reference ("Order · OGSERC/ORD/2026/001").
- **Not built:** the design's "Key points" cards and "Need to register?" box would need new CMS fields; the owner chose to
  leave them out of this slice. Their sample text (fees, deadlines) is never copied into code or seed data.
- **Forms, Energy Caps and the tariff lookup** move onto the theme roles and the same grid; their own layouts are
  unchanged.

**Tested:** `tests/unit/theme-tokens.spec.ts` (band text over the photograph), `tests/unit/document-filters.spec.ts`
(search words), `tests/e2e/regulatory-instruments.spec.ts` (search without JavaScript), and the existing document,
consultation, forms and Energy Caps specs at 360px and desktop with axe.

## D-141 A small ready-made photograph for the page band (2026-12-13)

After slice 5 (D-140) went live, every inner page downloaded the band's photograph whole: 324 KB, because OGSERC's
VPS serves images as they are, without Next.js's optimiser (`IMAGE_PROCESSING=off`, D-056). Most of it is hidden: the
veil is at least 92% opaque where text sits. Like the header's brand images (D-127), the band now uses a copy made in
advance by `scripts/brand-display-images.mjs`: `src/assets/hero/band-1600.jpg`, 1600px wide, lightly blurred, JPEG
quality 45, no metadata. It is 69 KB, about a fifth of the original. Under the veil it looks the same, only a little
softer on the right where the veil thins behind the bolt. The homepage hero keeps the full photographs. A unit test
keeps the copy at most 1600px wide and under 90 KB. Run the script again if `hero-2.jpg` changes.

**Tested:** `tests/unit/brand-images.spec.ts`; old and new photographs compared under the veil at 1440, both themes.

## D-142 About and Licensing pages, and the operator registration guide, built from the design (2026-12-13)

Redesign slice 6 (`docs/redesign-plan.md`). Phones follow "Mobile · About", "Register 1 · Choose activity" and
"Register 2 · Your pack"; desktop follows the About, Licensing & Registration, Licence Register, Verify, Licencee and
Registered Operators frames on the Archive A/C page. The owner chose (2026-12-13): the About page's three feature cards
are the CMS's existing "What we do" items, restyled, with no new fields; the registration pack shows the bank accounts
as the registration notice lists them, without working out any split of the fee.

- **Section navigation.** The chips-then-sidebar of D-140 is now the shared `SideNav`, used by the Regulatory
  Instruments categories, the About OGSERC pages (which lose their row of links under the band) and the licence
  categories (titled "Licence categories", as in the design). `SectionBody` lays out every such page: the navigation
  above the content on phones and on the left from 1024px, on the page colour in both themes.
- **About pages.** "What we do", vision and mission, the PRIDE values, the key dates and the organogram move onto the theme
  roles, as cards with mint icon tiles. About Us ends with the design's "Need to reach us?" link to the contact page.
- **Operator registration guide (FR-LICP-06, D-128).** On the Licensing & Registration page and its category pages,
  after the category's details. "Which best describes you?" lists the registration forms, A to K, each with who it is
  for and its fee, as links to `?activity=<form>#register`; the guide's own rules follow under "Not sure?", then the
  registration deadline when the Site settings notice is on (D-133). The chosen activity's pack shows a step bar,
  "Change", then 1 Download your form, 2 Pay (the fee, and the notice's accounts with a link to the notice), 3 Submit your
  form (the registry address with office hours, or by email), then the fee and the deadline with the days left, and the
  contact phone and email. Plain links only: no form, nothing sent, no payment, and it works without JavaScript. An
  address naming no published form shows the list. Every fee, account and date comes from the CMS: the design's sample
  fees, the fee split and its "late registration" text (which is not in our content) are not copied.
- **Licence register, verification, profile, registered operators.** Theme roles and the page colour; the registered
  operators table takes the design's dark header row (D-136), as the register already did.
- **Bank account cards** (notices, Forms page, registration pack) move onto the theme roles.

**Tested:** `tests/e2e/licensing.spec.ts` (the guide without JavaScript: eleven activities with their fees, the pack for
REG-01C, Change, an unknown activity, the category page's own links; axe and no sideways scrolling at 360px and desktop,
the pack included) and the existing About, licences, registered operators, Regulatory Instruments, Forms and notices
specs.

## D-143 Media Center and Resources pages in the design's look (2026-12-13)

Redesign slice 7 (`docs/redesign-plan.md`). Desktop follows the News, News story, Public Notices, Public Notice and
Downloads frames on the Archive A/C page; the design draws no other Media Center or Resources page, so those follow the
same parts. The owner chose (2026-12-13): News and Public Notices stay as cards (photo cards for news, cards with a type
badge for notices) in the new style, not the design's tables, which drop the photographs and read badly on phones; and
these pages get their section's side menu, as the About and Regulatory Instruments pages have (D-140, D-142), although
the design draws none.

- **Section menus.** `MediaCenterNav` (News, Public Notices, Tenders, Events, Photos & Videos) and `ResourcesNav` (the six
  Resources pages, in menu order) use the shared `SideNav` and `SectionBody`. A story, notice, tender, event, gallery or
  report marks its list page as current.
- **Single items.** A story, notice, tender, event or report keeps its details panel; with the menu on the left, the panel
  sits beside the text only from 1280px and below it before that.
- **"On this page" list.** `OutlinedText` takes `besideFrom`: Resources text pages, which now have the menu, put the list
  beside the text from 1280px; the legal and complaint pages keep 1024px. When the text has fewer than two sections there
  is no list, and the text now takes the full width (it was squeezed into the list's column).
- **CMS text in dark mode.** `RichText` and `OutlinedText` still drew headings, links, list markers and the story's
  highlights box in fixed greens, which vanished on the dark page (found in this slice's dark captures). They now use the
  theme roles, which fixes every page that shows CMS text, the legal and complaint pages included.
- **Theme roles** on every Media Center and Resources page and their parts: notice meeting details, the photo gallery's
  thumbnails, the video player's play button, report cards, and the Downloads file-type tags (neutral, as in the design).

**Tested:** `tests/e2e/section-navs.spec.ts` (each list page marks itself; a story marks News) and the existing News,
story, notices, tenders, events, galleries, Downloads, reports, Resources text and legal page specs at 360px and desktop
with axe.

## D-144 Contact, legal, complaint, search, FAQs and 404 pages in the design's look (2026-12-13)

Redesign slice 8 (`docs/redesign-plan.md`). Desktop follows the Contact, Privacy Policy, Terms of Service, Consumer
Complaint and "Section being prepared" frames on the Archive A/C page; phones follow the Mobile Bold Energy Contact
frame. Search results, FAQs and the 404 page are not drawn and follow the same parts. The owner chose (2026-12-13):

- **Consumer Complaint stays an information page.** The phone frame draws a three-step complaint form with uploads and a
  reference number. That is Phase 2 (SRS; CLAUDE.md), so it is not built. The page keeps its CMS text and "On this page"
  list in the new look, and shows "This section is being prepared" until staff publish the text (D-101).
- **Contact keeps all seven fields** (name, email, phone, subject, location, enquiry type, message), not the frame's
  four, so staff can route and answer messages. The form and its server checks are unchanged (D-059).
- **Contact puts the details beside the form from 1024px**: the office card with mint icon tiles (as in the phone frame),
  department contacts and office hours on the left, the form on the right, the map below. Phones stack them, office
  card first. The desktop frame's single narrow column is not followed.
- **A 404 page of our own.** Wrong addresses showed Next's bare default page, without the header, footer or styling. The
  new page has the page band ("Page not found"), a search box and links to the homepage, Regulatory Instruments, News and
  Contact. The app has two root layouts (public site and admin panel), so there is no root `not-found` page; a catch-all
  route, `(frontend)/[...unmatched]`, sends any address no other route claims to the public site's `not-found.tsx`.
  Every real route, the admin panel and the API are more specific and still win. Next adds `noindex` and the 404
  status. Next's experimental `global-not-found` was not used, because it skips the layout and would need its own copy
  of the header and footer.

Also in this slice:
- **"Being prepared"** uses the page band with a "Coming soon" eyebrow. The frame's grey "Used for: ..." note is the
  designer's annotation, not page text, and is left out.
- **Legal, complaint, search and FAQs** move to the shared page body (`SectionBody`) and the theme roles. FAQ topics sit
  beside the questions from 1024px and become chips above them on phones. Search result cards and group chips use the
  card style; matched words keep the gold highlight with the darkest green text in both themes.
- **The contact form's notices** (errors, "send again", "cannot send yet") and the complaint page's numbered steps use the
  theme roles.

**Tested:** `tests/e2e/not-found.spec.ts` (an unknown address, a deep unknown address and a missing story return 404 with
the header, footer, `noindex`, search box and links; axe in both themes) and the existing Contact, legal, complaint,
FAQs, search, navigation and SEO specs at 360px and desktop with axe.

## D-145 Motion from the design, and dark mode on (2026-12-14)

Redesign slice 9, the last (`docs/redesign-plan.md`). It follows the design's "Motion spec" frame within FR-WEB-10 and
D-128, and turns on dark mode (D-129, D-135). The owner chose (2026-12-14): the scroll reveal on every page; the hero's
page-load intro rises without fading; page weight measured here, Lighthouse scores run by the owner after deploy.

- **Dark mode is live** (`DARK_THEME_LIVE = true`). The site follows the device's setting, a saved choice wins, the
  theme script sets it before the first paint, and the switch shows in the header (from 1024px) and the phone menu.
  Setting the flag back to false makes the site light for everyone again, the quick way back if a dark page ever turns
  out unreadable. Every page has been on the theme roles since slice 8.
- **Scroll reveal on every page.** `RevealOnScroll` moves from the homepage into the site layout and runs again after
  each in-site navigation. Targets are `data-reveal` elements and the children of `data-reveal-children` (card grids,
  document and notice lists, FAQ and search lists, and the sections of every inner page through `SectionBody`). A
  target that holds other targets stays still, so cards reveal one by one rather than inside a moving section. As in
  the spec: fade up 32px over 700ms with the spec's ease-out, items arriving together 70ms apart, photographs settling
  from 106% (only inside a clipped box, so nothing spills sideways), and section headings' gold rules drawing from the
  left. It triggers when an element's top comes 15% up the screen, the spec's "15% visible" in a form that always fires
  for elements taller than the screen. Only content that starts below the screen is hidden; without JavaScript
  everything shows.
- **Hero intro** (CSS only): the eyebrow, headline, text and button rise 36px, 80ms apart, over 1.1s, and the slide
  strip comes in 60px from the right. Nothing fades, because the headline is the homepage's largest text and fading it
  in would delay the largest paint (owner).
- **Hover:** cards lift 6px with a deeper shadow (220ms), arrow pills move 4px, buttons grow 3%, menu bar items grow a
  2px gold underline from the left (also while their menu is open), and document rows tint to the raised surface.
  Hover effects apply only where `(hover: hover)` matches. The 3px gold focus ring and the header shrink were already
  built (D-136, D-137).
- **Reduced motion: still, not faded.** The spec replaces movement with a 150ms fade. D-039's safety net already makes
  every animation and transition instant for these visitors, so a fade would be cut to a blink. Instead nothing is
  hidden and nothing moves: the reveal does not run, the hero does not rise and hovers change instantly. This keeps
  D-039 and is the stricter reading of WCAG 2.3.3.
- **Tests and axe.** Axe skips content at opacity 0, so scans straight after load would no longer check the contrast of
  content below the screen. Every spec now scans through `tests/e2e/support/axe.ts`, which waits for the reveal to run
  (it sets `data-reveal-ready` on `<html>`), shows anything still waiting and lets animations finish. No test switch is
  added to the site's code.
- **Page weight before** (live site, 2026-12-14, D-041's method: a 360px Chromium page, median of 3): homepage 10 scripts,
  161.0 KB of JavaScript (511.8 KB decoded), 723 KB in all; About 155.7 KB, 357 KB; News 155.7 KB, 756 KB; Contact 159.3 KB,
  355 KB; Regulatory Instruments 155.7 KB, 370 KB.
- **After** (live, same method, 2026-12-14): homepage 161.2 KB of JavaScript (512.7 KB decoded), 724 KB in all; About
  156.1 KB, 358 KB; News 156.1 KB, 672 KB; Contact 159.7 KB, 356 KB; Regulatory Instruments 156.1 KB, 371 KB. The motion
  costs about 0.2 to 0.4 KB of JavaScript per page. Owner's PageSpeed Insights (mobile): homepage 94, LCP 2.6 s; About 99,
  1.8 s; News 99, 2.1 s (D-127 has the earlier scores). Live check: axe clean in dark on 15 pages at 360px with no
  sideways scrolling, and on the pages checked at 1440px (the check script stalls on page loads after about four pages
  in one browser; investigated, no server rate limit and plain navigation stays fast, so it is the script, not the site).

**Tested:** `tests/e2e/motion.spec.ts` (homepage and inner pages reveal with no layout shift and nothing on screen
hidden; a page reached by an in-site link is revealed again; the hero rises without fading; menu items' underline on
hover; reduced motion hides and moves nothing; no JavaScript shows everything); `tests/e2e/theme.spec.ts` (a dark device
setting gives dark before first paint, a light one light, a saved choice wins, the header switch remembers across pages,
the phone menu's switch, and 15 pages of every kind pass axe in dark with no sideways scrolling).

## D-146 Dark by default, the theme switch beside Menu, and the homepage's cards (2026-12-14)

**Context:** after D-145 went live the owner asked for the site to be dark for every visitor, whatever their device's
setting, with the light/dark switch just before the Menu button for easy access; for Quick services on phones to show
the icon above the name, as on large screens but without the arrow; and for the first Latest updates card to match the
others, with every picture fitting its frame. The live check also found the page body still white under dark pages.

**Decision (owner, 2026-12-14):**
- **Dark by default.** The server renders `<html data-theme="dark">`, so the site is dark with or without JavaScript and
  on any device; the theme script applies a saved "light" before the first paint. This replaces D-129's "follow the
  device". The `theme-auto` styles stay in `globals.css` but nothing uses them; the flag `DARK_THEME_LIVE` still turns
  the whole theme off. On the 404 page React renders `<html>` again in the browser, which put back
  the server's dark; the header switch now applies a saved choice once more after it mounts.
- **Switch in the header bar at every width**, just before the Menu button on phones and tablets (44px target, same
  row) and at the end of the bar from 1024px, as before. It leaves the phone menu, whose last control is the email
  address again (D-137). Below 360px the Menu button shows only its icon (its name stays "Menu" for screen
  readers), so the switch fits at 320px without sideways scrolling.
- **Body colour.** `body` used the old fixed white and ink; it now uses the page and body roles, so nothing white shows
  under a dark page, for example past the end of a short page.
- **Quick services on phones:** each card stacks a centred icon tile above the name, cards in the same row are the same
  height, and the arrow shows only from 1024px, where the layout is unchanged.
- **Latest updates:** the three newest items are three cards of equal size (one column on phones, three from 768px)
  with 16:9 picture frames, then the headlines list. The first card was larger with a wide, short frame that cut off
  most of a 16:9 photograph. Photographs fill the frame; flyers (`imageWhole`) still show whole over a blurred copy, so
  no picture is cropped badly whatever its shape.

**Tested:** `tests/e2e/theme.spec.ts` (dark on a light device and without JavaScript, the body takes the page colour,
a saved "light" wins, the header switch remembers across pages, on phones the switch sits just before Menu and not in
the menu, and 15 pages of every kind pass axe in light); `tests/e2e/homepage.spec.ts` (three equal cards with 16:9
frames, then headlines; Quick services on phones are equal, centred, one icon, no arrow);
`tests/e2e/mobile-drawer.spec.ts` (focus wraps to the email address). The other specs now run in dark, the default.

## D-147 The header, the hero and the title bands stay dark in light (2026-12-14)

**Context:** after D-146 went live the owner asked that the light theme keep the look of the dark theme at the top of
every page: the homepage hero and each page's title band (the heading area with breadcrumbs) stay dark, and only what
follows turns light.

**Decision (owner, 2026-12-14):**
- **Dark at the top in both themes.** The site header (utility bar, pill, desktop dropdowns and the phone menu inside
  it), the homepage hero (`HeroCarousel.tsx`) and `PageBand.tsx`, which every inner page uses for its title, carry
  `data-theme="dark"`. Theme roles are CSS variables set by `[data-theme]` on any element (D-135), so everything
  inside them takes the dark values and everything else follows the page's theme. The sticky header stays dark as it
  scrolls over light content. Light now changes only the page below the band and the footer is unchanged (it was
  already dark green).
- **The switch follows the page, not its surroundings.** Its icon and name ("Switch to dark theme" / "Switch to light
  theme") were chosen by the nearest dark element, which inside the dark header is always the header. They now key on
  `<html>` only (`:root[data-theme='dark'] .theme-when-*`).
- **One wordmark.** The header is always dark, so `Logo.tsx` shows only the designer's white wordmark, loaded first;
  the green one is no longer downloaded. The splash uses the same file, sizes and hints so the header logo still has a
  single high-priority preload (D-127), and its background becomes the dark page colour instead of white, which also
  matches the dark header and hero it gives way to. `src/assets/brand/ogserc-wordmark-96.png` is now unused.
- **Plain CSS uses `--theme-*`.** The first local captures showed pale veils under white hero and band text, and a pale
  phone menu with white links: `globals.css` styled the veils, the menu sheet, the focus outline and a few controls
  with `var(--color-page)` and the like, and those Tailwind variables resolve once on `:root`, to the page's theme. All
  plain CSS now uses the `--theme-*` variables, which every `data-theme` resets; a unit test
  (`tests/unit/theme-tokens.spec.ts`) fails if a role is used through `var(--color-*)` again. Tailwind's utility
  classes (`bg-page`, `text-heading`) were never affected: `@theme inline` writes `--theme-*` into them.
- **Contrast** is unchanged: the hero and band veils were already checked against the dark page colour
  (`tests/unit/theme-tokens.spec.ts`), and the dark roles inside them are the same ones checked for dark pages.

**Also:** SRS FR-WEB-11 and FR-WEB-14 still described D-129 (follow the device; switch in the phone menu); both now
describe D-146 and this decision.

**Tested:** `tests/e2e/theme.spec.ts`: in light, on the homepage and on Contact the header and the hero or band keep
the dark page colour, the body is light, and the switch offers dark; the existing light axe run covers 15 page types;
the unit test above for the CSS variables.

## D-148 Accessibility pass: keyboard, titles, larger text (Step 11 slice 5, 2026-12-14)

**Context:** axe has checked every page type in both themes since the redesign. Step 11's last slice
(`docs/step-11-plan.md`) adds what axe cannot check: the keyboard, structure, page titles, enlarged text, text spacing
and a person listening with a screen reader. The audit of the live site after D-147, its results and the phone
screen-reader script are in `docs/accessibility-review.md`.

**Found and fixed:**
- **Larger text on phones.** At 125% text the header was 51px wider than a 360px screen (228px at 200%), so every page
  scrolled sideways. The Menu word hid below 360px measured in pixels (D-146), which does not move when the visitor
  enlarges text. It now hides below `22.4375rem`: the same 360px at normal size, and wider as the text grows, so the
  button shows its icon alone (its name stays "Menu"). The theme switch and the Menu button are now sized in pixels
  (44px, the same target): in rem they grew to 66px at 24px text and pushed the header off the screen. Icons need not
  grow with text (1.4.4 is about text). The site's other breakpoints were already in rem.
- **Long words.** "Stakeholders" in the hero, long email addresses on Contact and references such as
  "OGSERC/ORD/2026/002" in the homepage notices could not wrap in large text. The body has `overflow-wrap: break-word`
  (a word breaks only when it cannot fit its line), and the hero, the Contact grid and the notice titles may now
  shrink below their longest word, which a grid or flex item otherwise refuses: a base rule gives every `.grid`
  without a column template one `minmax(0, 1fr)` column (about 50 lists are single-column on phones; any
  `grid-cols-*` class still wins), and the notice titles have `min-w-0`.
- **The 404 page's title.** The server sends "Page not found | OGSERC", but once loaded the page showed the site's
  default title: with no root not-found page (D-144) React renders the page again in the browser with the default
  metadata, as it did with the theme (D-146). `NotFoundTitle.tsx` sets the title again after the page mounts.

**Passed:** every page type cycles by keyboard from the skip link through the footer and back with no trap and a
ring on every stop, in both themes (also inside the always-dark header, D-147); in the PDF preview, focus is on a
control of the browser's own PDF viewer, which draws its own ring (no CSS in the page can match a frame whose document
has focus); one h1 and no skipped heading levels;
every landmark named; no vague link names; text spacing per 1.4.12 causes no sideways scrolling; desktop at 150% and
200% text moves to the phone layout without sideways scrolling.

**Accepted:** the two "Licences" links (licence register in the utility bar; the Licences documents category inside
the Regulatory Instruments menu, which gives the context); breadcrumbs (20px) and the Contact phone and email (21px)
are below WCAG 2.2's 24px but meet it by spacing, and 2.1 AA sets no target size; the tall scrollable table on Order 002
is partly under the sticky header when focused but never hidden.

**Method note:** larger text is tested by Chromium's own default font size (`Page.setFontSizes` over the DevTools
protocol), which is what a visitor's setting does. Setting `html { font-size: 200% }` from the page, as first tried,
does not move rem media queries and so reported desktop problems no visitor would see.

**Screen reader:** a person checks it with TalkBack or VoiceOver on a phone, following the script in
`docs/accessibility-review.md` (owner, after this merges); findings become new rows there.

**Tested:** `tests/e2e/accessibility.spec.ts`: 18 page types at 360px and desktop, each Tabbed round from the skip link
back to it (no trap, ring on every stop), one h1 and no skipped levels, `lang`, a title of its own (404 included, after
load), text spacing; the browser's text at 20px ("Large") and 24px ("Very large") at 360px and 32px on desktop, six pages, no sideways
scrolling; three
pages Tabbed round in light.

## D-149 Content Security Policy: nonces, Report-Only for a week, reports to our own endpoint (Step 12 slice 1, 2026-12-15)

**Decision (owner approved, 2026-12-15):** every page gets a Content Security Policy with a fresh nonce, first as
`Content-Security-Policy-Report-Only`: browsers block nothing and report what they would have blocked to our own
endpoint, `/api/csp-report`. After a week of clean reports, `CSP_ENFORCED` in `src/lib/security/csp.ts` becomes true
in its own PR and the same policy is enforced. This completes D-011.

**Enforced 2027-01-01.** The visit log (14 days) held 18 reports, against many thousands of page requests. Six came from
our own test browser; the other twelve from four browsers. What those blocked is unknown, because each deploy clears the app's log. A fault in our pages would be reported by every
visitor's browser, so these are most likely browser extensions and in-app browsers that add their own scripts. The live
pages were also opened in a test browser with the policy enforced: nothing was blocked on any page that loaded.

**The policy** (`buildPolicy`, set in `src/proxy.ts` for every page and the admin panel):
- `script-src 'self' 'nonce-…' 'strict-dynamic'`: only scripts carrying the page's nonce run, plus what they load. Next.js
  reads the nonce from the request's policy header (it accepts the Report-Only one too) and adds it to its own scripts;
  the layout reads `x-nonce` and adds it to the theme and splash scripts (D-038, D-129) and the Umami script (D-077).
  Structured data (D-125) is a data block and needs none. Development adds `'unsafe-eval'` (React's error overlay)
  and `ws:` (live reload).
- `frame-src 'self'` plus the office map (`https://www.google.com`, D-058) and the two video players
  (`https://www.youtube-nocookie.com`, `https://player.vimeo.com`, D-116); `frame-ancestors 'self'` for the admin's
  live preview; `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `connect-src 'self'` (Umami posts to
  `/pulse`); images, fonts and media from our own address, `data:` and `blob:`.
- `style-src 'self' 'unsafe-inline'`: React style attributes (the slideshow timer) and the admin panel use inline
  styles, and a nonce cannot cover attributes. Injected CSS cannot run script; the protection that matters is on
  scripts.
- `report-uri` names the endpoint. Not `report-to`: with it in the policy, Chrome switches to the Reporting API, and
  in testing a real Chrome delivered nothing in 90 seconds, whether the endpoint was a relative or a full address; with
  `report-uri` alone it reported at once. Firefox and Safari support only `report-uri`.

**The admin panel gets the same policy.** Measured signed in (dashboard, lists, editing, Site Settings, media,
account): its only violation was each staff member's picture loaded from Gravatar, which also sends a hash of the staff
email to Gravatar on every admin page. The admin now uses Payload's own default avatar (`admin.avatar: 'default'`),
so no looser admin policy is needed.

**Why nonces, not hashes or Next's experimental SRI:** every page is already rendered per request (the header and
footer read the CMS), so a per-request nonce costs nothing in caching; the proxy adds a few milliseconds. SRI is
experimental and would not cover our inline scripts. The only static route is Next's built-in `/_not-found`, which the
site never serves (unknown addresses go to `[...unmatched]`, D-144).

**The report endpoint** (`src/app/api/csp-report/route.ts`): accepts both report formats up to 16 KB (it stops
reading there), reads at most 10 violations per request, and writes each as one server-log line starting
`[csp-report]` with the directive, the blocked address, the page and the script file, all without query strings (a
search can hold personal words), control characters removed and fields capped. No visitor address is logged or
stored; a per-address limit (30 reports in 10 minutes, `cspReportIp`, counted in `rate_limits` under an HMAC key, D-081)
stops anyone filling the log. Always answers 204. Reading the reports: RUNBOOK Section 8.

**Tested:** `tests/unit/csp.spec.ts` (the policy, nonces, both report formats, query stripping, log-line forging, the
per-request cap); `tests/e2e/csp.spec.ts` at 360px and desktop: the header and a new nonce per request, every script
in the page carries it, no violation on 19 page types or when using the menu, theme switch and office map, and the
endpoint's replies.

## D-150 The stakeholders meeting has been held: slideshow back, notice kept as a record (2026-12-17)

**Decision (content PR, owner, 2026-12-17):** the stakeholders meeting of 16 December 2026 (D-111) took place. The
homepage stops holding its slide and the site stops describing the meeting as coming.
- **Data migration `20261217_090000_meeting_held`:** removes the homepage slide that links to the meeting notice and
  unticks **Show only the first slide** if that slide was the one held (D-112), so the three photo slides rotate again.
  It changes the notice's summary and text ("OGSERC held a stakeholder meeting on Wednesday 16 December 2026 on the
  proposed ...", "The meeting was convened ...", the heading "Who should attend" becomes "Who was invited"), the
  Latest updates item's summary and the consultation update's "is on" to "was held on". Each text changes only if it
  is still the wording the earlier migrations wrote, so staff's edits are kept and a second run changes nothing. Its
  `down` restores the wording, the slide and the hold.
- **Kept:** the notice, its title, the date, time and venue box, both flyers and the Latest updates card stay as a
  record. The slide's graphic stays in the Media library, unused.
- **Nothing added:** no outcomes, photographs or new dates; the owner confirmed OGSERC has given none. A report of the
  meeting can follow as a news story when OGSERC supplies one.
- **Tests:** the public suite tests the slideshow again with three slides (`hero-carousel.spec.ts`, `homepage.spec.ts`,
  `back-to-top.spec.ts`'s pause-button check), and `notices.spec.ts` checks the past-tense notice and that no slide
  leads to it. The database suite's `hero-unhold` and `hero-rotation` projects become `hero-hold`: it ticks the box,
  checks one slide that never moves and no buttons, then unticks it and checks all three slides return.
- **Accessibility scans pause the slideshow:** with the homepage rotating again, two homepage axe scans (smoke, and the
  desktop menu with a dropdown open) caught a crossfade and measured a slide's link over a half-blended background
  (contrast 1.01). The shared helper `tests/e2e/support/axe.ts` now presses Pause first (a click inside the page, so an
  open menu stays open), then waits for the fade in progress to end. The site itself is unchanged.

## D-151 Launch clean-up: Mandate information pages, real slide links, no review page, security.txt (2026-12-17)

**Decision (Step 13 slice 1, `docs/step-13-plan.md`, approved by the owner 2026-12-17):** the code-side items of
RUNBOOK Section 11 that do not wait on anyone.
- **Whistleblowing, Petitions, and Hearings & Dispute Resolution** (Mandate menu) become information pages at their own
  addresses, `/mandate/<slug>`, each the published Pages entry with the same web address (as the Resources text pages,
  D-118). Information only: Phase 2 and 3 bring the forms (CLAUDE.md). Until staff publish OGSERC's text, each address
  shows "This section is being prepared", is `noindex` and stays out of the sitemap, so no text is invented and
  publishing is all it takes. A Mandate side menu (`MandateNav`) sits beside them. Other `/mandate/...` addresses 404.
- **Every menu link is ready:** the `pending()` helper is gone and a unit test (`tests/unit/navigation-ready.spec.ts`)
  fails if any route or menu link leads to "being prepared" again. `/being-prepared` itself stays as an unlinked,
  `noindex` fallback, so an old link in someone's content does not break.
- **Homepage slides 2 and 3** (data migration `20261217_120000_hero_slide_links`) lead to Energy Caps and Regulatory
  Instruments, both built since (D-104, D-107), instead of "being prepared". Each changes only if it still has its
  headline and old link. The slide headlines remain for OGSERC to confirm (D-057).
- **`/design-system` deleted** (D-031: it existed for OGSERC's design review). Its one test not covered elsewhere, the
  theme switch with storage blocked, now runs on the header switch.
- **`/.well-known/security.txt`** (RFC 9116, NFR-SEC-17): `Contact` is the email in Site settings > Contact (until
  OGSERC names a security contact, SRS open item 21), `Expires` 180 days from the request (RFC 9116 asks for under a
  year; the file is made from current settings each time), `Preferred-Languages`, `Canonical`.
- **No placeholder text:** `tests/e2e/seo.spec.ts`'s walk over every sitemap page now fails on "OGSERC to supply" or
  "[Sample". Run against the live site before launch (RUNBOOK Section 11).
  **Run on the live site 2026-12-17:** 47 pages. The pattern now requires the opening bracket, because the Consumer
  Complaint page rightly says "licensed by OGSERC to supply electricity". It found one real placeholder: the published
  Consumer Complaint page's "[OGSERC to supply: general advice on electrical safety at home and at work.]" (D-101),
  for OGSERC to supply and staff to replace in Pages.

**Tested:** `tests/e2e/launch-cleanup.spec.ts` (each Mandate page at 360px and desktop: status, heading, `noindex`,
axe, no sideways scrolling; unknown addresses 404; menu links and no "being prepared" link on the homepage; sitemap;
slide links; security.txt fields and expiry; `/design-system` 404), `tests/unit/navigation-ready.spec.ts`.

## D-152 Error and sign-in alerts, incident response, and the runbook finished (2026-12-17)

**Decision (Step 13 slice 4, `docs/step-13-plan.md`, owner 2026-12-17):** the monitoring and handover items that do not
need a new service. On-demand staging (slice 2) is parked by the owner.
- **Error and sign-in alerts (NFR-SEC-16):** `deploy/check-alerts.sh`, by cron every 15 minutes, counts the last hour's
  server errors (HTTP 5xx) in Caddy's visit log, and failed staff sign-ins (`login.failed`, `2fa.failed`,
  `login.limited`) and lockouts (`account.locked`) in the audit log (`deploy/alert-counts.sql`, read-only). It pings a
  third Healthchecks.io check, with `/fail` at 20 errors, 10 failed sign-ins or any lockout, so the same free service
  as D-079 alerts by email and phone app, and alerts if the pings stop. The ping holds counts only, never names or
  addresses (NFR-SEC-20). Only today's visit log is read (it rolls at midnight), so errors just before midnight count
  only until then: acceptable for a spike alarm. No new account, library or tool.
- **A message while the app is down:** Caddy answers 502/503/504 with "The OGSERC website is temporarily unavailable"
  (503, `Retry-After`), so a deploy's restart or an incident's `stop app` shows a plain message, not a bare error.
- **Incident response (NFR-SEC-17):** RUNBOOK Section 8.1: roles (OGSERC to name them, SRS open item 21), telling
  people, containing (unpublish, disable an account, take the site offline), changing every secret with its effect,
  notifying (OGSERC's legal advisers to record the Nigeria Data Protection Act 2023 duties: not written by us), and a
  short note afterwards.
- **Runbook:** Sections 5, 6 and 8 lose their "to be completed in step 13" marks; the account register (Section 9.2)
  matches what runs (Truehost VPS, the database on it, Umami, B2, Microsoft 365 planned for the contact form); new
  Section 9.4 is the spend-limit and domain-security checklist (budget, Backblaze caps, registrar lock, two-factor
  everywhere, DNSSEC, SPF/DMARC present and DKIM missing, the CDN/WAF decision), ticked by the owner.

**Tested:** `tests/e2e-db/audit-log.spec.ts` runs `deploy/alert-counts.sql` against the test database (counts only the
window's failures and lockouts). The log parsing was checked on sample Caddy lines; CI validates the Caddyfile.


## D-153 Payload upgraded from 3.90.2 to 3.97.0 (2026-12-17)

**Decision (owner, 2026-12-17):** upgrade the six Payload packages to 3.97.0, the latest release, in place of Dependabot
PR #63 (3.96.0, opened 2026-11-23 and out of date). Seven releases of fixes, including security fixes, since September.
- **`undici` override removed (D-012):** Payload now ships undici 7.30.1 itself. `pnpm audit --audit-level high` gives
  the same result as before (passes; the two ignored advisories are unchanged).
- **Watch lists re-checked (D-051, D-052, D-053 and the sign-in hooks).** The installed code of 3.90.2 and 3.97.0 was
  compared file by file. Unchanged: `forgotPassword`, `refresh`, `unlock`, `registerFirstUser`, the error route,
  sessions, `removeTokenFromResponses`, the strategy runner, `updateByID`, `deleteByID`, `beforeOperation` running
  first in `resetPassword`. Changed, and why it is safe:
  - *Cross-site check (`extractJWT`):* a cross-site top-level `GET` page load is now accepted with the session cookie.
    Our session cookie is `SameSite=Strict` (`Users.ts`), so browsers never send it on a cross-site link: no change for
    us. Requests that change data are still refused cross-site.
  - *`resetPassword`* now also runs the password field's own validation. Our policy (D-053) still runs in
    `beforeOperation`, before it; nothing is weakened.
  - *Bulk `update`/`delete`* check query paths after the `beforeOperation` hooks instead of before, and copy `where`
    first. Our hooks still see the operation, `overrideAccess` and `where` before access is checked.
  - *Password hashing (3.94):* new passwords use PBKDF2-SHA256 with 600,000 rounds (was 25,000). Old hashes still
    verify, and Payload replaces an old hash at the account's next sign-in, inside the sign-in transaction. Every live
    staff account has an old hash, so a failure there would lock all staff out. **New test**
    `tests/e2e-db/legacy-password-hash.spec.ts` writes a 3.90-style hash into an account, then proves it signs in, is
    replaced by a new hash, the new hash signs in and a wrong password is still refused. Each sign-in costs about 24
    times more processor time; the sign-in rate limits (D-081) keep that bounded.
- Payload types and the admin import map regenerate with no change.

**Watch:** the lists in D-051, D-052 and D-053 now refer to Payload 3.97.0 behaviour. After deploying, each staff
member's first sign-in replaces their password hash; if any staff member cannot sign in, check the app log for
"Failed to update the stored password hash" (RUNBOOK 4.1 covers unlocking).

## D-154 Photos & Videos: every photo in one place, by category, in pages (2026-12-26)

**Decision (owner, 2026-12-26):** Media Center > Photos & Videos shows the photos themselves, not a list of galleries
(this replaces D-116's cards; FR-NEWS-04). Buttons above the photos choose **All Photos**, a category, or **Videos**.
- **Categories** are a new collection, `photo-categories` (name, order, web address), so staff add them without a
  developer. A gallery or a news story names one; it is optional, and without one the photos show under All Photos only.
  A category with no published photos, or still a draft, is not shown (D-049).
- **What is included:** photos of published galleries, and of published news stories with a page of their own. Flyers and
  graphics marked "Show the whole image" (D-139) are shown whole in a gallery and left out when they come from a story. A
  picture used twice shows once. Newest first.
- **Pages of 40** (replaced by D-155) on every screen, so a link to a page shows the same photos everywhere. Phones (under 640px) show the
  first 20 and a "Show 20 more photos" button. The rest are hidden by CSS under `@media (scripting: enabled)`, so without
  JavaScript, or in an older browser, all 40 show.
- **The view and page are in the address** (`?category=...&page=2`, `?show=videos`) and only compared with what is
  published. Unknown values show All Photos; a page past the end shows the last one. Each view has its own canonical link.
- **Even rows**, four across on wide screens and two on phones, not the staggered layout of the owner's example, which
  leaves gaps at the bottom.
- **A gallery's own page** stays at its address. The photo viewer (D-069) names and links the gallery or story each photo
  is from; captions show in the viewer.

**Migrations:** `20261124_103356_photo_categories` (tables and columns; dated early by the D-103 rule) and
`20261226_142350_constraint_names`, which renames four foreign keys to the names Payload 3.97 (D-153) gives them; without
it the next generated migration would look for names the database does not have.

**Watch:** the page reads every published gallery and story on each visit (up to 500 of each), which is fine for thousands
of photos but not tens of thousands. The VPS serves photos at their uploaded size (D-056), so staff must resize them
before uploading; photos below the screen load only when scrolled to.

**Tested:** `tests/unit/photo-pages.spec.ts` (addresses, pages, page numbers, repeats); `tests/e2e/photos-and-videos.spec.ts`;
`tests/e2e-db/content-collections.spec.ts` (46 photos over two pages, drafts and empty categories hidden, the viewer's
link, phones, no JavaScript, axe).

## D-155 Photos & Videos: 20 photos a page, 10 on phones (2026-12-26)

**Decision (owner, 2026-12-26):** a page of photos is **20 on computers and tablets and 10 on phones** (under 640px), each
with its own page numbers. This replaces D-154's 40 and its "Show more" button: with 27 photos the page was already a long
scroll. Videos stay at 20 a page.
- **How:** the server can't know the screen's width, so it sends the page of 20 with both sets of page numbers, and CSS
  shows phones their half and their numbers. It needs no JavaScript, and photos a phone hides are not downloaded.
- **Addresses:** a phone's page is a page and a part (`?page=2&part=2` is its fourth page). Opened on a wide screen, the
  link shows the whole page of 20 with the same photos in it. The canonical link leaves the part out.
- Photos are numbered within the whole list ("Photo 21 of 46"). The viewer's arrows go through the page of 20.

**Tested:** `tests/unit/photo-pages.spec.ts` and `tests/e2e-db/content-collections.spec.ts` (46 photos: three pages, five on
a phone, a phone's link on a wide screen, no JavaScript, axe).

## D-156 The contact form sends through Microsoft Graph (2026-12-27)

**Decision (Step 13 slice 3; owner, 2026-12-27):** messages from the contact form go to the contact email in Site settings
(FR-CNT-02) through Microsoft Graph, from one dedicated mailbox in OGSERC's Microsoft 365. This replaces the plan's SMTP
route and its library (`@payloadcms/email-nodemailer`), and completes D-059.

**Why Graph, not SMTP:** Microsoft turns password-based SMTP sending off by default for existing customers in January 2027
and will remove it later. Graph uses the site's own key, which Exchange limits to the one mailbox (RUNBOOK 9.5), and needs
only two HTTPS requests, so no new dependency and no outbound mail port on the VPS.
- **Settings:** `GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, `EMAIL_FROM`. Without all four the form keeps
  its email link. Half set is a startup warning, not a refusal: a mistake there should not take the site down.
- **The email** is plain text, with *Reply* addressed to the visitor and a line saying the details are unchecked. No copy is
  kept in the sending mailbox, so personal data is held once.
- **Limits** (deferred in D-059): 10 messages an hour from one address (mobile networks share addresses, so not lower) and
  100 an hour in all, counted in `rate_limits` (D-081). If the limits can't be read, nothing is sent.
- **When sending fails** the visitor keeps the message and gets the email link. The log has the step and Microsoft's code
  only, never the message, addresses or key.
- **Still off:** Payload's own email, including password resets (D-085).
- **Portability:** the provider is one small file (`src/lib/email/graph.ts`).

**Cost:** the key expires and must be renewed (RUNBOOK 9.5).

**Tested:** `tests/unit/contact-email.spec.ts`; `tests/e2e-db/contact-email.spec.ts` (the real form and limits against a
stand-in for Microsoft; `GRAPH_TEST_ORIGIN` accepts only http on localhost). Not yet tested against Microsoft itself.

## D-157 Notices and news stories show their attached files; a notice's PDF is open on its page (2026-12-29)

**Problem:** staff could attach files to notices and news stories, but the pages never showed them. On phones a notice's
details also came after its whole text.

**Decision (owner, 2026-12-29):**
- Each attached PDF has **View** and **Download** buttons in the details panel; Word and Excel files only download.
- On a notice's page the first attached PDF is open above the text, because the signed copy carries the signature. It uses
  the documents' preview (D-060), so from 1024px only: most phone browsers cannot show a PDF inside a page.
- Below 1280px the notice's details come before its text, and its Questions panel after it. The page's order is the same
  for screen readers and the keyboard.

**Tested:** `tests/e2e-db/content-collections.spec.ts` (wide screen, 360px, news, axe).

## D-158 Homepage slides: "Show this slide longer" (2026-12-29)

**Decision (owner, 2026-12-29):** an announcement can join the homepage slideshow and stay up longer than the other slides,
instead of holding the homepage alone (D-112, still available).
- **Site Settings > Homepage slides:** each slide has a tick box, **Show this slide longer**. A ticked slide shows for 15
  seconds (`HERO_LONG_INTERVAL_MS`), the others for 6 (`HERO_INTERVAL_MS`). Put first with the three photo slides, it is up
  for 15 of every 33 seconds. This replaces the single interval of D-130.
- **How:** one timer per slide instead of a steady interval; the gold progress bar takes the slide's own time. Pause, hover,
  focus and reduced motion are unchanged.
- **Migration:** schema `20261124_103357_hero_slide_longer`, dated early by the D-103 rule, with the column added to the newest
  snapshot (`20261226_142350_constraint_names.json`). No slide is ticked by it.

**Tested:** `tests/e2e-db/hero-hold.spec.ts` (15 seconds, then 6, 6 and 15 again, and the bar's time);
`tests/e2e/hero-carousel.spec.ts` still checks 6 seconds for unmarked slides.

## D-159 Two seconds, not 250ms, to connect to another server (2026-12-31)

**Decision:** the production image and `pnpm start` run Node with `--network-family-autoselection-attempt-timeout=2000`.

**Why:** Node tries a server's addresses in turn and gives each 250ms to connect. From OGSERC's VPS, Microsoft Graph often
takes about 265ms, so contact form messages (D-156) failed on and off with "could not be reached". Measured on the server on
2026-12-31, 20 connections each: 8 worked with 250ms, all 20 with 3 seconds. An address that refuses, or a network without
IPv6, still fails at once, so nothing else waits longer. The setting covers every request the app makes, such as the file
storage and the breached-password check. The form's own limit of 10 seconds in all is unchanged.

**Not chosen:** sending again automatically. After a timeout the first message may already have been accepted, so staff
could receive it twice.

**Also:** the log line now ends with the connection's code, for example `(ETIMEDOUT)`, never the error's text.

**Tested:** `tests/unit/contact-email.spec.ts` (the code is logged, anything else in the error is not). The setting itself
can only be checked on the server.

## D-160 Phones: a smaller size for very long slide headlines, and the header pill's contents fit (2026-12-31)

**Decision (owner, 2026-12-31):** two fixes to the homepage and header on phones.
- **Very long headlines:** every slide takes the height of the tallest one, so the 72-letter enforcement headline (six lines
  at 44px) stretched the hero to 890px on a 390px-wide phone and left the other slides mostly empty. Headlines over 50
  characters now show at 30px below 640px wide; the hero is 712px there. Shorter headlines, and wider screens, are unchanged.
- **Menu button:** from 360px to 376px wide it stuck out of the header pill by up to 9px. Below 384px the pill's items sit
  closer together and the button has less side padding. Its target stays at least 44x44px.

**Not chosen:** giving each slide its own height. The page below would jump each time the slide changes.

**Tested:** `tests/e2e-db/hero-hold.spec.ts` (headline sizes, and the long slide close to the others' height at 360px and
390px); `tests/e2e/header.spec.ts` (the button stays inside the pill from 320px to 430px).

## D-161 No slide cards on phones and tablets (2026-12-31)

**Decision (owner, 2026-12-31):** below 1024px the hero has no slide cards (D-130) and ends just after the slides' buttons. Wide
screens keep the strip.
- **In their place:** one 44px row with a short bar for each slide, the one showing filled in gold, and the pause/play button.
  WCAG 2.2.2 requires the pause button. The bars let visitors choose a slide, which matters where the slideshow does not play
  by itself (reduced motion, or after keyboard focus). Each bar is a button named after its slide.
- **No minimum height:** the design's 70% of the screen on phones (D-138) is gone.
- **Without JavaScript** phones show the first slide only; the other slides' pages are all in the menu.

**Tested:** `tests/e2e/hero-carousel.spec.ts` (bars on phones, strip on desktop, both choose slides); `tests/e2e/homepage.spec.ts`
(the hero ends within 80px of its tallest slide, and is shorter than the screen).

## D-162 HTTPS rule (HSTS): two years for each address, not for every subdomain (2027-01-01)

**Decision:** the site, `www.` and `stats.` each send `Strict-Transport-Security: max-age=63072000` (two years). The app sends it
for the site (`next.config.ts`) and Caddy for the other two. This replaces D-054's one-day setting for the preview.

**Without `includeSubDomains` or `preload`:** D-054 planned the full header once every subdomain served HTTPS. Checked today,
`autodiscover.` (Microsoft's mail set-up address, which OGSERC does not control) does not answer over HTTPS, and a future
subdomain might not either. `preload` also lets anyone submit the domain to browsers' built-in lists, which is slow to undo.

**Consequence:** these addresses must keep serving HTTPS. That was already the case: Caddy renews the certificates itself and
plain HTTP only redirects. A new subdomain that serves HTTPS needs its own header.

**Also:** `docs/launch-checklist.md` lists each SRS Section 14 criterion with its evidence, for OGSERC's sign-off.

**Tested:** `tests/e2e/smoke.spec.ts` (the exact header); the Caddyfile checked with `caddy validate`.

## D-163 An Adire pattern behind the footer (2027-01-02)

**Decision (owner, 2027-01-01):** the footer carries the designer's Adire (Yoruba resist-dyed cloth) pattern from the
updated Figma file, on phones and desktop and in both themes. It changes no text, links or layout.

- **How:** `src/components/layout/AdirePattern.tsx`, one tiny inline SVG. The design's 900 shapes are a single 180px tile of
  circles and diamonds repeated, so the SVG draws one tile as a `<pattern>`. No image file and no JavaScript (FR-WEB-12).
- **Look:** the design's line width and opacities, its faint gold glow on the right, and its fade to dark at the foot (one
  new colour, `footer-deep`). The phone frame's opacity (40%) and the desktop's (38%) differ too little to see, so both use
  38%. The pylon outline (D-131) stays where it was, from 768px.
- **Rules kept:** `aria-hidden`, no pointer events, behind the text, clipped to the footer, left out of print.
- **Contrast:** a unit test stacks a pattern line, the glow's centre and the pylon, before the fade darkens them, and
  checks the footer's text, white and gold on the result at 4.5:1.

**Tested:** `tests/e2e/footer.spec.ts` (both decorations, 360px and 1280px, axe), `tests/unit/theme-tokens.spec.ts`;
captures `docs/design-review/footer-adire-*.png`, compared with the Figma frames.

## D-164 Seasonal lights above the header, switched by hand (2027-01-02)

**Decision (owner, 2027-01-02):** the designer's string of lights hangs above the header now, and stays until the owner says
otherwise. It does not follow dates, unlike the Santa hat (D-114), which still goes after 6 January.

- **Switch:** `SEASONAL_LIGHTS` in `src/lib/season.ts`: `'christmas'` (gold, red, green; on now), `'independence'` (green and
  white) or `null` for none. Changing it needs a pull request and a deploy. A switch in Site settings would let staff do it
  themselves, but needs a migration; offered to the owner.
- **Option A of the designer's three:** the lights have their own 44px dark strip above the utility bar, so they cover
  nothing. The strip is outside the sticky header: it scrolls away, and the header then sticks as before. The header's scroll
  marker moves down by the same 44px on desktop.
- **Desktop only** (from 1024px), like the design; the phone frames have no lights.
- **How:** `src/components/layout/SeasonalLights.tsx`, one inline SVG tile repeated across any width. No image, JavaScript
  or movement. `aria-hidden`, no pointer events, left out of print. Dark in both themes (D-147).

**Tested:** `tests/e2e/seasonal-lights.spec.ts`; the header, homepage and theme specs; captures
`docs/design-review/seasonal-lights-*.png`.

## D-165 The seasonal lights show on phones too (2027-01-02)

**Decision (owner, 2027-01-02):** the lights above the header (D-164) show at every width, not only on desktop. The designer's
phone frames have none, so phones use the same 44px strip and bulbs, about four across a phone. It scrolls away like the
desktop one, and the header's scroll marker moves down by the same 44px at every width.

**Tested:** `tests/e2e/seasonal-lights.spec.ts` at 360px and desktop; capture
`docs/design-review/seasonal-lights-home-dark-390.png`.

# OGSERC portal

Website and regulatory information portal for the Ogun State Electricity Regulatory Commission (OGSERC).

- Requirements: [`docs/SRS.md`](docs/SRS.md)
- Technical decisions: [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Deployment and operations: [`docs/RUNBOOK.md`](docs/RUNBOOK.md)
- Where the build stands: [`docs/STATUS.md`](docs/STATUS.md)
- Tests and the critical flows they cover: [`tests/README.md`](tests/README.md)
- Security and accessibility reviews: [`docs/security-review.md`](docs/security-review.md), [`docs/accessibility-review.md`](docs/accessibility-review.md)
- Working rules for this repository: [`CLAUDE.md`](CLAUDE.md)

> **Before anything is deployed: create the first admin account yourself.**
> On a new, empty database, the `/admin` page lets *whoever arrives first* create the administrator account. For every new database (staging and production), open `/admin` and create the first admin account yourself **before the site is reachable by anyone else**: before DNS points at it and before the address is shared. See [RUNBOOK §4](docs/RUNBOOK.md#4-first-admin-account).

## What it is built with

| Part | Role |
|---|---|
| [Next.js](https://nextjs.org) (TypeScript) | Builds the public pages and runs the server |
| [Payload CMS](https://payloadcms.com) | Admin panel at `/admin` where OGSERC staff manage content; runs inside the Next.js app |
| PostgreSQL | Database: a container on the server in production; a hosted development database (for example a Neon branch) for local work |
| S3-compatible storage | Uploaded images and documents (Backblaze B2 in production, D-086) |
| [Tailwind CSS](https://tailwindcss.com) | Styling and design system |
| [Playwright](https://playwright.dev) + axe | Browser tests and accessibility checks |

In production the site runs on OGSERC's own VPS with Docker Compose: the app, PostgreSQL, Caddy (HTTPS) and Umami (self-hosted, cookie-free visitor statistics). See [RUNBOOK §5](docs/RUNBOOK.md#5-deploying-to-be-completed-in-step-13). Nothing in the app is tied to one host.

## Getting started

Requirements: Node.js 22 (see `.nvmrc`) and pnpm 10. Docker is optional (only for the portability check).

1. Install dependencies and the git hook that blocks direct pushes to `main`:
   ```sh
   pnpm install
   pnpm hooks:install
   ```
2. Create `.env` from the template and fill it in:
   ```sh
   cp .env.example .env
   ```
   - `DATABASE_URL`: the connection string of your **hosted development database** (for example a Neon dev branch). Do not use the production database. **The database must already exist:** the app never creates one (D-051). A Neon branch comes with its database; on a local Postgres, run `createdb <name>` first.
   - `PAYLOAD_SECRET`: a long random string. Generate one with:
     ```sh
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```
3. Create the database tables, then check them (read-only):
   ```sh
   pnpm migrate
   pnpm db:verify
   ```
4. Start the site:
   ```sh
   pnpm dev
   ```
   - Public site: http://localhost:3000
   - Admin panel: http://localhost:3000/admin. On first visit it asks you to create the first admin account.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Start the development server |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | Check code with ESLint |
| `pnpm typecheck` | Check TypeScript types |
| `pnpm test:e2e` | Run Playwright browser and accessibility tests (starts the dev server if one isn't running) |
| `pnpm test:e2e:db` | Run database-backed tests (sign-in, roles, uploads). **Empties `TEST_DATABASE_URL`** first; see `docs/RUNBOOK.md` Section 3.1 |
| `pnpm test:unit` | Unit tests and the access audit of the Payload config (no browser, no database) |
| `pnpm format` | Format code with Prettier |
| `pnpm migrate` | Apply pending database migrations, then confirm every table and migration is there (`--show-target` prints only which database, without connecting) |
| `pnpm migrate:create <name>` | Create a migration after changing collections |
| `pnpm migrate:status` | Show which migrations have run |
| `pnpm db:verify` | Check, read-only, that every table and migration is in the database (`--show-target` prints only which database, without connecting); see `docs/RUNBOOK.md` Section 3 |
| `pnpm seed --database <name>` | Add clearly marked sample content of every type to a review or development database (`--show-target` first). Refuses production and any database staff have worked in; see `docs/RUNBOOK.md` Section 3.2 |
| `pnpm auth:unlock <email>` | Emergency unlock of a staff account locked after failed sign-ins, when no administrator can sign in (`--show-target` first); see `docs/RUNBOOK.md` Section 4.1 |
| `pnpm generate:types` | Regenerate `src/payload-types.ts` after changing collections |
| `pnpm generate:importmap` | Regenerate the admin panel's component import map |
| `pnpm hooks:install` | Use the repository's git hooks (blocks direct pushes to `main`); run once per clone |

The first time you run tests, install the browser: `pnpm exec playwright install chromium`.

## Contributing

Never push directly to `main`: work on a branch and open a pull request. CI runs lint, typecheck, unit tests, a dependency audit, the production build with the Playwright + axe and database tests, a build without sharp, a secret scan, and a Docker build. GitHub blocks merging until every check is green (branch protection). See [RUNBOOK §2](docs/RUNBOOK.md#2-protecting-main-and-scanning-for-secrets). The repository is public: commit nothing that is not fit to publish. Fill in the pull request template, including the security checklist when a change touches auth, uploads, forms, or access control.

## Design system

Colours, fonts and other design tokens are defined once, in `src/app/(frontend)/globals.css` (Tailwind v4 `@theme`). The site is dark by default, with a switch to light; the header, the homepage hero and every page's title band stay dark in both (D-145 to D-147). Plain CSS uses the `--theme-*` variables, never `--color-*` (D-147). Tailwind's default palette is switched off, and lint fails on any hex colour written elsewhere in `src/`. Shared components live in `src/components/ui/` (buttons, cards, badges, form controls) and `src/components/layout/` (header, menu, footer). The menu structure is in `src/lib/navigation.ts`.

With the site running, `node scripts/design-review-screenshots.mjs` saves screenshots to `docs/design-review/`. The `/design-system` review page was removed before launch (D-151); its last version is in the git history. See docs/DECISIONS.md D-023 to D-032.

Photographs and emblems are prepared with `node scripts/optimise-images.mjs <folder with the originals>`, which resizes them and strips all metadata (including GPS location). Full-size originals are not committed. Record every image's source and licence in `docs/ASSET-CREDITS.md`.

## Project structure

```
src/app/(frontend)/   public pages
src/app/(payload)/    Payload admin panel and API routes (mostly generated)
src/app/api/          our own endpoints (Content Security Policy reports)
src/collections/      Payload collections (content types); src/globals/ for site settings
src/components/       shared UI, layout and page components
src/lib/              data access, search, auth, security and other helpers
src/proxy.ts          runs before every page: the Content Security Policy and its nonce (D-149)
src/migrations/       database migrations (committed)
tests/unit/           unit tests and the access audit
tests/e2e/            browser tests of the public site
tests/e2e-db/         browser and API tests against a throwaway database
deploy/               the VPS: Caddy, backups, monitoring and maintenance scripts
docs/                 SRS, decisions, runbook, status, reviews, design-review captures
```

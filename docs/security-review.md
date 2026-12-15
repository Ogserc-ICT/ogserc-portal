# Security review (Step 12)

Each security rule in `CLAUDE.md` checked against the code on 2026-12-15 (`main` at `cad0e0c`, with D-149 live).
Repeat before launch (step 13) and after any change to sign-in, uploads, forms or access control.

**Result:** every rule is met, or the gap is known, recorded and scheduled. Nothing found needs fixing before launch
beyond the items in "Open items".

## The rules, one by one

| Rule | Result | Evidence |
|---|---|---|
| The public reads published content only; Local API queries for public pages pass `overrideAccess: false` | Met | Every query behind a public page, search or the sitemap goes through `PUBLIC` (`src/lib/cms/content.ts`) or the collection stores, which all pass it. `overrideAccess: true` appears only in hooks, startup, the audit log, the search indexer (which itself keeps published items only) and the two-factor reset, never with request values. Tests: `e2e-db/drafts.spec.ts`, `e2e-db/public-pages.spec.ts`, `e2e-db/search-index.spec.ts` (D-049) |
| Access control on every collection, enforced on the server | Met | `tests/unit/config-access.spec.ts` audits the assembled config: deny by default, `allowAll` only where listed with a reason; every `canSaveContent` collection has `guardPublishedContent` |
| Every endpoint checks authorisation | Met | The two-factor reset needs an administrator (403 otherwise, D-084); the job runner needs `JOBS_RUN_SECRET`, compared in constant time (D-090); the old document and form addresses only redirect to public files (D-102, D-103); the CSP report endpoint is public by design and stores nothing (D-149) |
| Staff accounts need two-factor; admin routes rate limited; no default or shared accounts | Met | `payload-totp` on every staff account (D-084). Sign-in, forgotten password, reset and code checks are limited per address and per email, with a lockout after 5 failures (D-081). The first administrator is created on the server (RUNBOOK Section 4); the seed creates no accounts |
| Secure cookie flags | Met | Session cookie `HttpOnly`, `SameSite=Strict`, and `Secure` whenever `NODE_ENV` is production; the two-factor cookie takes the same flags. The token never appears in a response body (`removeTokenFromResponses`) |
| Security headers | Met, one temporary setting | HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; no `X-Powered-By` (`e2e/smoke.spec.ts`). Content Security Policy with nonces, Report-Only until about 22 December (D-149). HSTS is one day on the VPS while it is a preview (Open items) |
| Uploads: type and size checked by content, stored outside the app, never run | Met | Images and documents each have an allow-list of types, checked by the file's own bytes, not its name (`unit/image-signature.spec.ts`, `unit/document-signature.spec.ts`, `e2e-db/document-files.spec.ts`); 25 MB limit; files go to S3-compatible storage (Backblaze B2) in production, never the container (D-013, D-086). Files are served, never executed |
| Forms validated on the server, with spam protection and rate limiting | Partly met (known) | The contact form checks every field on the server, with a hidden trap field and a timed, signed token (D-059, `e2e/contact.spec.ts`). It sends nothing yet: until email is set up it offers the visitor an email link. Its rate limit comes with sending (Open items) |
| ORM or parameterised queries only | Met | The few direct queries use Drizzle's `sql` template, which sends every value as a parameter; no `sql.raw` anywhere outside migrations |
| Escape output; `dangerouslySetInnerHTML` only on sanitised content | Met | Three uses: the theme and splash scripts (fixed strings, D-038, D-129) and structured data, escaped by `serialiseJsonLd` (D-125). Rich text is rendered by Payload's Lexical renderer, not as raw HTML |
| Never log passwords, tokens or personal content; no stack traces for users | Met | Server logs: fixed startup and configuration messages, and CSP reports without query strings or addresses (D-149). Failed sign-ins and code checks are logged to the audit log without passwords or codes. Production builds show no stack traces: Next.js and Payload both hide them |
| No secrets in the repository | Met | gitleaks runs on every pull request; `.env.example` holds placeholders only; the repository is public (D-099) |
| Dependencies audited | Met, alerts triaged | CI fails on high and critical (D-012). The two high alerts are ignored with reasons in `DECISIONS.md`. Open: four moderate and two low through Payload's `ajv` (`fast-uri`), one moderate through Payload's Lexical (`happy-dom`, cookie handling the server never uses), one moderate in `esbuild` (development server only). Each waits for its upstream package; Dependabot proposes fixes |
| Third parties | Met | Pages load nothing from another site until the visitor asks for the map or a video (D-058, D-116). Statistics are self-hosted and cookie-free (D-077). The admin panel no longer sends staff email hashes to Gravatar (D-149) |
| Payments (Phase 3) | Not applicable | No payment code exists (Phase 1) |

## Open items

| Item | When | Where recorded |
|---|---|---|
| Enforce the Content Security Policy after a week of clean reports | about 22 December 2026 | D-149, RUNBOOK Section 8 |
| HSTS back to two years with `includeSubDomains`, once every subdomain serves HTTPS | launch (step 13) | RUNBOOK Section 11 |
| Contact form rate limit, with email sending | when sending is set up (Phase 2 or launch, owner's choice) | D-059 |
| Manual check that the session cookie is `Strict` in the live browser | before launch | STATUS.md, Step 3 follow-ups |
| Moderate dependency alerts (`fast-uri`, `happy-dom`, `esbuild`) | when Payload or Dependabot offers the update | this file |

## How this review was done

- Every Local API call outside migrations and the seed listed and read, with the scope it passes.
- Every custom endpoint, raw query, `dangerouslySetInnerHTML` and `console` call listed and read.
- Upload limits, cookie flags and auth settings read in the collections and plugins.
- `pnpm audit` run; ignored advisories matched to their reasons in `DECISIONS.md`.

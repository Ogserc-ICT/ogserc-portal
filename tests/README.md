# Tests

Three suites, all run by Playwright's test runner (D-006) and all required in CI before a merge.

| Suite | Command | What it needs | What it covers |
|---|---|---|---|
| Unit | `pnpm test:unit` | nothing (no browser, server or database) | pure functions and the assembled Payload config, including the access audit (`config-access.spec.ts`) |
| Public end-to-end | `pnpm test:e2e` | the app with its migrated content | every public page at 360px and desktop, with axe (WCAG 2.1 AA) |
| Database end-to-end | `pnpm test:e2e:db` | `TEST_DATABASE_URL`, which it empties first | sign-in, roles, uploads, drafts, publishing, rate limits, the audit log |

CI runs the production build; locally the end-to-end suites use a dev server (see `docs/RUNBOOK.md`).

## Critical flows (Step 12)

Each flow has a journey test that clicks through it as a person does, and detailed tests of the rules
behind each step.

| Flow | Journey | Rules and details |
|---|---|---|
| Finding and downloading a document | `e2e/journeys.spec.ts`: menu, category, document, PDF | `e2e/documents.spec.ts`, `e2e/regulatory-instruments.spec.ts` (filters, list search), `e2e-db/document-pages.spec.ts`, `e2e-db/document-files.spec.ts` (uploads: type and content checks) |
| Checking a licence | `e2e/journeys.spec.ts`: Licences, register, verification | `e2e/licences.spec.ts`, `e2e-db/content-collections.spec.ts` (licencees: published records only) |
| The tariff lookup | `e2e/journeys.spec.ts`: menu, Energy Caps | `e2e/energy-caps.spec.ts`, `e2e-db/energy-caps.spec.ts` (rate in force on a date; never a draft) |
| The contact form | `e2e/journeys.spec.ts`: Contact Us, form, errors | `e2e/contact.spec.ts`: server-side checks, the hidden trap field and the timed token (spam checks), no JavaScript. `e2e-db/contact-email.spec.ts` and `unit/contact-email.spec.ts`: sending through Microsoft Graph (a stand-in), failures, hourly limits (D-156) |
| Search | `e2e/journeys.spec.ts`: Search, words, a result | `e2e/search.spec.ts` (including words inside PDFs and the 2-second target), `e2e-db/search-index.spec.ts` (only published words) |
| Staff sign-in with two-factor | `e2e-db/staff-journey.spec.ts`: password and code typed into the admin screens | `e2e-db/two-factor.spec.ts`, `e2e-db/two-factor-reset.spec.ts`, `e2e-db/rate-limits.spec.ts`, `e2e-db/password-policy.spec.ts` |
| Publishing | `e2e-db/staff-journey.spec.ts`: a publisher publishes an editor's draft; the public sees it | `e2e-db/documents.spec.ts`, `e2e-db/content-collections.spec.ts` (each collection: editor drafts, publisher publishes, audit log) |
| Drafts never public (D-049) | | `e2e-db/drafts.spec.ts` (REST, versions, `overrideAccess` from a request), `e2e-db/public-pages.spec.ts` (pages and sitemap), `e2e-db/search-index.spec.ts` (search), `unit/config-access.spec.ts` |
| Security headers and the Content Security Policy (D-149) | | `e2e/smoke.spec.ts`, `e2e/csp.spec.ts`, `unit/csp.spec.ts` |
| Accessibility beyond axe (D-148) | | `e2e/accessibility.spec.ts`; the phone screen-reader check in `docs/accessibility-review.md` |

## Writing tests

- Test data the database suite creates is marked `[Test]`. The suite empties its own database first, and refuses
  any database that could be the normal one.
- Never compare an error's `name` or `constructor.name`; the production build minifies class names (D-051).

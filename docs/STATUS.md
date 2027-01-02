# Project status

Updated 2027-01-02. UI redesign plan: `docs/redesign-plan.md` (D-128). Plan for Step 11: `docs/step-11-plan.md` (PR #106). Step 10: `docs/step-10-plan.md` (PR #105). Plan for Step 6: `docs/step-6-plan.md` (Step 5: `docs/step-5-plan.md`).

## Where things stand
- **Lights on phones too (D-165, branch `feat/lights-on-phones`, 2027-01-02):** no migration. PRs #161 and #162 (footer and
  lights) are merged, deployed and checked live. The owner confirmed the 27 header photographs are OGSERC's own, may be
  published and need no credit: the title band photographs are next, on their own branch.
- **Designer's updates, seasonal lights (D-164, branch `feat/seasonal-lights`, 2027-01-02):** the Christmas lights above the
  header on desktop, on until the owner says otherwise (`SEASONAL_LIGHTS` in `src/lib/season.ts`). No migration. Built on the
  footer branch: merge PR #161 first.
- **Designer's updates, slice 1: Adire footer (D-163, branch `feat/adire-footer`, 2027-01-02):** the faint pattern behind the
  footer. No migration. Next: a photograph for each page's title band (waits for the designer to confirm the source and
  permission of the 27 photographs; bands stay dark in both themes, D-147). No text
  changes in any of them.
- **2027-01-01:** PRs #156 (library updates), #157 (D-162) and #158 (Content Security Policy enforced, D-149) merged, deployed and
  checked live: nothing blocked on ten pages, and the owner checked the admin panel. Restore test passed. Steps 12 and 13 have
  no code left.
- **Launch checklist and long HTTPS rule (D-162, branch `feat/launch-checklist`, 2027-01-01):** `docs/launch-checklist.md` maps
  every SRS Section 14 criterion to its evidence; HSTS goes from one day to two years for each address. No migration;
  restart Caddy after the deploy. Live checks found no tariffs and no FAQs published: OGSERC to supply.
- **Phone header and hero (D-160, PR #155, `5b0c85e`, 2026-12-31):** merged, deployed and checked live 2027-01-01. The Menu button stays inside the header
  pill, and headlines over 50 characters are smaller on phones so the hero is shorter. The slide cards show from 1024px only; phones have a
  row of short bars instead (D-161). No migration.
- **"Show this slide longer" (D-158, branch `feat/longer-hero-slide`, 2026-12-29):** a tick box on each homepage slide keeps
  it up for 15 seconds instead of 6. Schema migration: back up first. PR #151 merged and deployed. The
  enforcement notice slide was added in the admin panel on 2026-12-31 and checked live; the owner is to move it to first place.
- **Attached files on notices and news (D-157, branch `fix/notice-news-attachments`, 2026-12-29):** View and Download buttons, a
  notice's PDF open on its page on wide screens, and its details before its text on phones. No migration. After the deploy,
  staff attach the PDF to the enforcement notice and remove its manual "Download the notice (PDF)" link.
- **Step 13 slice 3, contact form email (D-156, branch `feat/contact-form-email`, 2026-12-27):** built through Microsoft
  Graph with hourly limits; off until the four settings are on the server. No migration, no new dependency. PR #149 merged and
  deployed. **Live since 2026-12-31:** the mailbox, app and one-mailbox limit are set up, DKIM passes, and a test message
  from `/contact` reached the inbox. Reply
  goes to the visitor. Sending failed on and off because connections to Microsoft are slow from the VPS: fixed in D-159
  (PR #154, merged and deployed 2026-12-31; five of five test messages arrived). Open: renewal reminders for the key and the Microsoft 365 subscription.
- **Shorter photo pages (D-155, branch `feat/photo-page-size`, 2026-12-26):** 20 photos a page, 10 on phones, each with
  page numbers. No migration.
- **Photo categories (D-154):** PR #147 (`eeccd2b`; merge `1e555f1`) merged, deployed and checked live 2026-12-26: All
  Photos and three categories, every photo loads, the viewer opens and closes, no sideways scrolling at 1366 and 360.
- **Step 13 slice 4, monitoring and handover (D-152, branch `feat/step-13-monitoring`):** `deploy/check-alerts.sh`
  (server errors, failed sign-ins and lockouts to a third Healthchecks.io check; owner sets up the check, `.env` line and
  cron, RUNBOOK Section 8); Caddy's "temporarily unavailable" message (restart Caddy after the deploy); incident response
  plan (RUNBOOK 8.1, roles for OGSERC to name); account register brought up to date; spend-limit and domain-security
  checklist (RUNBOOK 9.4) for the owner to tick. Hosting stays on Truehost (D-082, written at last). Owner decisions
  2026-12-17: staging (slice 2) parked; contact form email through Microsoft 365 (slice 3, next).
- **Step 13 slice 1, launch clean-up (D-151, branch `feat/step-13-launch-cleanup`):** Mandate information pages
  (Whistleblowing, Petitions, Hearings & Dispute Resolution) from Pages, "being prepared" until OGSERC's text is
  published; homepage slides 2 and 3 lead to Energy Caps and Regulatory Instruments (data migration: back up first);
  `/design-system` deleted; `/.well-known/security.txt`; the sitemap walk fails on placeholder text. Plan: `docs/step-13-plan.md`
  (PR #141); staging is on demand (owner, 2026-12-17). #141 and #142 merged and deployed 2026-12-17; checked live (18 passed).
  The live placeholder check found the Consumer Complaint page's "[OGSERC to supply: general advice on electrical safety
  ...]" line: OGSERC to supply the text, staff replace it in Pages > consumer-complaint.
- **Stakeholders meeting notice (D-111, branch `content/stakeholder-meeting`, 2026-12-08):** notices can show a meeting's
  date, time and venue and flyers; the 16 December 2026 meeting notice and a homepage slide come in by migration (two schema/content
  migrations: back up first; a third updates the consultation's old "30 November" items to 7 December). Venue and time
  confirmed by the owner. Deployed and checked live 2026-12-08 (PR #95). Latest updates item: branch
  `content/meeting-latest-update`, which also holds the meeting slide alone on the homepage until the meeting (D-112;
  three migrations). **Meeting held (D-150, branch `content/meeting-held`, 2026-12-17):** a data migration lifts the
  hold, removes the meeting slide (the three photo slides rotate again) and words the notice, its Latest updates item and
  the consultation's update in the past tense. No new dates or outcomes: OGSERC has not supplied any.
- **Steps 1, 2 and 2b** are merged. The live preview at `https://ogserc.org.ng` runs on OGSERC's VPS (D-054), with
  real content added through `content/*` branches since 2026-10-29, Umami statistics (D-077), search engine indexing (D-078),
  a server log report with disk and backup alerts (D-079) and encrypted off-server backups to Backblaze B2 (D-080; first copy
  and restore test passed 2026-11-19).
- **Step 3's security work is merged and deployed** (2026-11-20, `0db390f`): roles, password policy and breach check (D-053),
  rate limits (D-081), audit log (D-083), two-factor sign-in with an administrator reset and an emergency command (D-084).
  On the VPS all six migrations ran, the startup check passed, the audit clean-up cron is installed and dry-run clean, and the
  restore test passed with the full site database (15 tables, 6 migrations).
- **`/admin` is open** (2026-11-23, D-087): both administrators (the owner and a second administrator) signed in through the
  one-address window with two-factor sign-in, the window was closed and checked from outside, then the Caddyfile block was
  removed (PR #64, deployed and checked from outside: `/admin` 200).
- **Step 3 plan commit 3 (password policy) is complete:** PRs #51 and #53 (breach check, fail-open) merged.
- **Step 3 plan commit 4 (rate limiting, D-081):** PR #54 merged.
- **Step 3 plan commit 5 (audit log, D-083):** PR #55 merged.
- **Step 3 plan commit 6 (two-factor sign-in, D-084):** part A merged (PR #56); part B (administrator reset, emergency command) on branch `feat/step-3-two-factor-reset`, PR #57.

## Still to check on the live admin
- The server needs outbound HTTPS to `api.pwnedpasswords.com` for the breach check (D-053); if blocked it is skipped with a
  warning in the app log.

## Step 3 follow-ups
- Step 3's plan commits are all merged: no email (D-085, PR #59), two-factor reset (PR #57), and the auth tests
  (`tests/e2e-db/two-factor*.spec.ts`, `password-policy.spec.ts`). Still worth a manual look: Strict cookies with
  two-factor sign-in in a real browser (D-052).

## Waiting on the owner
- How the admin panel shows the last-administrator 409 (for example demoting the last administrator from the edit screen): not
  yet seen.
- Payload upgrade to 3.97.0 (D-153) on branch `chore/payload-upgrade`, replacing Dependabot PR #63 (close #63 once it
  merges). Watch lists re-checked; undici override removed; new legacy-password-hash test.
- `docs/source/OGSERC_Customer_Service_Standards_and_Protection_Regulation_2026.docx` stays untracked (a draft regulation; D-101).
- The development database (Neon dev branch) is four Step 6 migrations behind (`20261128_154308` to `20261128_222100`), so
  local document pages fail with "column documents.version does not exist". Run `pnpm migrate` locally after checking the
  local `.env` storage settings point at the development bucket (the migrations upload files).
- The consultation paper PDF still prints the old dates (comments 7 December, hearing 16 December are correct).
- Contact form email: the sending mailbox and app registration (RUNBOOK 9.5). DKIM records are published (checked
  2026-12-27); confirm signing is on with a test email to Gmail (RUNBOOK 9.4).
- `.env.example` needs the four `GRAPH_*`/`EMAIL_FROM` lines (owner to add).
- OGSERC to confirm: the slide 2 and 3 headlines, the contact page introduction and department descriptions, the weekend
  closure, and the sitemap wording change (D-061) at sign-off.

## Waiting on Truehost / OGSERC
- **Truehost: VM CPU type "host" or "x86-64-v2"** (ticket open). Then `grep -cw sse4_2 /proc/cpuinfo` > 0: remove
  `IMAGE_PROCESSING=off` from the VPS `.env`, redeploy, and follow D-056's undo list (RUNBOOK Section 11).
- PDF size limit (25 MB ceiling until then); audit-log IP retention (NFR-SEC-19); homepage review; real content.
- Photo licences; permission for the Ogun State crest; confirmation that OGSERC owns the logo; legal advice on
  hosting personal data outside Nigeria, before Phase 2.

## Notes
- Never compare an error's `name` or class (CLAUDE.md, D-051). The login reply is decided by endpoint and status (D-052).
- The server checks the database at startup (D-051), so any CI job that starts the production server needs a database.
- Database tests run in CI on a throwaway Postgres; locally they use the hosted test database, whose connection drops at times
  (`ENOTFOUND`, `ECONNRESET`). Re-run. `pnpm test:e2e:db --project=first-user --project=<name> --no-deps` runs one project.
- Locally, `pnpm test:unit` with its default `line` reporter sometimes prints nothing when piped, though it exits 0. Count
  results with `--reporter=list` (CI uses `list`).
- A Payload CLI command that exits quickly and silently did not run (D-047, D-051). Use `pnpm migrate`, never `pnpm payload migrate`.
- Server commands: the owner runs them over SSH and pastes the output; give one labelled block at a time.

## Step 4 notes
- Slice 1 (foundation, D-090): `contentCollection()`, `slugField()`, `document-files`, content audit entries, scheduled
  publishing through `deploy/run-jobs.sh` and `JOBS_RUN_SECRET`. PR #66 merged and deployed 2026-11-23.
- Slice 2 (Documents, D-091): one collection for the eleven Regulatory Instruments categories. PR #67 merged and deployed
  2026-11-23; the `deploy/run-jobs.sh` cron job is installed and printed `jobs ok`.
- Slice 3 (News, Announcements, Events, Tenders, D-092). PR #68 merged and deployed 2026-11-23.
- Slice 4 (Reports, FAQs, Pages, Galleries, site settings, D-093). PR #69 merged and deployed 2026-11-23. The homepage
  switch moved to slice 5.
- Slice 5a (`pnpm seed`, D-094): PR #70 merged. The development database is seeded (40 sample items).
- Admin import map fix (D-095): PR #71; CI now checks the types and import map are current.
- Slice 5b (D-096): real content into the CMS by a data migration; pages read the CMS; `placeholder-content.ts` deleted.
- Owner decisions (D-089): drafts with autosave on every content collection, so work resumes after a sign-out; uploaded
  files (images and documents) stay public, and the staff guide says not to upload anything confidential.
- Hide admin controls that return 403 for editors (e.g. Publish on published documents).
- Add one real HTTP test of the draft rules on a real content collection.
- Watch the drafts test's second `payload run` in CI (time, silent exits: D-047).
- The S3 storage adapter (D-013) could use the same Backblaze account as the off-server backups (D-080), with its own bucket and key.

## Step 5 notes
- Slice 1 (About OGSERC global, D-098): PR #75 merged, deployed and checked live 2026-11-26.
- Slice 2 (Privacy Policy and Terms of Service from Pages, D-100): PR #77 (`4fde606`, fix `ee2a70a`) merged as `c1aec15`,
  deployed and checked live 2026-11-27.
- Slice 3 (Consumer Complaint, D-101): branch `feat/step-5-consumer-complaint`. The text summarises OGSERC's **draft**
  Customer Service Standards and Protection Regulations, 2026, and goes in **unpublished**; `/consumer-complaint` shows
  "This section is being prepared" until a publisher publishes it.
- Waiting on OGSERC: approval of the Regulations (then check the page against them and publish), the general safety advice
  line, and the draft's inconsistencies listed in D-101.

## Step 6 notes
- Step 5 is complete: slice 3 (Consumer Complaint, D-101) PR #78 merged as `19385a3`, deployed and checked live 2026-11-28
  ("being prepared" until OGSERC approves the regulation).
- Plan approved 2026-11-28 (empty categories say "No documents have been published in this category yet").
- Slice 1 (the four documents into the CMS, D-102): PR #79 merged as `1d87527`, deployed and checked live 2026-11-28
  (pages, PDFs, old addresses redirecting, Downloads, sitemap, consultation dates 7 and 16 December). The consultation
  paper PDF still prints the old dates.
- Slice 2 (registration forms and the guide into the CMS, D-103): PR #81 merged as `ef51093`, deployed and checked live
  2026-12-01 (eleven forms, Word downloads, old `.docx` addresses 308, guide, Downloads).
- CI fix: a critical advisory for cross-spawn (via eslint) failed every audit; PR #83 forces 7.1.2 (D-012), merged as `11e31ae`.
  Dependabot PR #82 (minor-and-patch) merged as `05f8e0d`.
- Slice 3 (every category page and the overview with filters, D-104): PR #85 merged as `0348913` (after the audit fix,
  PR #86: ws and dompurify overrides, D-012), deployed and checked live 2026-12-06 (overview, filters, ignored values, 404s,
  all eleven menu entries, sitemap).
- Slice 4 (status notices, links both ways, consultation open/closed, D-105): PR #87 merged, deployed and checked live
  2026-12-06. Step 6 is complete. CP/2026/001 shows "Closed for comments" from 8 December 2026.
- Dependabot: #84 (Next.js 16.5.0, minor and patch) merged and deployed 2026-12-07; #76 (docs) merged; #73 closed.

## Step 7 notes
- Plan approved 2026-12-07 (`docs/step-7-plan.md`): Licencees collection now with the basics; an optional monthly energy
  cap per rate; schedules record their basis (transitional under Order 002, or an OGSERC tariff order). No real figures:
  the live page says "No tariffs have been published yet" until OGSERC supplies signed-off rates (SRS Section 15 item 5).
- Slice 1 (tariff data in the CMS, D-106): PR #88 merged, deployed 2026-12-07: the migration ran at startup, the startup
  check passed, the three collections answer with no items. The older data migrations now run with document locking off, so
  a fresh database builds again. PR #89 (Next.js 16.5's block in `AGENTS.md`) green.
- Slice 2 (the Energy Caps page, D-107): PR #91 merged, deployed and checked live 2026-12-07 ("No tariffs have been
  published yet", documents list, bad lookup values ignored). Step 7's code is complete; real tariffs wait on OGSERC.
  PR #89 (`AGENTS.md`) merged.

## Step 8 notes
- Plan approved 2026-12-07 (`docs/step-8-plan.md`): one register for licences, permits and registrations; Registration
  first on the Licensing & Registration page; licence categories start with "Registration" only.
- Slice 1 (licencee records, D-108): PR #92 (`aa4bbff`) merged, deployed and checked live 2026-12-07: the three step 8
  migrations ran, `/registered-operators` shows VERGE POWER LIMITED from the CMS, one published licence category.
- Slice 2 (register, profiles, verification, D-109): PR #93 (`47591fd`, `5408504`; merge `e464ea5`) merged, deployed and
  checked live 2026-12-07: `/licences`, VERGE's profile, verification "Valid" in any letter case, no match, sitemap, utility
  and footer links.
- Slice 3 (Licensing & Registration page, D-110): PR #94 (`cf43f6b`, merge `e2cb46b`) merged, deployed and checked
  live 2026-12-08: Registration with the guide's words and three links, its own address, unknown category 404, sitemap.
  **Step 8 complete.** OGSERC to supply: Registration's requirements checklist, the licence categories and their details,
  optionally the page's introduction (Pages entry `licensing-and-registration`).

## Step 9 notes
- Plan approved 2026-12-08 (`docs/step-9-plan.md`): gallery videos load only on play, in privacy mode; Tariff & Metering
  Information, Consumer Education and Useful Links become CMS text pages (slice 5).
- Slice 1 (Tenders, D-113): PR #97 (`8b90e3e`, `71e0b62`; merge `f19b3c9`) merged, deployed and checked live 2026-12-08:
  "There are no open tenders at the moment", unknown tender 404, menu link, no homepage section.
- Christmas hat on the header logo (D-114, owner's request): PR #98, shows 1 December to 6 January by itself.
- Slice 2 (Events, D-115): PR #99 (`faf1039`; merge `03bb375`) merged, deployed and checked live 2026-12-08: "There are
  no upcoming events at the moment", unknown event 404, no homepage Events or Tenders section. The hat (PR #98) shows on the
  live header at 360px and desktop.
- Slice 3 (Photos & Videos, D-116): PR #101 (`42e67ac`; merge `2c89260`) merged, deployed and checked live 2026-12-08: "No photos or
  videos have been published yet", unknown gallery 404, menu link, sitemap. Photos use the news photo viewer (D-069).
- Slice 4 (Reports & Publications and Statistics, D-117): PR #102 (`7929372`; merge `d5ac76e`) merged, deployed and
  checked live 2026-12-08: both pages' empty text, unknown report 404, Resources menu links, sitemap.
- Slice 5 (Tariff & Metering Information, Consumer Education, Useful Links, D-118): PR #103 merged, deployed and checked
  live 2026-12-08: all three "being prepared", noindex, not in the sitemap; menu links; other `/resources/` addresses 404.
  Each is a Pages entry (`tariff-and-metering`, `consumer-education`, `useful-links`). OGSERC to supply the words.
  **Step 9 complete.**
- Footer fix (branch `fix/footer-news-link`): the footer's "News & Updates" link went to "being prepared" although News
  has been live since D-068; it now opens `/media-center/news`. PR #104 merged and deployed 2026-12-08.

## Step 10 notes
- Plan approved 2026-12-09 (`docs/step-10-plan.md`, PR #105) with the recommended answer to all four questions: PDF text
  with `unpdf` (scans flagged, no OCR), "Did you mean …?" from Postgres (no `pg_trgm`), `/faqs` first, and the utility
  bar's Search link opening `/search` plus a homepage search box.
- Slice 1 (FAQs page, D-119): PR #107 merged with the plan (#105), deployed and checked live 2026-12-09 (`/faqs` empty
  text, three links on the homepage, sitemap).
- Slice 2 (search index, D-120): PR #108 merged, backed up, deployed and checked live 2026-12-09: both migrations ran,
  the rebuild job filled the index (instrument 10, licencee 1, news 7, notice 6, page 5) and removed itself.
  Earlier notes on the slice: **two migrations, back up before deploying.**
  `20261124_103352_search_index` (the table, dated before the first data migration, D-103 rule) and
  `20261209_085200_queue_search_rebuild` (queues the job that fills it; `deploy/run-jobs.sh` runs it within 5 minutes).
  Nothing visible changes for visitors until slice 3. Locally the full unit run hung once in `media-storage.spec.ts`,
  which passed alone; CI runs everything.
- Slice 3 (search page, D-121): PR #109 merged, deployed and checked live 2026-12-09 ("consultation" 6 results in 3
  groups, "consultaton" offers "Did you mean consultation", about 0.3 seconds on the server).
- Homepage search box removed at the owner's request (2026-12-09, D-121 amended): PR #110, branch
  `fix/remove-homepage-search`, CI green. No migration. The utility bar's Search link stays.
- Slice 4 (PDF text, D-122): branch `feat/step-10-pdf-text`. **Two migrations, back up before deploying:**
  `20261124_103353_document_file_text` (columns, dated before the first data migration, D-103 rule) and
  `20261209_160000_queue_file_text` (queues the job that reads the PDFs already uploaded). New dependency `unpdf` 3.0.0
  (approved). Orders 001 and 002 are scans and will show "No text: scanned" in Document files: ask OGSERC for text PDFs.
- Slice 4 merged (#111, with #110), backed up and deployed 2026-12-09: both migrations ran. The first PDF text job read only
  10 of 15 files; a second run read the rest (CP and draft Order: text; Orders 001 and 002: scanned; forms: not a PDF).
  `/search?q=waterfall` finds the consultation paper.
- Fix (D-123, branch `fix/trusted-queries-uncapped`): the API page-size cap also capped jobs started by `run-jobs.sh`, so
  the search index had only 10 of the 15 published documents. PR #112 merged and deployed 2026-12-10; the index rebuild
  was queued and the index shows 15 instruments. **Step 10 complete.**
- PR #100 (complaints plan) used D-121, which slice 3 took: renumber it to D-124 or later before merging.

## Step 11 notes
- Plan approved 2026-12-10 (`docs/step-11-plan.md`, PR #106) with the recommended answers: performance measured by hand
  with PageSpeed Insights (no new dependency); Search Console and Bing at launch (step 13). `docs/step-12-plan.md` in the
  same PR is still a draft, to be proposed after Step 11. #106 merged 2026-12-10.
- Slice 1 (font fallback, D-124): PR #113 merged, deployed and checked live 2026-12-10 (the live stylesheet has the Arial and
  Roboto fallback faces). CSS only. CI on Linux prints `[font-fallback]` with the measured widths.
- Slice 2 (structured data, D-125): PR #114 merged and deployed 2026-12-10. Live check: the Schema Markup Validator found
  GovernmentOrganization (home), NewsArticle and BreadcrumbList (NERC story), DigitalDocument and BreadcrumbList (Order 002),
  no errors or warnings. Google's Rich Results Test needs a browser: the owner can run it (no events published yet).
- Slice 3 (link-preview images, D-126): branch `feat/step-11-social-images`. No migration. Stories, notices (first flyer),
  galleries and reports preview with their own image; events keep the site image (no image field). PR #115 merged, deployed and checked live 2026-12-10 (meeting notice previews with its poster).
- Slice 4 (performance, D-127): branch `feat/step-11-performance`. No migration. Lighthouse baseline in D-127 (PageSpeed's API needs
  a key, so Lighthouse via `npx` as in D-041). Small brand images in the header (about 268 KB less per page) and a day's cache
  for CMS images. Photo pages stay slow until the server can resize photos (D-056). Re-measure after deploying.

## UI redesign notes (D-128 to D-133)
- The owner approved rebuilding the site's look from the designer's Figma file on 2026-12-10, before Step 11 slice 5,
  in the slices of `docs/redesign-plan.md`. Owner's choices: phones from "Mobile · Bold Energy", desktop from "Archive ·
  Directions A and C" (homepage: "Bold home (earlier version)" and "Bold home · Light mode"); light and dark themes that
  follow the device, with a switch; Public Sans kept; rounded buttons; complaint and registration screens information only.
- Slice 0 (rules: D-128 to D-133, CLAUDE.md, SRS FR-WEB-02, 08, 10 to 15, FR-LICP-06): PR #117, merged.
- The designer's Santa hat (D-134): PR #118, merged and deployed 2026-12-10. The designer confirmed it is free to use (ASSET-CREDITS).
- Slice 1 (theme roles, theme script and switch, D-135): PR #119 merged and deployed 2026-12-10 (`/design-system`
  shows the Themes section and switch live). Dark mode stays off for visitors (`DARK_THEME_LIVE`) until slice 9.
- Slice 2 (components, D-136): PR #121 merged and deployed 2026-12-11 (checked live: `/design-system` panels, document rows
  with pill buttons, the licence table header). No migration. Pill buttons, cards and panels with the
  design's corner, chips for badges, the design's form fields, a shared table style, breadcrumbs, the document row and a
  note box (`Callout`), all on theme roles; new roles `on-accent`, `error`, `focus`. `/design-system` shows them in both
  themes. These components change on every page when deployed (light values close to today's).
- Slice 3 (header, phone menu, footer, D-137): PR #122 merged and deployed 2026-12-11 (checked live: axe clean at the top
  and scrolled on the homepage, contact and licences pages at 1440 and 390, the header shrinks, the phone menu opens and
  closes, every footer quick link goes to its page). CI's first run failed one axe check (the utility bar over a dark
  banner once scrolled); fixed by giving the bar the page colour.
- Slice 4 (homepage, D-138): PR #123 (`191ca31`, `c404f88`, `b170d8d`; merge `3905cf8`) merged, backed up and deployed
  2026-12-12. The design's light hero with the slide strip and a "Highlighted ending" field, the six service tiles,
  latest updates (one large, two beside, three headlines), notice rows, the contact card and map, and the registration
  deadline notice (Site settings > Registration deadline; off until staff switch it on). A page loading bar on every
  page (the owner's slow-network report). CI found a 5px overflow at 320px on Linux (fixed) and a back-to-top axe check
  landing mid-crossfade with the new 6-second interval (the test now pauses the slideshow).
- Owner's homepage review (D-139): PR #124 (`e4154ec`, `6b90ef0`; merge `1e2c27e`) merged, backed up and deployed
  2026-12-12; the owner says the homepage is clean. **Two migrations.** The crest has
  no white square; quick-service cards line up on phones; flyers in Latest updates are shown whole (new Media checkbox
  "Show the whole image"), photographs still fill their frames. OGSERC's review of the homepage still to come.
- Slice 5 (document pages, D-140): PR #125 (`8547853`; merge `a014e8c`) merged, deployed and checked live 2026-12-13
  (axe clean and no sideways scrolling at 1440 and 360 on ten pages). No migration. The light page band on every inner
  page, the list template (search box, chips, document rows, help card) and the document page (details card, download
  button, summary, related documents) in both themes. Key points and the "Need to register?" box are not built (they
  need CMS fields; owner, 2026-12-13).
- Small band photograph (D-141): branch `perf/small-band-photo`. No migration. The band's photograph drops from 324 KB
  to 69 KB on every inner page (the VPS serves images unresized, D-056).
- D-141 merged and deployed (PR #126, `3bcc5a1`), checked live: inner pages load the 69 KB band photograph.
- Redesign slice 6, About and Licensing (D-142): branch `feat/redesign-about-licensing`. No migration. The About pages,
  Licensing & Registration with the operator registration guide (plain links, `?activity=`), the licence register,
  verification, profiles and registered operators, in both themes. The About cards are the CMS's "What we do" items, and
  the pack shows the notice's accounts with no fee split (owner, 2026-12-13).
- D-142 merged and deployed (PR #127, `6c29262`), checked live: axe clean and no sideways scrolling at 1440 and 360 on
  12 pages; the registration guide lists 11 activities and the REG-01C pack downloads its Word form.
- Redesign slice 7, Media Center and Resources (D-143): branch `feat/redesign-media-resources`. No migration. Section
  menus on every Media Center and Resources page, News and Notices kept as cards (owner, 2026-12-13), theme roles.
- D-143 merged and deployed (PR #128, `a5dded9`), checked live: axe clean and no sideways scrolling at 1440 and 360 on
  12 pages; the side menus mark the current page; CMS headings are readable in dark mode.
- Redesign slice 8, everything else (D-144): branch `feat/redesign-remaining`. No migration. Our own 404 page (search box
  and links, inside the header and footer), Contact with the details beside its seven-field form, Consumer Complaint kept
  as an information page (the frame's form is Phase 2), legal, search, FAQs and "being prepared" on the theme roles
  (owner, 2026-12-13).
- D-144 merged and deployed (PR #129, `46fe53f`), checked live 2026-12-14: axe clean and no sideways scrolling at 1440 and
  360 on 9 pages including two 404s; unknown addresses return 404 with `noindex`; Contact's order on phones as chosen.
- Redesign slice 9, motion and dark mode (D-145): branch `feat/redesign-motion`. No migration. The scroll reveal on every
  page, the hero rising on load without a fade, the Motion spec's hover effects, and dark mode on (following the device,
  with the switch in the header and phone menu). Owner's choices 2026-12-14.
- The Figma MCP server is connected in Claude Code at user scope (owner signed in). Figma exports stay outside the repo.
- PR #100 (guest complaint form) names its decision D-121, which `main` has since used for the search page: it needs a new
  number before it merges.

- D-145 merged and deployed (PR #130, `2245815`), checked live 2026-12-14: dark axe-clean on 15 pages at 360px, the
  reveal and hero work; owner's PageSpeed (mobile) homepage 94 / LCP 2.6 s, About 99 / 1.8 s, News 99 / 2.1 s.
- D-146 (branch `fix/dark-body-and-numbers`, no migration): dark by default for everyone, the switch just before Menu,
  Quick services stacked on phones, three equal Latest updates cards with 16:9 frames, and the white body under dark
  pages fixed (owner, 2026-12-14).
- D-146 merged and deployed (PR #131, `a9f29a2`), checked live 2026-12-14: axe clean and no sideways scrolling on 9
  pages at 1440 and 360px in dark (the default) and saved light; a light device still gets dark; the switch sits just
  before Menu and not in the phone menu; a saved light holds on the 404 page; no overflow at 320px.
- D-147 (branch `feat/dark-hero-bands`, no migration): in light, the header, the homepage hero and every title band
  stay dark (owner, 2026-12-14); plain CSS moved to the `--theme-*` variables so scoped themes work.
- D-147 merged and deployed (PR #132, `8c506c3`), checked live 2026-12-14: 10 pages in light and dark at 1440 and
  360px axe clean with no sideways scrolling; header, hero and band veils dark in light; the splash dark with one logo
  request.
- Step 11 slice 5, accessibility pass (D-148): the header fits phones set to larger text, long words wrap, the 404
  keeps its title; new `tests/e2e/accessibility.spec.ts`. Merged and deployed (PR #134, `977d80c`), checked live
  2026-12-15: the accessibility spec run against the live site, 115 passed at 360px and desktop; axe clean on 8 pages;
  no sideways scrolling at 24px text on a phone. Owner's screen-reader check (Pixel 7, TalkBack): all 7 steps pass,
  recorded in `docs/accessibility-review.md`. **Step 11 is complete.**

- Step 12 slice 1, Content Security Policy (D-149, owner approved Report-Only and our own endpoint, 2026-12-15):
  merged and deployed (PR #136, `a26306d`), checked live 2026-12-15: the policy header on pages and the admin, a new nonce per
  request, `tests/e2e/csp.spec.ts` run against the live site (46 passed, no violations, Umami's script carries the
  nonce and reports), and a deliberate probe violation reported by a real Chrome. No migration. Every page and the admin get a nonce policy as Report-Only;
  browsers report to `/api/csp-report`, which logs `[csp-report]` lines (RUNBOOK Section 8). The admin's Gravatar
  pictures replaced by Payload's default avatar. New `tests/unit/csp.spec.ts`, `tests/e2e/csp.spec.ts`.

- Step 12 slice 2, critical-flow tests: branch `test/step-12-critical-flows`. `tests/README.md` maps each critical flow
  to its tests; new `tests/e2e/journeys.spec.ts` (five visitor journeys by clicking from the homepage, phone and
  desktop; passed against the live site) and `tests/e2e-db/staff-journey.spec.ts` (a publisher signs in with a code in
  the admin screens and publishes an editor's draft). Contact form rate limit: still deferred with sending (D-059).
- Step 12 slice 3, security review: branch `docs/step-12-security-review`. `docs/security-review.md` checks every
  CLAUDE.md security rule against the code: all met or a known, scheduled gap (CSP enforcement ~22 Dec, HSTS at launch,
  contact rate limit with sending, the Strict-cookie manual check, moderate dependency alerts upstream).
- Step 12 slice 4, README and RUNBOOK: branch `docs/step-12-readme-runbook`. README: hosting, docs index, CI and
  branch protection as they are now, themes, project structure. RUNBOOK: Section 1 lists every VPS setting; Turnstile
  marked unused (D-059) and dropped from `.env.example`; the Vercel placeholder replaced; Section 11 has the CSP items.
  With slices 1 to 3 this completes Step 12, apart from enforcing the CSP (~22 Dec).

## Exact next step
No code is waiting. `docs/launch-checklist.md` lists what is left: OGSERC's content (energy caps, FAQs, three "Coming soon" pages,
the Consumer Complaint text), permissions and sign-off, and the owner's account checks (RUNBOOK Section 9.4). When the content is in,
repeat the live checks (links, placeholder text, axe, PageSpeed) and date the checklist.

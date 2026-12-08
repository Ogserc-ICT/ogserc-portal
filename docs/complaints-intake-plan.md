# Online complaint submission to the CCU (Phase 2, one feature)

Approved by the owner on 2026-12-08, with changes (below). Decision: D-116. This is the only Phase 2 feature approved;
user accounts, complaint tracking, petitions, payments, the provider portal and the rest of Phase 2 and 3 stay out of
scope (CLAUDE.md "Current scope").

Requirements: SRS 8.2 (Complaint management, steps 1 to 6; step 7 "Track status" is not part of this work), 8.3
(Notifications, email only, later slice), FR-CON-01/02 (the Consumer Complaint page and its escalation steps, D-101),
NFR-SEC-12 and NFR-SEC-20, CLAUDE.md "Security and data rules".

## Owner's answers and changes (2026-12-08)
1. The CCU project is the CCU's complaints app, a separate private repository (CCU staff's complaints register; Next.js, Drizzle, Postgres).
2. The visitor gets a **web submission number** on screen at once; the CCU's **Schedule 2 reference** follows by email
   once a CCU officer logs the complaint. **OGSERC must confirm this meets the Regulations** (D-116).
3. Email sending is undecided (D-059). The sender is chosen by environment settings so it can be swapped; the
   confirmation email waits for D-059. Until then the confirmation page tells the visitor to save their number.
4. The form's switch stays **off** until OGSERC approves the Regulations **and** legal advice on hosting the data
   outside Nigeria arrives, covering the CCU database **and the private bucket's location**. Building goes ahead now.
5. The CCU app may add `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner`. **Two-factor sign-in on the CCU app is
   required before launch.**
- **Received time:** the CCU complaint's received time is the portal's **submission time**, not the triage time, so
  legal deadlines and compensation run from when the consumer complained. Tested.
- **Stuck delivery alert after about 1 hour**, not only at the end of the retry window.

## What the CCU app has today (read 2026-12-08)
- One `complaints` row per complaint; required: licensee, channel, **officer**, **category**, complainant name,
  description, received time. Channel `O` is "Online portal/app".
- Reference codes are issued by the CCU on save: `OGS-YYMM-LLL-C-NNNNNN-K` (Second Schedule), using a per-licensee monthly
  counter. The portal cannot issue them.
- Six distribution licensees with three-letter codes; eleven categories with time limits; statuses Open, Acknowledged,
  Referred to licensee, Under investigation, Awaiting customer, Resolved, Escalated, Closed, Withdrawn.
- No API, no file attachments, no field for "already complained to the company", no two-factor sign-in.

## How it works
- **Authenticated API, not a shared database.** The two apps keep their own databases and migrations; the public-facing
  portal holds no credentials for the CCU database; the CCU checks everything it receives.
- **Portal:** the form saves the submission to an **outbox** and shows the web submission number. A Payload job (run by
  `deploy/run-jobs.sh` every 5 minutes) delivers it to the CCU with retries and back-off for up to 7 days.
- **Request:** `POST` to `CCU_INTAKE_URL` with an HMAC-SHA256 signature over the timestamp and body using
  `CCU_INTAKE_SECRET` (Node's `crypto`, no new library). The CCU refuses a bad signature or a timestamp more than
  5 minutes off. The **idempotency key** is the submission's id; the CCU stores it with a unique constraint, so a retry
  returns the first result and never makes a second complaint.
- **CCU:** a `web_submissions` inbox. An officer opens a submission, assigns an officer, confirms or sets the category,
  and saves it as a complaint with channel `O` and **received time = the portal's submission time**; the CCU issues the
  Schedule 2 reference then.
- **Alert:** if any submission is still undelivered about **1 hour** after it was made, the job marks a check in the existing alert
  service as failed (as the disk and backup alerts do, D-079), with counts only, never content. RUNBOOK gets the procedure.
- **After delivery:** the portal deletes the personal details and file references from its copy, keeping only the
  number, the times and the CCU's id.

## Data in the portal
- **Complaint Form settings** (a CMS global, editable by staff): the electricity companies (label and CCU licensee code),
  the "What is it about?" choices (plain-language label and CCU category code, plus "Not sure"), the guide text for the
  description, the consent wording, the "what happens next" text (wording and timelines marked "[OGSERC to confirm]"),
  and the **on/off switch, off by default**.
- **Complaint Outbox** (a Payload collection): no read, update or delete access for anyone through the admin panel or
  REST, staff included; written only by the form's server action and the delivery job (trusted server code). Added to
  the access audit (`tests/unit/config-access.spec.ts`, D-049).
- **Form fields:** full name, phone (required), email (optional, recommended), company, "already complained?" Yes/No with
  their reference if Yes (the escalation steps from the Consumer Complaint page shown beside it), account or meter number
  (optional, "Find it on your bill", no format check until OGSERC confirms the formats), topic (optional), description
  (required, the main field), up to 3 files, consent.

## Files
- PDF, JPG or PNG only; at most 3 files of 5 MB each; the type is checked from the file's content (the existing
  signature checks in `src/lib/uploads/`), not its name; stored under random names.
- A **separate private bucket**, never the public Media storage (D-089). The portal's key can only upload; the CCU app
  holds a **read-only** key and opens files for signed-in staff through short-lived signed links.

## Security
- Server-side validation of every field; the contact form's honeypot and timing token; rate limits per address and an
  overall cap per hour, using the D-081 limiter.
- No complaint content, contact details or file contents in any log or error report (NFR-SEC-20).
- Public visitors can only create; nothing is readable from outside. Secrets only in environment variables.
- The CLAUDE.md pre-commit security checklist is run and its result stated on every slice that touches forms, uploads or
  access control. NFR-SEC-12's security review before launch.

## Slices (branch `feat/complaints-intake` for slice 1; one branch and pull request each)
1. **Docs and scope change** (this plan, D-116, CLAUDE.md, SRS, RUNBOOK Section 11, STATUS). No code.
2. **Form settings, form and confirmation page**, behind the switch (off: `/consumer-complaint/submit` shows "This
   section is being prepared"). Outbox collection, validation, spam protection, rate limits, submission number.
3. **Private uploads.**
4. **Delivery:** the outbox job, signing, retries, the 1-hour alert, deleting delivered personal data. In the CCU
   repository, its own pull request: the signed endpoint, the `web_submissions` inbox, triage into a complaint with the
   portal's received time, signed file links, and two-factor sign-in.
5. **Confirmation email**, once D-059 decides the sender (sender chosen by environment settings).
6. **RUNBOOK operations** (private bucket, secrets, stuck deliveries) and `.env.example` complete, if not already done in
   the slices above.

`.env.example` and the RUNBOOK's operational sections change in the slice that first uses each setting, so the
documentation never lists a setting the code does not read.

## Tests
- Playwright with axe at 360px and 1280px: the form, validation errors, upload limits (a renamed executable, a 6 MB
  file, a fourth file), the confirmation page, the switch off.
- Database tests: the public and staff get no access to the outbox; submissions never appear in search or the sitemap;
  delivery to a fake CCU server that is down and then comes back delivers exactly once; personal data is deleted after
  delivery; the alert fires for a submission undelivered after 1 hour.
- Unit tests: signing and its time window, validation, the submission number's check character.
- In the CCU repository: a bad signature or old timestamp is refused; the same idempotency key twice makes one
  submission; a complaint made from a submission keeps the portal's received time, so its deadlines run from then.

## Before the switch goes on (RUNBOOK Section 11)
- OGSERC approves the Customer Service Standards and Protection Regulations (and confirms the submission number approach,
  the timelines and the consent wording).
- Legal advice on hosting personal data outside Nigeria, covering the CCU database and the private bucket.
- Two-factor sign-in on the CCU app.
- The Privacy Policy covers complaint data (what is collected, who sees it, how long it is kept).
- NFR-SEC-12 security review of the form, uploads, delivery and the CCU endpoint.

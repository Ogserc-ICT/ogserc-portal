# Launch checklist (Phase 1)

Each acceptance criterion in SRS Section 14, what shows it is met, and what is still open. For OGSERC's sign-off.
Checked against the live site and the repository on **1 January 2027**. Update the date whenever a line changes.

**Result today:** the software is built, apart from enforcing the Content Security Policy. What remains is mostly
OGSERC's content, permissions and approvals.

| # | Criterion | State | Evidence, or what is missing |
|---|---|---|---|
| 1 | Every Phase 1 page exists, with approved content | **Open: OGSERC** | All 64 sitemap pages open and no link is broken (31 December 2026). Content still missing: see "Content OGSERC needs to supply" |
| 2 | Staff can add, edit, publish and unpublish each content type | Met | `tests/e2e-db/content-collections.spec.ts`, `tests/e2e-db/staff-journey.spec.ts`; staff already publish notices and slides |
| 3 | Site-wide search returns relevant results | Met | `tests/e2e/search.spec.ts`, including words inside PDFs |
| 4 | The licence register and tariff lookup work on real data | **Partly** | The register lists 14 real entries. The tariff lookup is tested, but no tariff is published yet |
| 5 | Mobile, accessibility and performance checks | Met | CI checks pages at 360px and desktop with axe; `docs/accessibility-review.md`; PageSpeed mobile on 14 December 2026: homepage 94, About 99, News 99. Repeat PageSpeed once content is final |
| 6 | A backup restored successfully | **Repeat before launch** | Passed 19 and 20 November 2026 (RUNBOOK Section 6). Run `deploy/test-restore.sh` again |
| 7 | Accounts set up, access and recovery recorded | **Open: owner** | RUNBOOK Section 9. The Section 9.4 list is not ticked yet |
| 8 | README and runbook delivered | Met | `README.md`, `docs/RUNBOOK.md` |
| 9 | Two-factor sign-in enforced, security checklist passed | **One item open** | `docs/security-review.md`. Left: enforce the Content Security Policy (D-149) and look at the session cookie in a real browser |
| 10 | Automated checks pass | Met | Five required checks on every pull request |
| 11 | No placeholder content | **Open: OGSERC** | No "OGSERC to supply" text on any sitemap page (31 December 2026), but three pages say "Coming soon" |
| 12 | Legal pages published | **Open: OGSERC** | Privacy Policy and Terms of Service are live, with cookies inside the Privacy Policy. OGSERC to confirm dropping the separate Cookie Notice and Accessibility Statement (D-074), and its legal advisers to review the text |
| 13 | Email with SPF, DKIM and DMARC; the contact form delivers | Met | SPF and DMARC published, DKIM passes, and five of five test messages arrived on 31 December 2026 (D-156, D-159) |
| 14 | Design, homepage and final site approved | **Open: OGSERC** | Sign-off below |

## Content OGSERC needs to supply

- [ ] **Energy caps:** the approved tariffs. Until then `/regulatory-instruments/energy-caps` says none are published, although
      a homepage slide invites visitors to look up their energy cap.
- [ ] **Whistleblowing, Petitions, and Hearings & Dispute Resolution:** the text for each page (information only in Phase 1).
- [ ] **FAQs:** questions and approved answers. The page has none.
- [ ] **Consumer Complaint:** confirmation that the published page matches the approved Customer Service Standards and
      Protection Regulations, since its first text came from the draft (D-101).

## Permissions and confirmations from OGSERC

- [ ] Source and licence of the three hero photographs (`docs/ASSET-CREDITS.md`).
- [ ] Permission to show the Ogun State crest, and confirmation that OGSERC owns its logo.
- [ ] Legal advisers' review of the Privacy Policy and Terms of Service (D-074).
- [ ] Names and deputies for the four incident roles (RUNBOOK Section 8.1).
- [ ] The monthly budget (RUNBOOK Section 9.4).
- [ ] The homepage slide headlines, contact page introduction and department descriptions, and the sitemap changes (D-061).

## Technical steps

- [ ] Content Security Policy enforced, after a clean week of reports (RUNBOOK Section 8, D-149).
- [x] HTTPS rule (HSTS) lengthened from one day to two years (D-162).
- [ ] Restore test repeated (criterion 6).
- [ ] RUNBOOK Section 9.4 ticked: two-factor sign-in on every account, registrar lock, DNSSEC (not on as of 1 January 2027),
      Backblaze caps.
- [ ] Reminders set for renewing the contact form's key and the Microsoft 365 subscription (RUNBOOK Section 9.5).

**Does not hold up launch:** Truehost's processor setting (D-056). Photos are prepared before upload meanwhile.

## Sign-off

| Approved | Name and title | Date |
|---|---|---|
| Design and homepage | | |
| Content and legal pages | | |
| Final site | | |

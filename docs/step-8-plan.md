# Step 8: Licences (licencee register, profiles, verification) and Licensing & Registration

Approved by the owner on 2026-12-07 with the recommendations on all three questions: one register for licences, permits
and registrations, with `/registered-operators` as its registrations view; the Licensing & Registration page shows
Registration first, from what is already published; licence categories start with "Registration" only, and staff add
OGSERC's confirmed categories. Slice 1: D-108. Slice 2: D-109. Slice 3: D-110 (owner, 2026-12-07: Registration's text is the
selection guide's own words only; the page's buttons are links).

Requirements: SRS 6.5 FR-LIC-01 to FR-LIC-04, 6.13 FR-LICP-01 to FR-LICP-05, Section 4 (utility bar "Licences", Mandate >
Licensing & Registration, footer "Licences & Permits"), Section 14 item 4 (the register works on real OGSERC data), Section 15
item 4 (OGSERC to supply licence categories, requirements, forms, guidelines, the licencee list and fees).

## Where things stand
- The **Licencees** collection exists with the basics (D-106): name, short name, licence category, licence status. It is
  empty on the live site; tariff schedules link to it.
- **`/registered-operators`** (D-088, homepage quick service) lists one operator from code: VERGE POWER LIMITED,
  OGSERC/REG/2026/F-DIS/0001. D-088 says it moves into the CMS in this step.
- Order OGSERC/ORD/2026/001 recognises **licences, permits and registrations**, issued by OGSERC or (before the transfer) by
  NERC. Today OGSERC issues **registrations** (forms REG-01A to K, the selection guide, D-103). No licence category details,
  requirements or fees for licences have been supplied.
- `/licences` and `/mandate/licensing-and-registration` show "This section is being prepared".

## Slices (one branch and pull request each)

1. **Licencee records in the CMS (FR-LIC-04).** The Licencees collection gets the profile fields of FR-LIC-02: logo,
   address, phone, email, website, location (for example the town or local government area), service area, and links to
   their regulatory documents and related orders. Each licencee holds one or more **authorisations**, each with: kind
   (licence, permit or registration), number, category, issued by (OGSERC or NERC), issue date, expiry date and status.
   Categories become a **licence categories** collection staff manage (name and order now; slice 3 adds the details), in
   place of D-106's fixed list. The Step 7 fields (one category, one status) move into the authorisations; the live database
   has no licencees, so the migration moves nothing. A data migration puts VERGE POWER LIMITED in, exactly as supplied, and `/registered-operators`
   reads the CMS (registrations, in the order issued). `src/lib/operators/registered-operators.ts` is deleted.
2. **The register, profiles and verification (FR-LIC-01 to FR-LIC-03).**
   - `/licences`: a table of every published authorisation: licencee, kind and category, location, number, status. Search
     by name or number, and filters for kind, category and status: a plain GET form that works without JavaScript, like the
     Regulatory Instruments filters (D-104).
   - `/licences/<licencee>`: the profile page with every FR-LIC-02 item that is filled in.
   - `/licences/verify`: enter a number and see whether it is **valid** (status current and not past its expiry date, Lagos
     date), or expired, suspended or revoked, with the holder, kind, category and dates; or that no published authorisation
     has that number. Spaces and letter case are ignored when matching. Nothing typed reaches a database query: the page
     compares against the published records it has read.
   - Licences in the utility bar, the footer's "Licences & Permits" and the Regulatory Instruments "Licences" entry go live.
3. **Licensing & Registration page (FR-LICP-01 to FR-LICP-05).** The licence categories get their details: description,
   requirements checklist, application form and guidelines (links to documents), fees text. The page lists the
   categories on the left and the chosen one's details on the right (each category has its own address, so no JavaScript is
   needed; on phones the list sits above), the three-step "How to apply" panel, and links to the register, verification
   and fees.

Each slice: Playwright tests at 360px and desktop with axe; a test that a draft licencee, authorisation or category never
shows in the register, a profile, verification, the sitemap or Registered Operators (D-049); DECISIONS, STATUS.

## Choices made in this plan (say if you want any changed)
- **Nothing is invented.** Names, numbers, dates, categories, requirements and fees come only from OGSERC. The only real
  record today is VERGE POWER LIMITED's registration.
- **Verification says only what the record says**, plus "valid" by the rule above; it states the date it checked against.
- **No logins or applications.** "View application form" downloads the form (Phase 3 brings online applications).
- **No new libraries.**

## Questions for the owner
1. **One register for licences, permits and registrations?**
   - **(Recommended)** One register at `/licences`, with the kind shown on every row and a filter for it. Verification
     works for any of the three numbers, and `/registered-operators` stays (with its homepage card) as the registrations
     part of the same records, so staff enter each operator once.
   - Or keep registrations separate from licences, as two lists that staff maintain apart.
2. **The Licensing & Registration page before OGSERC supplies licence category details.**
   - **(Recommended)** Show **Registration** as the first category, built from what is already published (the registration
     forms, the selection guide, Order OGSERC/ORD/2026/001), and add licence categories as OGSERC supplies them in the CMS.
   - Or keep the page "being prepared" until OGSERC supplies the licence categories.
3. **The first licence categories.** Since they become a list staff manage, which entries should it start with?
   - **(Recommended)** None: staff add OGSERC's confirmed categories in the admin panel. Only "Registration" exists at
     first, for VERGE POWER LIMITED's record (and question 2). The SRS's initial list (Generation, Transmission,
     Distribution, Trading, Supply) is still to be confirmed by OGSERC, so it is not put in for them.
   - Or start with the SRS's five as a draft list for OGSERC to correct.

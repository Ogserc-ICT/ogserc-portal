# Step 7: Tariffs (Energy Caps)

Approved by the owner on 2026-12-07 with the recommendations on all three questions: the Licencees collection is
created now with the basics (D-106); each rate has an optional monthly energy cap for unmetered customers; schedules
record their **basis** (transitional tariff under Order OGSERC/ORD/2026/002, or an OGSERC tariff order), and the live page
says "No tariffs have been published yet" until OGSERC supplies signed-off figures. Slice 1: D-106. Slice 2: D-107.

Requirements: SRS 6.6 FR-TAR-01 to FR-TAR-03, Section 4.1 (tariffs live under Regulatory Instruments > Energy Caps), Section
11 (Tariff with provider, customer category, effective date), Section 14 item 4 (the lookup works on real OGSERC data),
Section 15 item 5 (OGSERC to supply current approved tariffs and customer categories). FR-SRCH-01's tariff search is Step 10.

## Where things stand
- `/regulatory-instruments/energy-caps` is a document category page (D-104), with no documents yet.
- **No tariff data has been supplied.** Order OGSERC/ORD/2026/002 says the tariffs, charges and customer classifications
  (including service-based bands) each licensee charged on the Commencement Date continue as **transitional tariffs** until
  the Commission approves a methodology and issues a tariff order. So today there are no OGSERC rates to publish, and we
  must not copy or invent any.
- Nothing structured exists yet: no tariff, provider or customer category collection.

## Slices (one branch and pull request each)

1. **Tariff data in the CMS (FR-TAR-03).** Three collections, with access control, drafts and the published-content guard
   like every content collection (D-090), and one migration:
   - **Customer categories**: name (for example "Residential"), optional code and band, a short description and display
     order, so every provider's rates use the same list and the lookup's choices are consistent.
   - **Tariff schedules**: one per provider per tariff order: provider, title, the tariff order it implements (a link to a
     document in Energy Caps or Orders & Directives), effective from (and optionally to), and a table of **rates**, one row
     per customer category: energy charge (₦/kWh), optional fixed charge (₦/month), optional notes. A schedule is replaced
     by the next one for the same provider, so history builds itself.
   - **Providers**: see question 1.
   Seed script: clearly marked sample schedules ("[Sample, OGSERC to supply]", obviously fake round figures). Nothing
   public changes in this slice.
2. **The Energy Caps page (FR-TAR-01, FR-TAR-02).** At the same address, built from:
   - an introduction, the tariff methodology and the review process as CMS text (a Pages entry, as Consumer Complaint
     does, D-101), each section shown only when OGSERC has written it;
   - the **tariff lookup**: provider, customer category and date (today by default), a plain GET form that works without
     JavaScript; the answer names the rate, its effective dates and the tariff order, or says plainly that no published
     tariff covers that choice;
   - **current tariffs**: one table per provider, with effective dates and the order they come from;
   - **tariff history**: earlier schedules, each still viewable (like superseded documents, FR-DOC-05);
   - **customer categories** and their descriptions;
   - **documents**: the Energy Caps category's documents, as now.
   With no published tariffs, the page says "No tariffs have been published yet" and keeps the documents list.
   The lookup's date logic (which schedule applies on a date) is a small pure function with unit tests.

Each slice: Playwright tests at 360px and desktop with axe; a test that a draft schedule, rate or category never shows in
the table, the lookup, history or the sitemap (D-049); DECISIONS, STATUS.

## Choices made in this plan (say if you want any changed)
- **Rates are numbers, not text**, so the lookup and tables work and Step 10 can search them. Money shows as `₦62.33/kWh`.
- **A tariff is only shown if a publisher published it**, like documents.
- **No calculator** (estimated bills) in this step: the SRS asks for a lookup, not bill estimates.
- **No new libraries.**

## Questions for the owner
1. **Providers.** The lookup needs a list of electricity providers (the licensees serving Ogun State). Step 8 builds the
   licencee register. Options:
   - **(Recommended)** Create the **Licencees** collection now with only the basics (name, short name, licence category,
     status), link tariffs to it, and let Step 8 add the rest and the public register. One list of providers for the whole
     site.
   - A separate "tariff providers" list now, which Step 8 would duplicate.
2. **"Energy caps" in the Nigerian sense** are also the monthly kWh limits billed to unmetered customers. Should each rate
   row have an optional **monthly energy cap (kWh) for unmetered customers** column, shown only when filled in?
   Recommended: yes, it costs one optional field.
3. **Real data.** Acceptance needs OGSERC's real tariffs. Until OGSERC issues its own tariff order, does it want the
   **transitional tariffs** (each licensee's existing rates, as Order 002 keeps them) entered and shown, labelled
   "Transitional tariff (Order OGSERC/ORD/2026/002)"? If so, OGSERC must supply them, signed off. If not, the page shows
   "No tariffs have been published yet" until OGSERC's first tariff order.

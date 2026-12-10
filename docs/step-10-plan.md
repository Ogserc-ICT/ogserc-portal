# Step 10: Site-wide search, including PDF text

**Status: approved by the owner 2026-12-09, with the recommended answer to all four questions** (see "Owner's answers").

Requirements: SRS 6.11 FR-SRCH-01 to FR-SRCH-04, FR-WEB-03 (a link to search on every page), Section 4 (Search in the
utility bar), open question 20 (PDF contents and OCR), D-049 (a draft never appears in search), CLAUDE.md build order
step 10.

## What the SRS asks
- **FR-SRCH-01:** one search box over regulations, orders, codes, news, tariffs, licencees, reports, FAQs, publications
  and public notices.
- **FR-SRCH-02:** results grouped by content type, each with title, short excerpt, date and link.
- **FR-SRCH-03:** tolerate minor spelling mistakes; results within 2 seconds under normal load.
- **FR-SRCH-04:** the text inside uploaded PDFs is searchable, with the matching passage shown; scans without a text
  layer are flagged to staff. *OGSERC to confirm; if declined, titles, summaries and details only.*

## Where things stand
- The utility bar's **Search** link goes to "being prepared" (D-027). No search box is shown until search works.
- Every content type is in the CMS and has public pages, except **FAQs**: the collection exists (D-093), but the FAQs
  page in the utility bar is still "being prepared", so an FAQ result would have nowhere to link (question 3).
- Documents can carry their **full text** as rich text (D-091); the four current documents' PDFs have a text layer
  (D-071), so PDF extraction would make them searchable without retyping.
- The database is plain PostgreSQL. Postgres's **built-in full-text search** (word stems, ranking, `ts_headline` for the
  matching passage) needs no extension and works on any host, so it fits the portability rules.

## Proposed design
- **One search table.** A hidden `search-index` collection: one row per *published* item (type, title, summary, date,
  address, and the text to search: body text, document full text, PDF text). Rows are written by hooks when an item is
  published and removed when it is unpublished, deleted or becomes a draft only. A migration fills it for existing
  content, and adds a generated `tsvector` column with an index (built into Postgres). Drafts never enter the table, so
  they cannot appear in results (D-049); a test proves it.
- **Queries** are parameterised SQL through Payload's database adapter (no SQL built from strings), with the search words
  passed as a value. Results are ranked, grouped by type (Regulatory instruments, News, Public notices, Tariffs,
  Licencees, Reports & publications, FAQs, Tenders, Events, Pages), each with title, excerpt (the matching passage,
  words highlighted), date and link.
- **The page:** `/search?q=…` (a plain GET form; works without JavaScript; a search has its own address). The utility
  bar's Search link goes live. Empty, too-short and no-result searches each get a helpful message. Prefix matching, so
  "regul" finds "regulations".
- **Speed:** one indexed query per search; a test checks under 2 seconds on the test database.
- **Privacy:** search words are not logged by the app. Umami already records the page address with `?q=` (D-077, owner's
  choice); unchanged.

## Slices (one branch and pull request each)
1. **FAQs page** (if question 3 is yes): `/faqs`, published FAQs grouped by topic, each question a heading with an
   anchor, so search results can link straight to an answer. The utility bar's FAQs link goes live.
2. **Search index**: the hidden collection, the hooks for every searchable type, the backfill migration, the `tsvector`
   column and index, and the "draft never indexed" tests.
3. **Search page**: `/search`, grouped results, excerpts, spelling help (question 2), the Search link live, axe at 360px
   and desktop, the 2-second check.
4. **PDF text** (if question 1 is yes): text extracted when a PDF is uploaded to Document files, stored with the file
   and indexed with each document, tender, event and report that uses it; results show the matching passage. A PDF
   with no text layer is marked **"No text: scanned"** in the admin list, with a filter, so staff can replace it.

## Questions for the owner
1. **PDF text (FR-SRCH-04, SRS question 20).**
   - **(Recommended)** Yes, extract the text layer of uploaded PDFs, and flag scans to staff. No OCR for now (OCR is
     heavy on a small server; staff can replace a scan with a text PDF). This needs **one new library** to read PDFs:
     `unpdf` (MIT, small, no native code, wraps Mozilla's pdf.js). Word and Excel files are not read.
   - Or titles, summaries and details only, no PDF text (no new library).
2. **Spelling mistakes (FR-SRCH-03).**
   - **(Recommended)** Built into Postgres, no extension: if a search finds little, the page offers **"Did you mean
     …?"**, made from the site's own words (closest by spelling), and prefix matching catches unfinished words.
   - Or the `pg_trgm` extension, which matches misspelt words directly. It ships with standard PostgreSQL and is
     available on Neon, Supabase and any VPS, but CLAUDE.md says no extensions without approval.
3. **FAQs page.**
   - **(Recommended)** Build `/faqs` as slice 1, so FAQ results have a page and the utility bar's FAQs link works.
   - Or leave FAQs out of search until a later step.
4. **Where the search box goes.**
   - **(Recommended)** The utility bar's Search link opens `/search`, which has the box (no extra JavaScript on every
     page), and the homepage gets a search box in its hero area.
   - Or a search box in the header on every page (more prominent; takes header space at 360px).

## Owner's answers (2026-12-09)
1. PDF text: yes, extract the text layer with `unpdf` and flag scans to staff; no OCR.
2. Spelling: "Did you mean …?" from the site's own words plus prefix matching; no `pg_trgm`.
3. FAQs: build `/faqs` as slice 1.
4. Search box: the utility bar's Search link opens `/search`; the homepage gets a search box in its hero area.

## Choices made in this plan (say if you want any changed)
- Only published content is ever indexed; tests prove a draft, and a newer draft's words, never show.
- No search service outside the site (no Algolia, Elasticsearch or similar): plain Postgres, portable.
- Search covers the public pages' content; it does not search inside Word or Excel files.

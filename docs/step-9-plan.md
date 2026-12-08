# Step 9: Media Center and Resources

Approved by the owner on 2026-12-08 with the recommendations on both questions: gallery videos load only when the
visitor presses play, in privacy mode; Tariff & Metering Information, Consumer Education and Useful Links become CMS text
pages in slice 5. Slice 1: D-113. Slice 2: D-115. Slice 3: D-116. Slice 4: D-117. Slice 5: D-118.

Requirements: SRS 6.9 FR-REP-01 to FR-REP-03, 6.10 FR-NEWS-01 to FR-NEWS-04, Section 4 (Media Center: News, Tenders,
Events, Photos & Videos; Resources: downloads, reports and publications, statistics, tariff and metering information,
consumer education, useful links), FR-WEB-02 (homepage tenders and events), 6.7 FR-MET-01, 6.8 FR-CON-01.

## Where things stand
- The **collections exist** from Step 4: News, Announcements, Events, Tenders, Galleries and Reports, with drafts,
  scheduling, roles and the seed script's placeholders.
- **Built already:** News and Public Notices (lists and pages, D-068, D-096), Downloads (D-103).
- **Not built:** Tenders, Events, Photos & Videos, Reports & Publications, Statistics, and the other Resources items show
  "This section is being prepared". The homepage's Tenders and Events sections stay hidden until OGSERC has real ones
  (D-062), and nothing feeds them from the CMS yet.
- The live site has no tenders, events, galleries or reports. Every page must look right empty, and with the seed's
  placeholders for review.

## Slices (one branch and pull request each)

1. **Tenders.** `/media-center/tenders`: open tenders first (closing soonest first), then closed ones. A tender counts as
   closed once its closing time has passed (Lagos time), with no one having to change it. Each tender has its own page:
   reference, published and closing dates, details, documents, the enquiries email if given. The homepage Tenders section
   shows open tenders from the CMS, and stays hidden while there are none (D-062).
2. **Events.** `/media-center/events`: upcoming events first (soonest first), then past ones (latest first). Each event
   has its own page: date and time, venue, description, registration link if any, documents. The homepage Events section
   shows upcoming events, hidden while there are none.
3. **Photos & Videos (FR-NEWS-04).** `/media-center/photos-and-videos`: galleries as cards (cover photo, title, date,
   counts). Each gallery page shows its photos (captions, lazy loading, a link to each full-size image) and its videos
   (question 1).
4. **Reports & Publications and Statistics (FR-REP-01 to FR-REP-03).** `/resources/reports-and-publications`: every
   published report, newest first, with filters for type and year (a plain GET form, like D-104). Each report has its own
   page: type, period, date, summary, cover image, download (format and size). `/resources/statistics` lists the
   "Statistics" reports with their infographics (the report's images) and data files.
5. **The other Resources pages (question 2).**

Each slice: menu items go live, sitemap entries, Playwright tests at 360px and desktop with axe, a test that a draft
never shows on a list, a page, the homepage or the sitemap (D-049), DECISIONS, STATUS.

## Choices made in this plan (say if you want any changed)
- **Nothing is invented.** The pages use only what staff publish; the seed's placeholders are for review only.
- **Closed tenders and past events stay listed**, under their own headings, as a public record.
- **No lightbox** for photos: each links to its full-size image, which keeps the page light and works without JavaScript.
  (Changed in slice 3, D-116: gallery photos use the existing news photo viewer, D-069; without JavaScript they are
  still plain links.)
- **No new libraries.**

## Questions for the owner
1. **How should gallery videos be shown?**
   - **(Recommended)** As a green panel with the video's title and a play button (a picture from YouTube would itself be
     fetched from YouTube). The YouTube or Vimeo player loads only when the visitor presses play, in privacy mode (youtube-nocookie.com, Vimeo with tracking off). Until then nothing is fetched from YouTube or
     Vimeo. Without JavaScript the button is a plain link to the video. Small (one client component).
   - Or embed the players directly (lazy loaded): simpler, but every visitor to the gallery contacts YouTube or Vimeo.
   - Or links only ("Watch on YouTube"), no embedding.
2. **The other Resources items (Tariff & Metering Information, Consumer Education, Useful Links).**
   - **(Recommended)** Slice 5 makes each a CMS text page (a Pages entry staff write), shown as "being prepared" until its
     text is published, like the Consumer Complaint page (D-101). Tariff & Metering Information also links to Energy Caps
     and the metering documents. OGSERC supplies the text.
   - Or leave them "being prepared" in the menu for now and build them in a later step.

# Accessibility review (Step 11 slice 5, D-148)

The site's standard is **WCAG 2.1 AA** (SRS Section 12). axe checks every page type in both themes at 360px and
desktop in CI. This review covers what axe cannot check: the keyboard, structure, page titles, enlarged text and
text spacing, and how a screen reader announces the pages. Repeat it before launch (step 13) and after any large
design change.

## How it is checked

| Check | WCAG | How | Where |
|---|---|---|---|
| Colour contrast, names, roles, alt text, ARIA | many | axe, both themes, 360px and desktop | each page's spec; `theme.spec.ts` (light) |
| Skip link first; every control reachable; visible focus ring; no keyboard trap | 2.1.1, 2.1.2, 2.4.1, 2.4.7 | Tab round each page type, from the skip link back to it | `accessibility.spec.ts` |
| Focus ring in the light theme and inside the always-dark header | 2.4.7 | Tab round three pages in light | `accessibility.spec.ts` |
| One h1, no skipped heading levels, `lang="en-NG"` | 1.3.1, 3.1.1 | DOM check on each page type | `accessibility.spec.ts` |
| A title of its own on every page, also the 404 | 2.4.2 | after the page has loaded | `accessibility.spec.ts` |
| Larger text set in the browser: "Large" 20px and "Very large" 24px at 360px, 32px on desktop | 1.4.4 | Chromium's own default font size | `accessibility.spec.ts` |
| Reflow at 320px | 1.4.10 | no sideways scrolling | `header.spec.ts`, page specs |
| Text spacing (line 1.5, letters 0.12em, words 0.16em, paragraphs 2em) | 1.4.12 | no sideways scrolling | `accessibility.spec.ts` |
| Menus, dialogs, slideshow, back to top | 1.4.13, 2.1.1, 2.2.2, 4.1.2 | their own specs | `mobile-drawer`, `menu-hover`, `hero-carousel`, `back-to-top` |
| Reduced motion | 2.3.3 (AAA, kept) | nothing moves or hides | `motion.spec.ts` |
| What a screen reader says | 1.3.1, 2.4.4, 4.1.2 | a person, with the script below | owner's phone |

Page types covered: home; About; the instruments overview, a category list and a document (with its PDF preview);
a consultation; Licensing & Registration; the licence register and verification; news list and story; a notice;
Downloads; FAQs; Contact (form); search results; a legal page; the 404 page.

## Findings of the 2026-12-14 pass and what was done

Audited on the live site at 1440 and 360px, every page type, after D-147.

| Finding | Result |
|---|---|
| Keyboard: every page cycles from the skip link through the footer and back; no traps | Pass |
| Focus ring on every stop, in both themes | Pass. In the PDF preview, focus moves onto the browser's own PDF viewer, which draws its own ring |
| Headings: one h1 per page, no skipped levels; `lang="en-NG"` | Pass |
| Navigation landmarks all named (Utility, Main, Breadcrumb, section menus, Quick links, Legal) | Pass |
| Link names: no "Read more" or "Click here"; the flyer links' names include the flyer's description | Pass |
| Page titles: the 404 page sent "Page not found \| OGSERC" but showed the site's default title once loaded (the app has no root not-found page, D-144, so React renders it again in the browser) | **Fixed**: set again after the page mounts (`NotFoundTitle.tsx`) |
| Larger text on phones: at 125% text (20px) the header was 51px too wide, at 200% 228px: the Menu word hid below 360px measured in pixels, so it stayed while the text grew, and the switch and Menu button grew with the text | **Fixed**: the word hides below 22.4375rem, so with larger text the button shows its icon alone (its name stays "Menu"); both controls stay 44px |
| Long words in large text ("Stakeholders" in the hero, long email addresses on Contact, "OGSERC/ORD/2026/002" in the homepage notices) pushed the page sideways | **Fixed**: `overflow-wrap: break-word` on the body, and those grids and titles may shrink below their longest word |
| Larger text on desktop: the layout moves to the phone layout as the text grows (breakpoints are in rem); no sideways scrolling at 150% and 200% | Pass |
| Text spacing: no sideways scrolling; the band "overflow" seen was the decorative bolt and glow | Pass |
| Two links called "Licences": the utility bar's goes to the licence register, the Regulatory Instruments menu's to that category of documents | Accepted: the menu gives the context (2.4.4 "in context") |
| Breadcrumb links are 20px tall, the Contact phone and email 21px | Not required by 2.1 AA; they also meet WCAG 2.2's 24px rule by spacing (no other target within 24px) |
| "Adopted instruments" table on Order 002 is a scrollable box taller than the screen, so part of it is always under the sticky header when focused | Accepted: the box stays visible (2.4.11 is WCAG 2.2 and asks only that it is not entirely hidden) |

## Screen-reader check on a phone (about 15 minutes)

On Android, turn on **TalkBack** (Settings > Accessibility > TalkBack). On an iPhone, **VoiceOver** (Settings >
Accessibility > VoiceOver). Swipe right to move to the next item, double-tap to activate. Use Chrome on Android,
Safari on iPhone. Note anything that is not said, said wrongly, or said twice.

1. **Homepage** (`ogserc.org.ng`). The first item should be "Skip to main content". Swipe on: the logo is read as
   "OGSERC, Ogun State Electricity Regulatory Commission: home"; the theme switch as "Switch to light theme"; the menu
   button as "Menu". The slideshow is announced as "Highlights, carousel" and does not read every slide by itself.
2. **Menu.** Double-tap Menu: the menu is announced as a dialog called "Menu"; swiping stays inside it; each section
   (About OGSERC, Regulatory Instruments...) says whether it is expanded; Close returns you to the Menu button.
3. **Regulatory Instruments > Orders & Directives.** Headings make sense when you move by heading (TalkBack: swipe up
   then down to choose "Headings"; VoiceOver: rotor > Headings). Each document's status label is read with it.
   Open Order 002: the download button is read as "Download PDF of OGSERC/ORD/2026/002" (it names the document).
4. **Licences > Verify a licence.** The field's label is read. Enter a made-up number and press Verify: the page
   reloads at the result, so the next swipe reaches the "No match found" heading without hunting for it.
5. **Contact.** Each field reads its label and "required" where it is. Send the empty form: the list of missing fields
   is read and each item takes you to its field.
6. **Search** (the search link in the menu). Search "consultation": the number of results is read; each result's
   group (Regulatory instruments, News...) is clear.
7. **Theme switch.** Double-tap it: the name changes to "Switch to dark theme".

Record the result here (date, phone, screen reader, and each step pass or what was heard), and any fixes as new rows
in the findings table.

| Date | Phone and screen reader | Result |
|---|---|---|
| 2026-12-15 | Google Pixel 7, TalkBack, Chrome | All 7 steps pass (owner). No findings |

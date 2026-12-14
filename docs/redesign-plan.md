# UI redesign from the designer's Figma file

**Status: approved by the owner 2026-12-10.** Rules changed for it: D-128 to D-133. This work runs between Step 11's
slice 4 (performance, merged) and slice 5 (accessibility pass), so the accessibility pass and Steps 12 and 13 check the
new design rather than the old one.

The design is in a Figma file shared with the owner's Figma account. It is not in this repository. Screenshots taken from
it for comparison stay outside the repository, like the benchmark screenshots (D-099). Only captures of our own pages go
in `docs/design-review/`.

## What to build from

| Screen | Figma page | Frames |
|---|---|---|
| Every page on phones | Mobile · Bold Energy | `Mobile · <page> · Dark` and `Mobile · <page> · Light` |
| Homepage on desktop, dark | Archive · Directions A and C | `Bold home (earlier version)` |
| Homepage on desktop, light | Archive · Directions A and C | `Bold home · Light mode` |
| Other pages on desktop | Archive · Directions A and C | The page frames in rows 3 to 10 (About, Licensing, Regulatory instruments, Documents, Media, Contact and legal, Consumer complaint) |
| Motion | Archive · Directions A and C | `Motion spec` |

Not used: the page "FINAL · Bold Energy website", the frames `A · Home` and `C · Home`, and the flyer pages.

## The owner's choices (2026-12-10)
- **Themes:** light and dark, following the visitor's device setting, with a switch to choose either (D-129).
- **Fonts:** the site keeps Public Sans and its fallback faces (D-032, D-124). Everything else follows the design:
  colours, spacing, corner rounding, cards, badges, icons, layout and motion.
- **Buttons:** rounded (pill) on phones and desktop. The design's slanted buttons are not used.
- **Complaint and registration screens:** built as information only (D-128). Nothing is submitted and nothing is paid
  on the site.
- **Rules:** where the design and a rule disagree, the rule changes, in DECISIONS, CLAUDE.md and the SRS (D-128 to D-133).

## Slices (one pull request each)
0. **Rules** (this document, D-128 to D-133, CLAUDE.md, SRS, STATUS). Documents only.
1. **Colour tokens and the theme switch.** The design's colours for both themes as Tailwind theme tokens, plus corner
   radius, shadows and spacing. Set the theme before the first paint so the page never flashes the wrong one.
   Done in D-135: dark mode stays off for visitors (`DARK_THEME_LIVE`) until slice 9.
2. **Components.** Buttons, cards, badges, tags, form fields, tables, breadcrumbs and the document row, shown in both
   themes on `/design-system` (D-031).
   Done in D-136: new roles `on-accent`, `error` and `focus`; the focus outline follows the theme.
3. **Header and footer.** The pill header that shrinks on scroll, the full-screen phone menu, and the footer with its
   pylon watermark (D-131).
   Done in D-137: the header is sticky, the commission's name moves out of the header, and the theme switch waits for slice 9.
4. **Homepage.** Hero with its slide strip (D-130), quick services, latest updates, public notices, contact and map, and
   the registration deadline notice (D-133). No search box on the homepage (owner, 2026-12-09, D-121); search stays in
   the utility bar and menu. **Stop here for the
   owner's and OGSERC's review** before any other page (SRS 2.5).
   Done in D-138: a "Highlighted ending" field for slide headlines, the deadline notice's Site settings tab, the
   homepage on the page colour, and a page loading bar on every page.
5. **Document pages.** The listing and single-document templates for all eleven Regulatory Instruments categories,
   including status badges and superseded versions.
   Done in D-140: the light page band on every inner page, a list search box, category chips on phones, and the document
   page's details card and download button. Key points and the register box wait for CMS fields (owner).
6. **About and Licensing.** About pages, Licensing & Registration, the operator registration guide (D-128), the licence
   register, licence verification and licencee profiles.
   Done in D-142: the shared section navigation, the registration guide's pack on plain links, and every page on the
   theme roles. The About cards are the CMS's "What we do" items; no fee split is shown (owner).
7. **Media Center and Resources.** News, public notices, tenders, events, galleries, downloads and reports.
   Done in D-143: the section menus, cards kept for News and Notices (owner), and every page on the theme roles.
8. **Everything else.** Contact, Privacy Policy, Terms of Service, the Consumer Complaint page, search results, FAQs and
   the 404 page. Pages the design does not draw (search results, 404, tenders, events, galleries) follow the same parts,
   with screenshots for the owner.
   Done in D-144: our own 404 page, Contact's details beside its seven-field form, Consumer Complaint kept as an
   information page (the frame's form is Phase 2; owner), and every page on the theme roles.
9. **Motion and checks.** Scroll reveals, hover and focus effects (D-128), then page weight and JavaScript measured
   against D-127, and contrast checked in both themes. Turn dark mode on (`DARK_THEME_LIVE = true`, D-135).
   Done in D-145: the reveal on every page, the hero rising without a fade (owner), the spec's hover effects, reduced
   motion kept still (D-039), and dark mode on.
   Then D-146 (owner): dark by default for every visitor, the switch beside Menu, Quick services stacked on phones and
   equal Latest updates cards.

## Every slice
- Screenshots of our page beside the Figma frame, at 390px and 1440px, in both themes. The owner reviews them in the PR.
- Playwright with axe at 360px and desktop, in both themes. No horizontal scrolling at 320px.
- Content still comes from the CMS. Text in the design that is not in the CMS yet becomes a CMS field, not code.
- The design's sample content (for example registration fees) is never copied into code or seed data. Staff enter real
  figures from the published Order.
- Colours only as theme roles (D-135). No hex values outside the theme. Move each restyled component off the old
  colour names (`green-900`, `ink`, `white` and so on) and test it in both themes by setting `data-theme`.

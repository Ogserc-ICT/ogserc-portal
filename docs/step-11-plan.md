# Step 11: SEO, analytics, performance and accessibility pass

**Status: approved by the owner 2026-12-10, with the recommended answer to both questions** (see "Owner's answers").
Groundwork and the findings below were measured on the live site on 2026-12-08, before Step 10; this pass also covers
Step 10's `/search` page (noindex, listed in the sitemap) and the FAQs page.

Requirements: CLAUDE.md build order step 11; SRS FR-WEB (SEO, metadata), NFR performance and accessibility (WCAG 2.1
AA); D-032 (font fallback), D-041 (measure JavaScript before and after), D-077 (analytics), D-078 (sitemap).

## Where things stand (measured 2026-12-08 on ogserc.org.ng)
- **Sitemap and robots:** live (D-078) and kept current by every step-9 slice; draft and "being prepared" pages are left
  out. **Analytics:** Umami, self-hosted, live (D-077), served from our own address (`/pulse/p.js`, 4 KB).
- **Metadata:** every public page sets its title and description except the homepage, which uses the site default
  (correct; it is the default). Open Graph image: one site-wide image.
- **Homepage JavaScript:** 11 script files, **about 197 KB compressed** as served by the VPS (Umami included). D-041
  recorded 186.5 KB gzipped for the production build after the office map; the difference is the step-8 and step-9
  pages' shared code plus Umami. To be re-measured from a production build with the same method as D-041 before any
  change.
- **Font fallback (D-032):** `next/font` generates a fallback face from `local(Arial)` only. Linux and Android have no
  Arial, so while Public Sans loads, text shows in a wider system font and the layout shifts. Most Nigerian visitors are
  on Android, so this is the main fix of this step.

## Proposed work (to become slices once approved)
1. **Font fallback:** add metric-matched fallback faces for the fonts Android and Linux do have (Roboto, then Liberation
   Sans / DejaVu Sans), with `size-adjust` and ascent/descent overrides measured against Public Sans, so text keeps its
   width when the real font arrives. Test: a page rendered with the fallback only has the same line breaks as with
   Public Sans at 360px (Playwright, fonts blocked).
2. **Structured data:** `Organization` (name, logo, address, contact, social accounts from site settings) on the
   homepage; `NewsArticle` on stories; `Event` on events; `BreadcrumbList` from the existing breadcrumbs. JSON-LD
   built from CMS values and escaped; no new library.
3. **Per-page social images:** stories, events, galleries and reports use their own image for link previews, falling
   back to the site image.
4. **Performance:** measure every page type (home, list, detail, document with PDF preview) at mobile 4G with
   Lighthouse; fix what it finds (image sizes, lazy loading, unused JavaScript). Targets: mobile performance 90+,
   accessibility 100, LCP under 2.5s, CLS under 0.1.
5. **Accessibility pass:** axe already runs at 360px and desktop on every page type; add a manual keyboard and
   screen-reader walk-through of each page type (checklist in `docs/accessibility-review.md`), and fix findings.

## Questions to settle when this is proposed
1. **Measuring performance:** run Lighthouse from CI (needs the `lighthouse` package as a dev dependency, or the
   `@lhci/cli` runner), or measure by hand with PageSpeed Insights and record the numbers in DECISIONS (no new
   dependency)? Recommendation: by hand now, CI later if scores drift.
2. **Search Console and Bing:** RUNBOOK Section 8 has the steps (D-078); they need the owner's DNS access. Do them
   with the launch (step 13) or now?

## Owner's answers (2026-12-10)
1. Measure performance by hand with PageSpeed Insights and record the numbers in DECISIONS; no new dependency. Revisit
   CI measurement if scores drift.
2. Search Console and Bing verification happen with the launch (step 13), together with the email DNS records.

Slices, each its own branch and pull request: 1 font fallback, 2 structured data, 3 per-page social images,
4 performance, 5 accessibility pass.

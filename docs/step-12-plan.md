# Step 12: Critical-flow tests, security review, strict Content Security Policy, README and RUNBOOK

**Status: approved by the owner 2026-12-15, in four slices: (1) the Content Security Policy, Report-Only for a week
with reports to our own endpoint (D-149); (2) critical-flow tests; (3) security review; (4) README and RUNBOOK.** The
inventory below was taken from the code and the live site on 2026-12-08.

Requirements: CLAUDE.md build order step 12 and Security rules; D-011 (strict CSP deferred to this step), D-038 (the
splash's inline script), D-049 (drafts never public), NFR-SEC.

## Content Security Policy: what the site loads today
| Kind | Sources | Where from |
|---|---|---|
| Scripts | our own files (`/_next/static`), Umami (`/pulse/p.js`, same site) | build, D-077 |
| Inline scripts | **4 per page**: the splash script (D-038) and Next.js's own page-data scripts | layout, framework |
| Frames | Google Maps (office map, after a click, D-058), `www.youtube-nocookie.com` and `player.vimeo.com` (gallery videos, after play, D-116), our own pages (admin live preview) | |
| Images, fonts, styles | our own address only (fonts are self-hosted, D-025; media is served through `/api/media`) | |
| Connections | our own address (Umami posts to `/pulse`) | |
| Admin panel (`/admin`) | Payload's own scripts and styles, some inline | Payload |

**Approach to propose:** a **nonce-based** policy set in `src/proxy.ts` for every page (pages are already rendered per
request, because the footer reads the CMS, so a per-request nonce costs nothing extra). Next.js puts the nonce on its own
scripts; the splash script gets it too. `script-src 'self' 'nonce-…' 'strict-dynamic'`, `frame-src` limited to the three
sites above and `'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'self'`
(replacing X-Frame-Options). First as **Report-Only** for a week on the live site, then enforced. The admin panel may
need its own, looser policy; to be measured.

**Found while taking the inventory:**
- `src/proxy.ts` runs only for `/admin` today (D-084); it would run for every page. That adds a small cost to each
  request; to be measured.
- The live HSTS is one day (`max-age=86400`), set by the VPS while it is a preview; the app itself sends two years with
  preload. Restore at launch (the VPS preview's temporary settings, RUNBOOK).

## Critical-flow tests
Most flows already have Playwright tests with axe at 360px and desktop. To confirm in this step, as one list in
`tests/README.md`: finding and downloading a document; checking a licence; the tariff lookup; the contact form (with
its rate limit and spam check); search (step 10); staff sign-in with two-factor; publishing; drafts never public
(D-049).

## Security review
Walk the CLAUDE.md Security rules one by one against the code and record the result in `docs/security-review.md` (done 2026-12-15):
access control on every collection (the unit audit already covers this), `overrideAccess` uses, uploads, the contact
form, rate limits, cookies, headers, error pages, logging, dependency alerts (two high alerts are triaged and ignored with
reasons, D-012; four moderate and two low come through Payload's `ajv` (`fast-uri`, patch available) and build tools
(`esbuild`, development server only)).

## README and RUNBOOK
Bring both up to date with steps 3 to 11: commands, environment variables, the VPS deploy, backups (D-079, D-080), migrations,
and the launch checklist that step 13 works through.

## Questions to settle when this is proposed
1. **CSP rollout:** Report-Only for a week first (recommended), or enforce straight away?
2. **Where reports go** in Report-Only mode: a small endpoint on our own site that logs violations (no personal data), or
   none (browser console only)?

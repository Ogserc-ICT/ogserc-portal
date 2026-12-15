import type { Metadata } from 'next'
import { Public_Sans } from 'next/font/google'
import { headers } from 'next/headers'
import { Suspense, type ReactNode } from 'react'

import { Analytics } from '@/components/layout/Analytics'
import { BackToTop } from '@/components/layout/BackToTop'
import { NavProgress } from '@/components/layout/NavProgress'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { SkipLink } from '@/components/layout/SkipLink'
import { SPLASH_SCRIPT, Splash } from '@/components/layout/Splash'
import { RevealOnScroll } from '@/components/motion/RevealOnScroll'
import { siteUrl } from '@/lib/site-url'
import { SITE_NAME, TITLE_TEMPLATE, siteOpenGraph } from '@/lib/social'
import { DARK_THEME_LIVE, THEME_SCRIPT } from '@/lib/theme'

import './globals.css'

// Self-hosted by next/font: the browser never contacts Google (D-025).
// The vietnamese subset carries the dot-below letters used in Yoruba names (ẹ, ọ, ṣ).
const publicSans = Public_Sans({
  subsets: ['latin', 'latin-ext', 'vietnamese'],
  display: 'swap',
  variable: '--font-public-sans',
  // Our own metric-matched fallback faces in globals.css cover Android, Linux and bold text (D-124).
  adjustFontFallback: false,
})

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: SITE_NAME,
    template: TITLE_TEMPLATE,
  },
  description: 'Official website of the Ogun State Electricity Regulatory Commission.',
  // './' resolves to each page's own path without its query string, so every page names one
  // official address and filtered or www. variants are not counted as duplicates (D-078).
  alternates: { canonical: './' },
  // Link previews on WhatsApp, Facebook and X. Each page's title and description fill in the rest;
  // the image is opengraph-image.png in this folder, unless the page has its own (src/lib/social.ts).
  openGraph: siteOpenGraph,
  twitter: { card: 'summary_large_image' },
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  // This page's Content Security Policy nonce, set by src/proxy.ts (D-149).
  const nonce = (await headers()).get('x-nonce') ?? undefined
  return (
    // suppressHydrationWarning: the splash and theme scripts may change <html> before React hydrates.
    // data-theme="dark": the site is dark by default, whatever the device's setting (owner, D-146);
    // the theme script switches to a saved "light" before the first paint. Only while dark mode is
    // live (DARK_THEME_LIVE in src/lib/theme.ts).
    <html
      lang="en-NG"
      className={publicSans.variable}
      data-theme={DARK_THEME_LIVE ? 'dark' : undefined}
      suppressHydrationWarning
    >
      <head>
        {/* Fixed strings with no user input; see Splash.tsx, theme.ts, D-038 and D-129. They run under
            the Content Security Policy by carrying the page's nonce (D-149). */}
        {DARK_THEME_LIVE ? <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /> : null}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
        <Analytics nonce={nonce} />
      </head>
      {/* id="top" is the target of the footer's "Back to top" link (FR-WEB-13). */}
      <body id="top" className="flex min-h-screen flex-col">
        <Splash />
        {/* Reads the address's query, so it waits in its own boundary (it renders nothing until then). */}
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        <SkipLink />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <BackToTop />
        <RevealOnScroll />
        <SiteFooter />
      </body>
    </html>
  )
}

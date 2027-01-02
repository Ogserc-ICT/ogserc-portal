import Image from 'next/image'
import Link from 'next/link'

import { AdirePattern } from '@/components/layout/AdirePattern'
import { Pylon } from '@/components/layout/Pylon'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import { footerQuickLinks, legalLinks } from '@/lib/navigation'
import { contactDetails as readContactDetails, phoneHref } from '@/lib/cms/content'

import wordmark from '@/assets/brand/ogserc-wordmark-white-64.png' // the designer's white version, twice its display size (D-127, D-137)

const footerLink = 'underline-offset-4 hover:text-white hover:underline'

/**
 * SRS Section 4 footer, with the FR-WEB-06 legal links, in the design's form (D-131, D-137, D-163): dark
 * green in both themes, the white wordmark, a faint Adire pattern across it and a pylon outline behind
 * the contact column.
 */
export async function SiteFooter() {
  const contactDetails = await readContactDetails()
  const { footerSummary, socialLinks } = contactDetails
  return (
    <footer className="on-dark relative isolate overflow-hidden bg-footer text-footer-text">
      <AdirePattern />
      <Pylon className="top-8 right-[4%] hidden size-72 text-white opacity-[0.05] md:block" />
      <Container className="grid gap-10 py-14 md:grid-cols-3">
        <div>
          <Image src={wordmark} alt="OGSERC" sizes="142px" className="h-8 w-auto" />
          <p className="mt-6 text-lg leading-snug font-bold text-white">
            Ogun State Electricity Regulatory Commission
          </p>
          <p className="mt-3">{footerSummary}</p>
          <h2 id="footer-social" className="mt-6 font-semibold text-white">
            Follow us
          </h2>
          <ul aria-labelledby="footer-social" className="mt-2 flex flex-wrap gap-2">
            {socialLinks.map((link) => (
              <li key={link.network}>
                <a
                  href={link.href}
                  aria-label={`OGSERC on ${link.label}`}
                  className="flex size-11 items-center justify-center rounded-full bg-green-700 text-white hover:bg-green-500 hover:text-footer"
                >
                  <Icon name={link.network} className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-labelledby="footer-quick-links">
          <h2 id="footer-quick-links" className="text-lg font-bold text-white">
            Quick links
          </h2>
          <ul className="mt-3 space-y-1">
            {footerQuickLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className={`inline-flex min-h-10 items-center ${footerLink}`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-lg font-bold text-white">Contact us</h2>
          <address className="mt-3 space-y-3 not-italic">
            <p className="flex gap-3">
              <Icon name="mapPin" className="mt-0.5 size-5 shrink-0 text-gold-400" />
              <span>
                {contactDetails.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </p>
            <p className="flex gap-3">
              <Icon name="mail" className="mt-0.5 size-5 shrink-0 text-gold-400" />
              <a href={`mailto:${contactDetails.email}`} className={footerLink}>
                {contactDetails.email}
              </a>
            </p>
            <p className="flex gap-3">
              <Icon name="phone" className="mt-0.5 size-5 shrink-0 text-gold-400" />
              <a href={phoneHref(contactDetails.phone)} className={footerLink}>
                {contactDetails.phone}
              </a>
            </p>
          </address>
        </div>
      </Container>

      <div className="border-t border-footer-rule">
        <Container className="flex flex-col gap-4 py-6 text-sm lg:flex-row lg:items-center lg:justify-between">
          <p>
            © {new Date().getFullYear()} Ogun State Electricity Regulatory Commission. All rights
            reserved.
          </p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {legalLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className={`inline-flex min-h-10 items-center ${footerLink}`}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {/* Works without JavaScript: #top is the <body>. The floating button enhances it (D-043). */}
          <a
            href="#top"
            className={`inline-flex min-h-10 items-center gap-2 self-start font-semibold text-white lg:self-auto print:hidden ${footerLink}`}
          >
            <Icon name="arrowUp" className="size-4 text-gold-400" />
            Back to top
          </a>
        </Container>
      </div>
    </footer>
  )
}

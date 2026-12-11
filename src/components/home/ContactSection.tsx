import type { ReactNode } from 'react'

import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import { OfficeMap } from '@/components/ui/OfficeMap'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { hrefFor, routes } from '@/lib/navigation'
import { contactDetails as readContactDetails, phoneHref } from '@/lib/cms/content'

function Detail({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className}>
      <dt className="text-[0.8125rem] font-bold tracking-[0.08em] text-accent uppercase">
        {label}
      </dt>
      <dd className="mt-1.5 text-heading">{children}</dd>
    </div>
  )
}

/**
 * FR-WEB-02 contact, in the design's card (D-138): office, phone and email beside the click-to-load
 * map (D-058). The card is wider than the page's content column on desktop, as drawn.
 */
export async function ContactSection() {
  const contactDetails = await readContactDetails()
  return (
    <section
      data-reveal
      aria-labelledby="contact-heading"
      className="pt-10 pb-14 sm:pb-20 lg:pt-12"
    >
      <div className="mx-auto max-w-[85rem] px-3 sm:px-6 lg:px-10">
        <div className="rounded-[2rem] rounded-br-md bg-panel py-8 sm:rounded-[2.5rem] sm:rounded-br-md sm:py-10">
          <Container className="grid gap-8 lg:grid-cols-[1fr_minmax(0,37.5rem)] lg:items-center lg:gap-12">
            <div className="lg:py-4">
              <SectionHeading id="contact-heading" title="Contact us" size="display" />
              <dl className="grid gap-6 sm:grid-cols-2 sm:gap-x-12">
                <Detail label="Office" className="sm:col-span-2">
                  <span className="text-lg leading-7">
                    {contactDetails.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </span>
                </Detail>
                <Detail label="Phone">
                  <a
                    href={phoneHref(contactDetails.phone)}
                    className="text-xl font-bold underline-offset-4 hover:underline lg:text-[1.375rem]"
                  >
                    {contactDetails.phone}
                  </a>
                </Detail>
                <Detail label="Email">
                  <a
                    href={`mailto:${contactDetails.email}`}
                    className="text-xl font-bold break-all underline-offset-4 hover:underline lg:text-[1.375rem]"
                  >
                    {contactDetails.email}
                  </a>
                </Detail>
              </dl>
              <ButtonLink
                href={hrefFor(routes.contact)}
                className="mt-8 min-h-14 px-6 font-bold lg:mt-10"
              >
                Contact page
                <Icon name="arrowRight" className="size-5" />
              </ButtonLink>
            </div>
            <OfficeMap {...contactDetails.map} className="min-h-80 lg:min-h-[25rem]" />
          </Container>
        </div>
      </div>
    </section>
  )
}

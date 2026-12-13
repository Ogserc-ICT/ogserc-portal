import type { Metadata } from 'next'
import { connection } from 'next/server'
import type { ReactNode } from 'react'

import { ContactForm } from '@/components/contact/ContactForm'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody, cardClasses, iconTileClasses } from '@/components/layout/SectionBody'
import { Icon, type IconName } from '@/components/ui/Icon'
import { OfficeMap } from '@/components/ui/OfficeMap'
import { Panel } from '@/components/ui/Panel'
import { issueFormToken } from '@/lib/contact/form-token'
import { contactDetails as readContactDetails, phoneHref } from '@/lib/cms/content'
import { enquiryTypes } from '@/lib/contact/enquiry-types'

export const metadata: Metadata = {
  title: 'Contact us',
  description:
    'Contact the Ogun State Electricity Regulatory Commission: office address, phone, email, office hours and an enquiry form.',
}

const link = 'text-accent underline underline-offset-4'

function ContactRow({
  icon,
  label,
  children,
}: {
  icon: IconName
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex gap-4">
      <span aria-hidden="true" className={iconTileClasses}>
        <Icon name={icon} className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold tracking-wide text-kicker uppercase">{label}</p>
        <div className="mt-1 break-words">{children}</div>
      </div>
    </div>
  )
}

/**
 * SRS 6.12 Contact (FR-CNT-01, FR-CNT-02); layout agreed with the owner (D-059), restyled in D-144:
 * the office card first, then departments and hours, beside the form from 1024px; the map below.
 */
export default async function ContactPage() {
  const contactDetails = await readContactDetails()
  // Rendered per request: the form's spam check starts timing when the page is opened.
  await connection()
  const token = issueFormToken()

  return (
    <>
      <PageBand
        breadcrumbs={[{ label: 'Contact us' }]}
        eyebrow="Get in touch"
        titleId="contact-title"
        title={
          <>
            Contact <span className="text-emphasis">OGSERC</span>
          </>
        }
      >
        <p className="mt-4 max-w-2xl text-lg text-body">{contactDetails.introduction}</p>
      </PageBand>

      <SectionBody nav={null}>
        {/* Phones: office card, form, then departments and hours (owner, D-144). From 1024px the form
            fills the right column and the details stack on the left. */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8">
          <section
            aria-labelledby="head-office"
            className={`${cardClasses} p-6 lg:col-start-1 lg:row-start-1`}
          >
            <h2 id="head-office" className="text-lg font-bold text-heading">
              Head office
            </h2>
            <address className="mt-5 space-y-5 text-heading not-italic">
              <ContactRow icon="mapPin" label="Address">
                {contactDetails.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </ContactRow>
              <ContactRow icon="phone" label="Phone">
                <a href={phoneHref(contactDetails.phone)} className={`${link} text-lg font-bold`}>
                  {contactDetails.phone}
                </a>
              </ContactRow>
              <ContactRow icon="mail" label="General enquiries">
                <a href={`mailto:${contactDetails.email}`} className={`${link} text-lg font-bold`}>
                  {contactDetails.email}
                </a>
              </ContactRow>
            </address>
          </section>

          <section
            aria-labelledby="send-message"
            className={`${cardClasses} self-start p-6 sm:p-10 lg:col-start-2 lg:row-span-2 lg:row-start-1`}
          >
            <h2 id="send-message" className="text-2xl font-bold text-heading sm:text-3xl">
              Send a message
            </h2>
            <p className="mt-2 mb-8 text-muted">Fields marked (required) must be filled in.</p>
            <ContactForm token={token} inbox={contactDetails.email} enquiryTypes={enquiryTypes} />
          </section>

          <div className="space-y-6 self-start lg:col-start-1 lg:row-start-2">
            <Panel id="departments" title="Department contacts">
              <ul className="space-y-4">
                {contactDetails.departments.map((department) => (
                  <li
                    key={department.name}
                    className="rounded-2xl rounded-br-sm bg-surface-raised p-4"
                  >
                    <h3 className="text-sm font-semibold tracking-wide text-kicker uppercase">
                      {department.name}
                    </h3>
                    <a
                      href={`mailto:${department.email}`}
                      className={`mt-1 inline-block break-all ${link}`}
                    >
                      {department.email}
                    </a>
                    <p className="mt-2 text-sm text-muted">{department.description}</p>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel
              id="office-hours"
              title={
                <span className="flex items-center gap-2">
                  <Icon name="clock" className="size-5 text-accent" />
                  Office hours
                </span>
              }
            >
              <dl className="space-y-3">
                {contactDetails.officeHours.map((row) => (
                  <div key={row.days} className="flex flex-wrap justify-between gap-x-4">
                    <dt className="text-muted">{row.days}</dt>
                    <dd className="font-semibold text-heading">{row.hours}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          </div>
        </div>

        <section aria-labelledby="find-us">
          <h2 id="find-us" className="mb-4 text-2xl font-bold text-heading">
            Find us
          </h2>
          <OfficeMap {...contactDetails.map} className="min-h-80 sm:min-h-96" />
        </section>
      </SectionBody>
    </>
  )
}

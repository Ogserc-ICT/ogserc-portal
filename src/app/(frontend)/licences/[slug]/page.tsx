import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { PageBand } from '@/components/layout/PageBand'
import { AuthorisationFacts, typeText } from '@/components/licences/LicenceParts'
import { Container } from '@/components/ui/Container'
import { todayInLagos } from '@/lib/documents/consultation'
import { type LinkedDocument, findLicencee } from '@/lib/licences/store'
import { hrefFor, routes } from '@/lib/navigation'

// A licencee's profile (FR-LIC-02, D-109): published licencees only; any other address, a draft's
// included, is a 404. Every item is shown only when the record has it; nothing is filled in.

type Props = { params: Promise<{ slug: string }> }

async function load(params: Props['params']) {
  const profile = await findLicencee((await params).slug)
  if (!profile) notFound()
  return profile
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await load(params)
  return {
    title: profile.name,
    description: `${profile.name}: licences, permits and registrations in the OGSERC licence register.`,
  }
}

const linkClass = 'font-semibold text-accent underline underline-offset-4 hover:text-heading'

export default async function LicenceePage({ params }: Props) {
  const profile = await load(params)
  const today = todayInLagos()
  const contact = [profile.address, profile.location, profile.phone, profile.email, profile.website].some(Boolean)

  return (
    <>
      <PageBand
        breadcrumbs={[{ label: routes.licences.label, href: hrefFor(routes.licences) }, { label: profile.name }]}
        eyebrow="Licencee"
        titleId="licencee-title"
        title={profile.name}
      >
        {profile.shortName ? <p className="mt-4 text-lg text-body">{profile.shortName}</p> : null}
      </PageBand>

      <div className="bg-page py-8 text-body sm:py-12">
        <Container className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-8">
            <Section id="authorisations" title="Licences, permits and registrations">
              {profile.authorisations.length === 0 ? (
                <p className="rounded-3xl rounded-br-md border border-edge bg-surface p-6">None has been published yet.</p>
              ) : (
                <ul className="space-y-4">
                  {profile.authorisations.map((entry) => (
                    <li key={entry.key}>
                      <article aria-label={`${typeText(entry)}, ${entry.number}`} className="rounded-3xl rounded-br-md border border-edge bg-surface p-5 sm:p-6">
                        <h3 className="mb-3 text-lg font-bold text-heading">{typeText(entry)}</h3>
                        <AuthorisationFacts entry={entry} today={today} />
                      </article>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
            {profile.serviceArea ? (
              <Section id="service-area" title="Service area">
                <p className="whitespace-pre-line rounded-3xl rounded-br-md border border-edge bg-surface p-5 sm:p-6">{profile.serviceArea}</p>
              </Section>
            ) : null}
            {profile.orders.length > 0 ? <DocumentList id="related-orders" title="Related orders" documents={profile.orders} /> : null}
            {profile.documents.length > 0 ? <DocumentList id="regulatory-documents" title="Regulatory documents" documents={profile.documents} /> : null}
          </div>

          {profile.logo || contact ? (
            <aside aria-labelledby="contact-title" className="h-fit space-y-4 rounded-3xl rounded-br-md border border-edge bg-surface p-5 sm:p-6">
              {profile.logo ? (
                <Image src={profile.logo.image} alt={profile.logo.alt || `${profile.name} logo`} sizes="18rem" className="h-auto max-h-32 w-auto" />
              ) : null}
              <h2 id="contact-title" className="text-lg font-bold text-heading">
                Contact
              </h2>
              {contact ? (
                <dl className="space-y-3">
                  {profile.address ? <ContactItem term="Address"><span className="whitespace-pre-line">{profile.address}</span></ContactItem> : null}
                  {profile.location ? <ContactItem term="Location">{profile.location}</ContactItem> : null}
                  {profile.phone ? (
                    <ContactItem term="Phone">
                      <a href={`tel:${profile.phone.replace(/[^\d+]/g, '')}`} className={linkClass}>
                        {profile.phone}
                      </a>
                    </ContactItem>
                  ) : null}
                  {profile.email ? (
                    <ContactItem term="Email">
                      <a href={`mailto:${profile.email}`} className={`${linkClass} break-all`}>
                        {profile.email}
                      </a>
                    </ContactItem>
                  ) : null}
                  {profile.website ? (
                    <ContactItem term="Website">
                      <a href={profile.website} rel="noopener noreferrer" className={`${linkClass} break-all`}>
                        {profile.website.replace(/^https:\/\//, '')}
                      </a>
                    </ContactItem>
                  ) : null}
                </dl>
              ) : (
                <p className="text-muted">No contact details have been published.</p>
              )}
            </aside>
          ) : null}
        </Container>
      </div>
    </>
  )
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="text-2xl font-bold text-heading">
        {title}
      </h2>
      {children}
    </section>
  )
}

function ContactItem({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm font-semibold text-muted">{term}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function DocumentList({ id, title, documents }: { id: string; title: string; documents: LinkedDocument[] }) {
  return (
    <Section id={id} title={title}>
      <ul className="divide-y divide-edge rounded-3xl rounded-br-md border border-edge bg-surface">
        {documents.map((doc) => (
          <li key={doc.href} className="p-5">
            <Link href={doc.href} className={linkClass}>
              {doc.reference ? `${doc.reference}: ${doc.title}` : doc.title}
            </Link>
            {doc.status ? <span className="ml-2 text-sm text-muted">({doc.status})</span> : null}
          </li>
        ))}
      </ul>
    </Section>
  )
}

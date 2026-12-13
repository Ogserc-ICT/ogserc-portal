import Link from 'next/link'

import { RichText } from '@/components/content/RichText'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody, cardClasses } from '@/components/layout/SectionBody'
import { SideNav } from '@/components/layout/SideNav'
import { RegistrationGuide } from '@/components/licences/RegistrationGuide'
import { ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { licensingHref } from '@/lib/licences/register'
import type { LicensingCategory } from '@/lib/licences/store'
import { hrefFor, routes } from '@/lib/navigation'
import type { Page } from '@/payload-types'

// The Licensing & Registration page (FR-LICP-01 to FR-LICP-06, D-110, D-142). The categories are
// listed beside the chosen one's details; each category has its own address, so choosing one needs
// no JavaScript. On phones the list sits above the details as chips. Every detail shows only when
// staff have filled it in. The operator registration guide follows (D-128).

const PAGE = routes.licensing
const linkClasses = 'font-semibold text-accent underline underline-offset-4 hover:text-heading'

type Props = {
  categories: LicensingCategory[]
  current?: LicensingCategory
  /** Staff's text for the page (Pages entry `licensing-and-registration`), if published. */
  page?: Page | null
  /** This page's own path, so the registration guide's links stay on it. */
  basePath: string
  /** The registration guide's chosen activity, from the address. */
  activity?: string
}

export function LicensingView({ categories, current, page, basePath, activity }: Props) {
  const breadcrumbs = current
    ? [{ label: PAGE.label, href: hrefFor(PAGE) }, { label: current.title }]
    : [{ label: PAGE.label }]
  const nav =
    current && categories.length > 0 ? (
      <SideNav
        title="Licence categories"
        titleId="licence-categories"
        showTitle
        currentKey={current.slug}
        items={categories.map((category) => ({
          key: category.slug,
          href: licensingHref(category.slug),
          label: category.title,
        }))}
      />
    ) : null
  return (
    <>
      <PageBand breadcrumbs={breadcrumbs} eyebrow="Mandate" titleId="page-title" title={PAGE.label}>
        <p className="mt-4 max-w-2xl text-lg text-body">
          {page?.summary || 'The licences, permits and registrations OGSERC issues, what each requires, and how to apply.'}
        </p>
      </PageBand>

      <SectionBody nav={nav}>
        {page ? <RichText data={page.body} className="max-w-3xl space-y-4 text-lg leading-relaxed" /> : null}

        {current ? (
          <CategoryDetails category={current} />
        ) : (
          <p className={`p-5 sm:p-6 ${cardClasses}`}>
            The licence categories are being prepared. Please check back soon, or{' '}
            <Link href={hrefFor(routes.contact)} className={linkClasses}>
              contact OGSERC
            </Link>
            .
          </p>
        )}

        <RegistrationGuide basePath={basePath} activity={activity} />
        <HowToApply />
        <RelatedLinks fees={current?.fees?.link} />
      </SectionBody>
    </>
  )
}

function CategoryDetails({ category }: { category: LicensingCategory }) {
  const { description, requirements, applicationForm, guidelines, fees } = category
  return (
    <article aria-labelledby="category-title" className={`p-5 sm:p-8 ${cardClasses}`}>
      <h2 id="category-title" className="text-2xl font-bold text-heading sm:text-3xl">
        {category.title}
      </h2>
      {description ? <RichText data={description} className="mt-4 space-y-3 leading-relaxed" /> : null}

      {requirements.length > 0 ? (
        <section aria-labelledby="requirements-title" className="mt-8">
          <h3 id="requirements-title" className="text-lg font-bold text-heading">
            Requirements
          </h3>
          <ul className="mt-3 space-y-2">
            {requirements.map((item, index) => (
              <li key={index} className="flex gap-3">
                <Icon name="bolt" className="mt-1.5 size-4 shrink-0 text-accent" fill="currentColor" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {applicationForm || guidelines ? (
        <div className="mt-8 flex flex-wrap gap-3">
          {applicationForm ? <ButtonLink href={applicationForm.href}>{applicationForm.label}</ButtonLink> : null}
          {guidelines ? (
            <ButtonLink href={guidelines.href} variant="outline">
              {guidelines.label}
            </ButtonLink>
          ) : null}
        </div>
      ) : null}

      {fees ? (
        <section aria-labelledby="fees-title" className="mt-8">
          <h3 id="fees-title" className="text-lg font-bold text-heading">
            Fees
          </h3>
          {fees.text ? <p className="mt-2 whitespace-pre-line">{fees.text}</p> : null}
          {fees.link ? (
            <p className="mt-2">
              <Link href={fees.link.href} className={linkClasses}>
                {fees.link.label}
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}
    </article>
  )
}

const STEPS = [
  { title: 'Select the licence type', text: 'Choose the category that matches your activity from the list on this page.' },
  { title: 'Submit documents', text: 'Send the application form and the documents the requirements list.' },
  { title: 'Receive approval', text: 'If OGSERC approves the application, it issues the certificate, and the holder is added to the licence register.' },
]

/** The three steps of FR-LICP-03. */
function HowToApply() {
  return (
    <section aria-labelledby="how-to-apply" className={`p-5 sm:p-8 ${cardClasses}`}>
      <h2 id="how-to-apply" className="text-2xl font-bold text-heading">
        How to apply
      </h2>
      <ol className="mt-5 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="rounded-2xl rounded-br-sm bg-surface-raised p-4">
            <p className="flex items-center gap-3 font-semibold text-heading">
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold-400 font-extrabold text-green-900">
                {index + 1}
              </span>
              {step.title}
            </p>
            <p className="mt-2">
              {step.text}
              {index === 1 ? (
                <>
                  {' '}
                  <Link href={`${hrefFor(routes.forms)}#how-to-submit`} className={linkClasses}>
                    How to submit
                  </Link>
                </>
              ) : null}
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** FR-LICP-05: the register, verification and, where given, the chosen category's fees. */
function RelatedLinks({ fees }: { fees?: { href: string; label: string } }) {
  const links = [
    { href: hrefFor(routes.licences), label: 'See the licence register' },
    { href: hrefFor(routes.licenceVerification), label: 'Verify a licence, permit or registration' },
    ...(fees ? [fees] : []),
  ]
  return (
    <nav aria-labelledby="licensing-links">
      <h2 id="licensing-links" className="text-xl font-bold text-heading">
        Related
      </h2>
      <ul className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
        {links.map((link) => (
          <li key={link.href + link.label}>
            <Link href={link.href} className={`inline-flex min-h-11 items-center gap-2 ${linkClasses}`}>
              <Icon name="arrowRight" className="size-4 shrink-0" />
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

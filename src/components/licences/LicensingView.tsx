import Link from 'next/link'

import { RichText } from '@/components/content/RichText'
import { PageBand } from '@/components/layout/PageBand'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import { licensingHref } from '@/lib/licences/register'
import type { LicensingCategory } from '@/lib/licences/store'
import { hrefFor, routes } from '@/lib/navigation'
import type { Page } from '@/payload-types'

// The Licensing & Registration page (FR-LICP-01 to FR-LICP-05, D-110). The categories are listed
// beside the chosen one's details; each category has its own address, so choosing one needs no
// JavaScript. On phones the list sits above the details. Every detail shows only when staff have
// filled it in.

const PAGE = routes.licensing
const linkClasses = 'font-semibold text-green-700 underline underline-offset-4 hover:text-green-900'


type Props = {
  categories: LicensingCategory[]
  current?: LicensingCategory
  /** Staff's text for the page (Pages entry `licensing-and-registration`), if published. */
  page?: Page | null
}

export function LicensingView({ categories, current, page }: Props) {
  const breadcrumbs = current
    ? [{ label: PAGE.label, href: hrefFor(PAGE) }, { label: current.title }]
    : [{ label: PAGE.label }]
  return (
    <>
      <PageBand breadcrumbs={breadcrumbs} eyebrow="Mandate" titleId="page-title" title={PAGE.label}>
        <p className="mt-4 max-w-2xl text-lg text-green-50">
          {page?.summary || 'The licences, permits and registrations OGSERC issues, what each requires, and how to apply.'}
        </p>
      </PageBand>

      <div className="bg-green-50 py-10 sm:py-14">
        <Container className="space-y-10">
          {page ? <RichText data={page.body} className="max-w-3xl space-y-4 text-lg leading-relaxed" /> : null}

          {current ? (
            <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
              <CategoryNav categories={categories} currentSlug={current.slug} />
              <CategoryDetails category={current} />
            </div>
          ) : (
            <p className="rounded-lg border border-line bg-white p-5 sm:p-6">
              The licence categories are being prepared. Please check back soon, or{' '}
              <Link href={hrefFor(routes.contact)} className={linkClasses}>
                contact OGSERC
              </Link>
              .
            </p>
          )}

          <HowToApply />
          <RelatedLinks fees={current?.fees?.link} />
        </Container>
      </div>
    </>
  )
}

function CategoryNav({ categories, currentSlug }: { categories: LicensingCategory[]; currentSlug: string }) {
  return (
    <nav aria-labelledby="licence-categories" className="min-w-0">
      <h2 id="licence-categories" className="text-xs font-semibold tracking-widest text-ink-muted uppercase">
        Licence categories
      </h2>
      <ul className="mt-3 space-y-1">
        {categories.map((category) => {
          const isCurrent = category.slug === currentSlug
          return (
            <li key={category.slug}>
              <Link
                href={licensingHref(category.slug)}
                aria-current={isCurrent ? 'page' : undefined}
                className={`flex min-h-11 items-center justify-between gap-3 rounded-lg px-4 py-2 text-sm ${
                  isCurrent
                    ? 'bg-green-900 font-semibold text-white'
                    : 'border border-line bg-white text-ink hover:bg-green-100 lg:border-transparent lg:bg-transparent'
                }`}
              >
                {category.title}
                <Icon name="arrowRight" className="size-4 shrink-0" />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function CategoryDetails({ category }: { category: LicensingCategory }) {
  const { description, requirements, applicationForm, guidelines, fees } = category
  return (
    <article aria-labelledby="category-title" className="min-w-0 rounded-lg border border-line bg-white p-5 sm:p-8">
      <h2 id="category-title" className="text-2xl font-bold text-green-900">
        {category.title}
      </h2>
      {description ? <RichText data={description} className="mt-4 space-y-3 leading-relaxed" /> : null}

      {requirements.length > 0 ? (
        <section aria-labelledby="requirements-title" className="mt-8">
          <h3 id="requirements-title" className="text-lg font-bold text-green-900">
            Requirements
          </h3>
          <ul className="mt-3 space-y-2">
            {requirements.map((item, index) => (
              <li key={index} className="flex gap-3">
                <Icon name="bolt" className="mt-1.5 size-4 shrink-0 text-green-700" fill="currentColor" />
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
          <h3 id="fees-title" className="text-lg font-bold text-green-900">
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
    <section aria-labelledby="how-to-apply" className="rounded-lg border-2 border-green-700 bg-white p-5 sm:p-8">
      <h2 id="how-to-apply" className="text-2xl font-bold text-green-900">
        How to apply
      </h2>
      <ol className="mt-5 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="rounded-lg bg-green-50 p-4">
            <p className="flex items-center gap-3 font-semibold text-green-900">
              <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-green-900 text-white">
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
      <h2 id="licensing-links" className="text-xl font-bold text-green-900">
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

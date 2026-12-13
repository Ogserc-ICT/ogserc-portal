import type { Metadata } from 'next'
import Link from 'next/link'

import { RichText } from '@/components/content/RichText'
import { InstrumentNav } from '@/components/documents/InstrumentNav'
import { PageBand } from '@/components/layout/PageBand'
import { BankAccounts } from '@/components/notices/BankAccounts'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import { buttonClasses } from '@/components/ui/Button'
import { contactDetails, findNotice, findPage, noticeHref } from '@/lib/cms/content'
import { FORMS_PATH, byReference, documentHref, documentsInCategory, downloadLabel, findDocument } from '@/lib/documents/store'
import type { RegulatoryDocument } from '@/lib/documents/types'
import { formatDate } from '@/lib/format-date'
import { REGISTRATION_GUIDE_SLUG, REGISTRATION_NOTICE_SLUG, formsSubmission } from '@/lib/forms/submission'
import { hrefFor, routes } from '@/lib/navigation'

const category = routes.forms
const ORDER_PATH = routes.ordersAndDirectives.path
const ORDER_SLUG = 'ogserc-ord-2026-001'

/** The Commission's name above the guide's title, as on Form REG-GUIDE. */
const GUIDE_ORGANISATION = 'OGUN STATE ELECTRICITY REGULATORY COMMISSION'
/** The guide's column headings, as on Form REG-GUIDE. */
const COLUMNS = { category: 'Cat.', whoRegisters: 'Who registers', form: 'Form', fee: 'Fee' }

type Guide = NonNullable<Awaited<ReturnType<typeof findPage>>>

export const metadata: Metadata = {
  title: category.label,
  description:
    'Registration forms REG-01A to REG-01K under the OGSERC Commencement and Registration Order, 2026, with the guide to choosing your form.',
}

/**
 * Regulatory Instruments > Forms (D-063, D-103): the selection guide, then the forms with one
 * download each, then how to submit. Everything comes from the CMS: the forms are documents in the
 * Forms category (a registration form also holds its guide row: Schedule 3 category and fee), and
 * the guide's title, subtitle and rules are a page. Each part is left out while it is unpublished.
 */
export default async function FormsPage() {
  const [order, guide, documents] = await Promise.all([
    // The Order, linked if it is published (D-102).
    findDocument(ORDER_PATH, ORDER_SLUG),
    findPage(REGISTRATION_GUIDE_SLUG),
    documentsInCategory(FORMS_PATH),
  ])
  const forms = [...documents].sort(byReference)
  const registration = forms.filter((form) => form.registration)
  const others = forms.filter((form) => !form.registration)

  return (
    <>
      <PageBand
        breadcrumbs={[
          {
            label: routes.regulatoryInstruments.label,
            href: hrefFor(routes.regulatoryInstruments),
          },
          { label: category.label },
        ]}
        eyebrow="Regulatory instruments"
        titleId="category-title"
        title={category.label}
      >
        <p className="mt-4 max-w-2xl text-lg text-body">
          Registration forms under{' '}
          {order ? (
            <Link href={documentHref(order)} className="font-semibold underline underline-offset-4">
              Order {order.reference}
            </Link>
          ) : (
            'Order OGSERC/ORD/2026/001'
          )}
          : use the guide below to find your form, then download it.
        </p>
      </PageBand>

      <div className="bg-page py-8 text-body sm:py-12">
        <Container className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
          <InstrumentNav currentPath={category.path} />
          <div className="min-w-0 space-y-10">
            {guide && registration.length > 0 ? <SelectionGuide guide={guide} forms={registration} /> : null}
            <FormList id="forms-title" title="Registration forms" forms={registration} />
            <FormList id="other-forms-title" title="Other forms" forms={others} />
            {forms.length === 0 ? (
              <p className="rounded-3xl rounded-br-md border border-edge bg-surface text-body p-5">No forms have been published yet.</p>
            ) : null}
            <HowToSubmit effectiveDate={order?.effectiveDate} />
          </div>
        </Container>
      </div>
    </>
  )
}

/**
 * The guide, exactly as docs/source/registration-guide.md. Its table is made from the registration
 * forms' own rows, in reference order, so a fee changed on a form changes here too. On phones each
 * row is a card.
 */
function SelectionGuide({ guide, forms }: { guide: Guide; forms: RegulatoryDocument[] }) {
  return (
    <section
      aria-labelledby="guide-title"
      className="rounded-3xl rounded-br-md border border-edge bg-surface text-body p-5 sm:p-8"
    >
      <p className="text-sm font-semibold tracking-wide text-muted">{GUIDE_ORGANISATION}</p>
      <h2 id="guide-title" className="mt-2 text-2xl font-bold text-heading">
        {guide.title}
      </h2>

      {/*
        Explicit table roles keep the table semantics when phones change the display to blocks
        (some browsers drop them otherwise). The header row stays for screen readers only there.
      */}
      <table role="table" className="mt-4 block w-full text-left sm:table">
        {guide.summary ? (
          <caption className="block text-left text-muted italic sm:table-caption">
            {guide.summary}
          </caption>
        ) : null}
        <thead role="rowgroup" className="sr-only sm:not-sr-only sm:table-header-group">
          <tr role="row" className="border-b-2 border-accent">
            <th role="columnheader" scope="col" className="py-3 pr-4 font-semibold">
              <abbr title="Category" className="no-underline">
                {COLUMNS.category}
              </abbr>
            </th>
            <th role="columnheader" scope="col" className="py-3 pr-4 font-semibold">
              {COLUMNS.whoRegisters}
            </th>
            <th role="columnheader" scope="col" className="py-3 pr-4 font-semibold">
              {COLUMNS.form}
            </th>
            <th role="columnheader" scope="col" className="py-3 font-semibold whitespace-nowrap">
              {COLUMNS.fee}
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="mt-4 block space-y-3 sm:table-row-group sm:space-y-0">
          {forms.map((form) => (
            <tr
              key={form.slug}
              role="row"
              className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-edge p-4 sm:table-row sm:rounded-none sm:border-0 sm:border-b sm:p-0"
            >
              <th
                role="rowheader"
                scope="row"
                className="row-span-3 text-2xl font-bold text-heading sm:py-3 sm:pr-4 sm:align-top sm:text-base"
              >
                {form.registration?.scheduleCategory}
              </th>
              <td role="cell" className="sm:py-3 sm:pr-4 sm:align-top">
                <CellLabel>{COLUMNS.whoRegisters}</CellLabel>
                {form.description}
              </td>
              <td role="cell" className="sm:py-3 sm:pr-4 sm:align-top sm:whitespace-nowrap">
                <CellLabel>{COLUMNS.form}</CellLabel>
                <a
                  href={`#${form.slug}`}
                  className="font-semibold text-accent underline underline-offset-4"
                >
                  {form.reference}
                </a>
              </td>
              <td role="cell" className="font-semibold sm:py-3 sm:align-top sm:whitespace-nowrap">
                <CellLabel>{COLUMNS.fee}</CellLabel>
                {form.registration?.fee}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <PaymentDetails />

      {/* The rules for choosing, under their own heading, as staff keep them in the page. */}
      <RichText data={guide.body} className="mt-8 space-y-3" />
    </section>
  )
}

/**
 * The bank accounts from the registration notice, set apart from the guide's own text (it is not
 * part of Form REG-GUIDE) and placed before the rules at the owner's request (D-066). Read from the
 * notice in the CMS (D-096), so a correction there shows here too; left out if the notice is not
 * published or has no accounts.
 */
async function PaymentDetails() {
  const notice = await findNotice(REGISTRATION_NOTICE_SLUG)
  const accounts = notice?.payment?.accounts ?? []
  if (!notice || accounts.length === 0) return null
  const issued = (notice.issuedDate ?? notice.postedDate).slice(0, 10)
  return (
    <section
      aria-labelledby="payment-details"
      className="mt-8 rounded-3xl rounded-br-md border-2 border-gold-400 bg-surface-raised p-4 sm:p-6"
    >
      <h3 id="payment-details" className="text-xl font-bold text-heading">
        Payment details
      </h3>
      <p className="mt-2 mb-4">
        From OGSERC&apos;s{' '}
        <Link
          href={noticeHref(notice)}
          className="font-semibold text-accent underline underline-offset-4"
        >
          public notice of {formatDate(issued)}
        </Link>
        :
      </p>
      <BankAccounts accounts={accounts} />
    </section>
  )
}

/** A cell's column name, shown on phones only; screen readers already hear the column header. */
function CellLabel({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="block text-xs font-semibold text-muted sm:hidden">
      {children}
    </span>
  )
}

function FormList({ id, title, forms }: { id: string; title: string; forms: RegulatoryDocument[] }) {
  if (forms.length === 0) return null
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-2xl font-bold text-heading">
        {title}
      </h2>
      <ol className="mt-4 space-y-4">
        {forms.map((form) => (
          <li key={form.slug}>
            <FormEntry form={form} />
          </li>
        ))}
      </ol>
    </section>
  )
}

/** One form, at its anchor (`#reg-01c`), with its one download. */
function FormEntry({ form }: { form: RegulatoryDocument }) {
  return (
    <article
      id={form.slug}
      aria-labelledby={`${form.slug}-title`}
      className="scroll-mt-6 rounded-3xl rounded-br-md border border-edge bg-surface text-body p-5 sm:p-6"
    >
      {form.registration ? (
        <p className="text-sm font-semibold text-muted">
          Category {form.registration.scheduleCategory}
        </p>
      ) : null}
      <h3 id={`${form.slug}-title`} className="mt-1 text-lg font-bold text-heading">
        {form.reference ? `${form.reference}: ${form.title}` : form.title}
      </h3>
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
        <dt className="text-muted">Who it is for</dt>
        <dd>{form.description}</dd>
        {form.registration?.fee ? (
          <>
            <dt className="text-muted">Fee</dt>
            <dd className="font-semibold">{form.registration.fee}</dd>
          </>
        ) : null}
        {form.version ? (
          <>
            <dt className="text-muted">Version</dt>
            <dd>{form.version}</dd>
          </>
        ) : null}
      </dl>
      <a
        href={form.file.href}
        download={form.file.downloadName}
        className={buttonClasses('secondary', 'mt-5 text-left')}
      >
        <Icon name="download" className="size-4 shrink-0" />
        {downloadLabel(form)}
      </a>
    </article>
  )
}

async function HowToSubmit({ effectiveDate }: { effectiveDate?: string }) {
  const { registry, email, contactPerson } = formsSubmission
  const { officeHours } = await contactDetails()
  return (
    <section
      aria-labelledby="how-to-submit"
      className="rounded-3xl rounded-br-md border-2 border-accent bg-surface text-body p-5 sm:p-8"
    >
      <h2 id="how-to-submit" className="text-2xl font-bold text-heading">
        How to submit
      </h2>
      <p className="mt-3">Submit your completed form in one of these two ways:</p>
      <ol className="mt-4 grid gap-4 sm:grid-cols-2">
        <li className="rounded-lg bg-surface-raised p-4">
          <p className="flex items-center gap-2 font-semibold text-heading">
            <Icon name="mapPin" className="size-5 shrink-0" />
            By hand at the Commission&apos;s Registry
          </p>
          <p className="mt-2">{registry}</p>
          <dl className="mt-3 space-y-1 text-sm">
            {officeHours.map((row) => (
              <div key={row.days} className="flex flex-wrap justify-between gap-x-4">
                <dt className="text-muted">{row.days}</dt>
                <dd className="font-semibold">{row.hours}</dd>
              </div>
            ))}
          </dl>
        </li>
        <li className="rounded-lg bg-surface-raised p-4">
          <p className="flex items-center gap-2 font-semibold text-heading">
            <Icon name="mail" className="size-5 shrink-0" />
            By email
          </p>
          <p className="mt-2">
            <a
              href={`mailto:${email}`}
              className="font-semibold break-all text-accent underline underline-offset-4"
            >
              {email}
            </a>
          </p>
        </li>
      </ol>
      <dl className="mt-6 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
        {effectiveDate ? (
          <>
            <dt className="text-muted">Effective date</dt>
            <dd>
              <time dateTime={effectiveDate}>{formatDate(effectiveDate)}</time>
            </dd>
          </>
        ) : null}
        {contactPerson ? (
          <>
            <dt className="text-muted">Contact person</dt>
            <dd>{contactPerson}</dd>
          </>
        ) : null}
      </dl>
    </section>
  )
}

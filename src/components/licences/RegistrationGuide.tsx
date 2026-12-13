import Link from 'next/link'
import type { ReactNode } from 'react'

import { RichText } from '@/components/content/RichText'
import { cardClasses } from '@/components/layout/SectionBody'
import { BankAccounts } from '@/components/notices/BankAccounts'
import { buttonClasses } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { contactDetails, findNotice, findPage, noticeHref, phoneHref, registrationNotice } from '@/lib/cms/content'
import { FORMS_PATH, byReference, documentsInCategory, downloadLabel, fileSummary } from '@/lib/documents/store'
import type { RegulatoryDocument } from '@/lib/documents/types'
import { formatDate } from '@/lib/format-date'
import { REGISTRATION_GUIDE_SLUG, REGISTRATION_NOTICE_SLUG, formsSubmission } from '@/lib/forms/submission'
import { hrefFor, routes } from '@/lib/navigation'

// The operator registration guide on the Licensing & Registration page (FR-LICP-06, D-128, D-142).
// The visitor picks an activity and sees its pack: the form to download, the fee and where to pay
// it, and how to submit. It is made of plain links (`?activity=reg-01c#register`): no form, no data
// sent, no payment. Everything comes from the CMS: the registration forms (each holds its Schedule 3
// category and fee), the selection guide's rules, the registration notice's bank accounts as the
// notice lists them, and the deadline from the site settings.

export const GUIDE_ID = 'register'
const ACTIVITY_PATTERN = /^[a-z0-9-]{1,40}$/

/** The chosen activity from the address, if it is shaped like a form's slug. */
export function parseActivity(params: Record<string, string | string[] | undefined>): string | undefined {
  const value = params.activity
  return typeof value === 'string' && ACTIVITY_PATTERN.test(value) ? value : undefined
}

const linkClass = 'font-semibold text-accent underline underline-offset-4 hover:text-heading'
const kicker = 'text-xs font-bold tracking-widest text-kicker uppercase'

type Props = {
  /** The page the guide is on, so its links stay there. */
  basePath: string
  activity?: string
}

export async function RegistrationGuide({ basePath, activity }: Props) {
  const [documents, guide, deadline] = await Promise.all([
    documentsInCategory(FORMS_PATH),
    findPage(REGISTRATION_GUIDE_SLUG),
    registrationNotice(),
  ])
  const forms = documents.filter((form) => form.registration).sort(byReference)
  if (forms.length === 0) return null
  const chosen = forms.find((form) => form.slug === activity)

  return (
    <section id={GUIDE_ID} aria-labelledby="register-title" className="scroll-mt-6 space-y-6">
      <div>
        <p className={kicker}>Register as an operator</p>
        <h2 id="register-title" className="mt-2 text-2xl font-bold text-heading sm:text-3xl">
          {chosen ? 'Your registration pack' : 'Which best describes you?'}
        </h2>
        {chosen ? null : <p className="mt-3 max-w-2xl">Pick your activity. We will show your form, fee and where to pay.</p>}
      </div>
      <Steps current={chosen ? 2 : 1} />
      {chosen ? (
        <Pack form={chosen} basePath={basePath} deadline={deadline} />
      ) : (
        <>
          <ActivityList forms={forms} basePath={basePath} />
          {guide ? (
            <div className="rounded-3xl rounded-br-md bg-surface-raised p-5 sm:p-6">
              <p className={kicker}>Not sure?</p>
              <RichText data={guide.body} className="mt-2 space-y-3" />
            </div>
          ) : null}
          {deadline ? (
            <p className="font-semibold text-accent">
              Registration deadline: <time dateTime={deadline.deadline}>{formatDate(deadline.deadline)}</time>
            </p>
          ) : null}
        </>
      )}
    </section>
  )
}

const STEPS = ['Choose', 'Download and pay', 'Submit']

/** Where the visitor is: a bar for each step, gold up to the current one. */
function Steps({ current }: { current: number }) {
  return (
    <ol aria-label="Steps" className="grid grid-cols-3 gap-2 sm:gap-3">
      {STEPS.map((step, index) => {
        const number = index + 1
        return (
          <li key={step} aria-current={number === current ? 'step' : undefined} className="text-sm">
            <span aria-hidden="true" className={`block h-1.5 rounded-full ${number <= current ? 'bg-gold-400' : 'bg-surface-tag'}`} />
            <span className={`mt-2 block ${number === current ? 'font-bold text-heading' : 'text-muted'}`}>
              {number} {step}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

const activityHref = (basePath: string, form: RegulatoryDocument) => `${basePath}?activity=${form.slug}#${GUIDE_ID}`

function CategoryTile({ category, large = false }: { category: string; large?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-xl rounded-br-sm font-extrabold text-green-900 ${
        large ? 'size-11 bg-gold-400 text-lg' : 'size-10 bg-mint-400'
      }`}
    >
      {category}
    </span>
  )
}

/**
 * One link a category, A to K, with who it is for and its fee. Some descriptions are long, so on
 * phones the fee goes under the description; from 640px it sits on the right, as in the design.
 */
function ActivityList({ forms, basePath }: { forms: RegulatoryDocument[]; basePath: string }) {
  return (
    <ul aria-label="Activities" className="grid gap-3 xl:grid-cols-2">
      {forms.map((form) => {
        const { scheduleCategory, fee } = form.registration!
        return (
          <li key={form.slug}>
            <Link
              href={activityHref(basePath, form)}
              className={`flex h-full min-h-16 items-center gap-4 p-4 transition hover:border-gold-400 hover:bg-surface-raised ${cardClasses}`}
            >
              <CategoryTile category={scheduleCategory} />
              <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
                <span className="block font-semibold text-heading sm:flex-1">
                  <span className="sr-only">{`Category ${scheduleCategory}: `}</span>
                  {form.description}
                </span>
                {fee ? (
                  <span className="mt-1 flex items-baseline gap-1.5 sm:mt-0 sm:block sm:shrink-0 sm:text-right">
                    <span className="sr-only">, fee </span>
                    <span className="block font-extrabold text-heading tabular-nums">{fee}</span>
                    <span aria-hidden="true" className="block text-xs text-muted">
                      fee
                    </span>
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

type Deadline = Awaited<ReturnType<typeof registrationNotice>>

async function Pack({ form, basePath, deadline }: { form: RegulatoryDocument; basePath: string; deadline: Deadline }) {
  const { scheduleCategory, fee } = form.registration!
  const [notice, contact] = await Promise.all([findNotice(REGISTRATION_NOTICE_SLUG), contactDetails()])
  const accounts = notice?.payment?.accounts ?? []

  return (
    <>
      <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4 sm:px-6 ${cardClasses}`}>
        <p className="flex items-center gap-3 font-bold text-heading">
          <CategoryTile category={scheduleCategory} large />
          <span>
            <span className="sr-only">{`Category ${scheduleCategory}: `}</span>
            {form.description}
          </span>
        </p>
        <Link href={`${basePath}#${GUIDE_ID}`} className={`inline-flex min-h-11 items-center ${linkClass}`}>
          Change<span className="sr-only"> activity</span>
        </Link>
      </div>

      <ol className="space-y-4">
        <PackStep number={1} id="pack-download" title="Download your form">
          <p className="text-sm text-muted">{[form.reference, fileSummary(form)].join(' · ')}</p>
          <a
            href={form.file.href}
            download={form.file.downloadName}
            aria-label={downloadLabel(form)}
            className={buttonClasses('primary', 'mt-4 w-full sm:w-auto')}
          >
            Download {form.reference}
            <Icon name="download" className="size-5 shrink-0" />
          </a>
        </PackStep>

        <PackStep number={2} id="pack-pay" title={fee ? `Pay ${fee}` : 'Pay the fee'}>
          {notice && accounts.length > 0 ? (
            <>
              <p className="mb-4">
                Pay into OGSERC&apos;s accounts, as listed in its{' '}
                <Link href={noticeHref(notice)} className={linkClass}>
                  public notice of {formatDate((notice.issuedDate ?? notice.postedDate).slice(0, 10))}
                </Link>
                :
              </p>
              <BankAccounts accounts={accounts} />
            </>
          ) : (
            <p>
              The payment details have not been published yet. Please{' '}
              <Link href={hrefFor(routes.contact)} className={linkClass}>
                contact OGSERC
              </Link>{' '}
              before you pay.
            </p>
          )}
        </PackStep>

        <PackStep number={3} id="pack-submit" title="Submit your form">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className={kicker}>In person</p>
              <p className="mt-1">{formsSubmission.registry}</p>
              {contact.officeHours.length > 0 ? (
                <dl className="mt-2 space-y-1 text-sm">
                  {contact.officeHours.map((row) => (
                    <div key={row.days} className="flex flex-wrap gap-x-2">
                      <dt className="text-muted">{row.days}</dt>
                      <dd className="font-semibold">{row.hours}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
            <div>
              <p className={kicker}>By email</p>
              <p className="mt-1">
                <a href={`mailto:${formsSubmission.email}`} className={`break-all ${linkClass}`}>
                  {formsSubmission.email}
                </a>
              </p>
              <p className="mt-1 text-sm text-muted">Attach your completed form.</p>
            </div>
          </div>
        </PackStep>
      </ol>

      {fee || deadline ? (
        <dl className="grid gap-5 rounded-3xl rounded-br-md bg-surface-raised p-5 sm:grid-cols-2 sm:p-6">
          {fee ? (
            <div>
              <dt className={kicker}>Your fee</dt>
              <dd className="mt-1 text-3xl font-extrabold text-heading tabular-nums sm:text-4xl">{fee}</dd>
            </div>
          ) : null}
          {deadline ? (
            <div>
              <dt className={kicker}>Deadline</dt>
              <dd className="mt-1 text-lg font-bold text-heading">
                <time dateTime={deadline.deadline}>{formatDate(deadline.deadline)}</time>
                {` · ${daysLeftText(deadline.daysLeft)}`}
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}

      {contact.phone || contact.email ? (
        <p className="text-sm">
          Stuck?{' '}
          {contact.phone ? (
            <>
              Call{' '}
              <a href={phoneHref(contact.phone)} className={linkClass}>
                {contact.phone}
              </a>
            </>
          ) : null}
          {contact.phone && contact.email ? ' or email ' : contact.email ? 'Email ' : null}
          {contact.email ? (
            <a href={`mailto:${contact.email}`} className={`break-all ${linkClass}`}>
              {contact.email}
            </a>
          ) : null}
          .
        </p>
      ) : null}
    </>
  )
}

export const daysLeftText = (days: number): string =>
  days === 0 ? 'last day today' : `${days} ${days === 1 ? 'day' : 'days'} left`

function PackStep({ number, id, title, children }: { number: number; id: string; title: string; children: ReactNode }) {
  return (
    <li className={`p-5 sm:p-6 ${cardClasses}`}>
      <h3 id={id} className="flex items-center gap-3 text-xl font-bold text-heading">
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gold-400 text-base font-extrabold text-green-900">
          {number}
        </span>
        <span>
          <span className="sr-only">{`Step ${number}: `}</span>
          {title}
        </span>
      </h3>
      <div className="mt-4">{children}</div>
    </li>
  )
}

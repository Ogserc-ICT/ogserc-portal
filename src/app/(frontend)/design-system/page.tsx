import type { Metadata } from 'next'
import Link from 'next/link'

import { DocumentCard } from '@/components/documents/DocumentCard'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { ThemeSwitch } from '@/components/layout/ThemeSwitch'
import { Badge, documentStatusTone } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Callout } from '@/components/ui/Callout'
import { Card, ImagePlaceholder } from '@/components/ui/Card'
import { Container } from '@/components/ui/Container'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { Icon } from '@/components/ui/Icon'
import { Panel } from '@/components/ui/Panel'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { tableClasses as tc } from '@/components/ui/table'
import type { RegulatoryDocument } from '@/lib/documents/types'
import { PENDING_PATH } from '@/lib/navigation'

// Review page for OGSERC's design-system approval (SRS 2.5). Not linked from the site and not
// indexed. Remove before launch (docs/RUNBOOK.md launch checklist; D-031).
export const metadata: Metadata = {
  title: 'Design system (review)',
  robots: { index: false, follow: false },
}

// Values are defined only in globals.css; contrast ratios are from D-024.
const swatches = [
  {
    name: 'green-900',
    bg: 'bg-green-900',
    role: 'Darkest green: utility bar, hero, footer',
    ratio: 'White text 11.7:1',
  },
  {
    name: 'green-700',
    bg: 'bg-green-700',
    role: 'Deep green: links, menu bar, secondary buttons',
    ratio: 'White text 5.9:1; as text on white 5.9:1',
  },
  {
    name: 'green-500',
    bg: 'bg-green-500',
    role: 'Mid green: icons, borders, large text only',
    ratio:
      'On white 3.5:1 (large text and non-text only). Never a background behind text: ink on it is 3.2:1',
  },
  {
    name: 'green-300',
    bg: 'bg-green-300',
    role: 'Light green: highlights and tints',
    ratio: 'Ink text 6.3:1',
  },
  {
    name: 'green-50',
    bg: 'bg-green-50',
    role: 'Section background (derived)',
    ratio: 'Ink text 10.1:1',
  },
  {
    name: 'gold-400',
    bg: 'bg-gold-400',
    role: 'Gold: buttons and accents. Never text on white',
    ratio: 'Ink text 7.5:1; on white 1.5:1 (not allowed)',
  },
  {
    name: 'ink',
    bg: 'bg-ink',
    role: 'Dark olive-brown from the full logo lockup: body text, text on gold',
    ratio: 'On white 11.1:1',
  },
  {
    name: 'ink-muted',
    bg: 'bg-ink-muted',
    role: 'Secondary text (derived)',
    ratio: 'On white 7.4:1',
  },
  {
    name: 'danger',
    bg: 'bg-danger',
    role: 'Errors and revoked status (derived)',
    ratio: 'On white 6.6:1',
  },
]

// The redesign's theme roles (D-129, D-135). Each role has a light and a dark value; ratios are
// against the role's usual background in that theme (tests/unit/theme-tokens.spec.ts).
const roles = [
  { name: 'page', use: 'Page background' },
  { name: 'surface', use: 'Cards and tiles' },
  { name: 'surface-raised', use: 'Highlighted rows, the header bar' },
  { name: 'surface-tag', use: 'Tags and chips' },
  { name: 'panel', use: 'Feature panels (contact)' },
  { name: 'heading', use: 'Headings. Light 14.2:1 on surface; dark 13.4:1' },
  { name: 'body', use: 'Body text. Light 14.2:1; dark 10.8:1' },
  { name: 'muted', use: 'Secondary text, dates. Light 5.8:1; dark 6.8:1' },
  { name: 'accent', use: 'Links, labels. Light 5.9:1; dark 8.0:1' },
  { name: 'emphasis', use: 'Eyebrows, hero highlight. Light green; dark gold 11.3:1' },
  { name: 'edge', use: 'Card borders (decorative)' },
  { name: 'divider', use: 'Rules between rows (decorative)' },
  { name: 'control', use: 'Form control borders: 3:1 or more in both themes' },
] as const

const roleBg: Record<(typeof roles)[number]['name'], string> = {
  page: 'bg-page',
  surface: 'bg-surface',
  'surface-raised': 'bg-surface-raised',
  'surface-tag': 'bg-surface-tag',
  panel: 'bg-panel',
  heading: 'bg-heading',
  body: 'bg-body',
  muted: 'bg-muted',
  accent: 'bg-accent',
  emphasis: 'bg-emphasis',
  edge: 'bg-edge',
  divider: 'bg-divider',
  control: 'bg-control',
}

/** One theme's roles in use: the same markup, with data-theme deciding every colour. */
function ThemeSample({ theme }: { theme: 'light' | 'dark' }) {
  return (
    <div
      data-theme={theme}
      data-testid={`theme-sample-${theme}`}
      className="space-y-5 rounded-[28px] rounded-br-md bg-page p-5 text-body sm:p-6"
    >
      <p className="text-xs font-bold tracking-widest text-emphasis uppercase">
        {theme === 'light' ? 'Light theme' : 'Dark theme'}
      </p>
      <p className="text-2xl font-extrabold text-heading">Section heading</p>
      <p>Body text in the {theme} theme.</p>
      <p className="text-sm text-muted">16 November 2026 · secondary text</p>
      <div className="rounded-3xl rounded-br-md border border-edge bg-surface p-4">
        <p className="flex items-center gap-3 font-bold text-heading">
          <span className="inline-flex size-11 items-center justify-center rounded-2xl rounded-br-md bg-mint-400 text-footer">
            <Icon name="document" />
          </span>
          Quick service tile
        </p>
        <p className="mt-2 text-sm font-semibold text-accent">View all news →</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface-raised p-4">
        <span className="text-sm text-muted">2 November 2026</span>
        <span className="rounded-full bg-surface-tag px-3 py-1 text-xs font-bold text-accent">
          Regulatory notice
        </span>
      </div>
      <div className="rounded-3xl rounded-br-md bg-panel p-4">
        <p className="text-xs font-bold tracking-wider text-emphasis uppercase">Phone</p>
        <p className="text-lg font-bold text-heading">[Sample number, OGSERC to supply]</p>
      </div>
      <ul className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
        {roles.map((r) => (
          <li key={r.name} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`size-5 shrink-0 rounded-md border border-edge ${roleBg[r.name]}`}
            />
            {r.name}
          </li>
        ))}
      </ul>
    </div>
  )
}

// A sample document for the document row. Placeholder text only; the file link goes nowhere real.
const sampleDocument: RegulatoryDocument = {
  slug: 'sample',
  title: '[Sample document title, OGSERC to supply]',
  categoryPath: PENDING_PATH,
  typeLabel: 'Order',
  reference: '[Sample reference]',
  publicationDate: '2026-11-16',
  description: '[Sample summary, OGSERC to supply]',
  status: 'published',
  file: {
    href: PENDING_PATH,
    kind: 'PDF',
    downloadName: 'sample.pdf',
    sizeBytes: 1_300_000,
    pages: 63,
    description: '',
  },
  replaces: [],
  related: [],
  tags: [],
}

/** Every restyled component in one theme (D-136). Ids carry the theme, so both panels can show. */
function ComponentSample({ theme }: { theme: 'light' | 'dark' }) {
  const id = (name: string) => `ds-${theme}-${name}`
  return (
    <div
      data-theme={theme}
      data-testid={`components-${theme}`}
      className="min-w-0 space-y-6 rounded-[28px] rounded-br-md bg-page p-5 text-body sm:p-6"
    >
      <p className="text-xs font-bold tracking-widest text-emphasis uppercase">
        {theme === 'light' ? 'Light theme' : 'Dark theme'}
      </p>
      <Breadcrumbs
        items={[{ label: 'Regulatory Instruments', href: PENDING_PATH }, { label: 'Sample page' }]}
      />
      <div className="flex flex-wrap gap-3">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(documentStatusTone).map(([status, tone]) => (
          <Badge key={status} tone={tone}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
        ))}
        <Badge tone="gold">Open for comments</Badge>
        <Badge tone="neutral">Closed for comments</Badge>
      </div>
      <Callout>
        [Sample note, OGSERC to supply]. A short note beside a listing, with the gold bar.
      </Callout>
      <DocumentCard doc={sampleDocument} headingLevel={3} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card
          title="[Sample card title, OGSERC to supply]"
          href={PENDING_PATH}
          headingLevel="h3"
          media={<ImagePlaceholder />}
          meta="9 October 2026"
        >
          [Sample summary, OGSERC to supply]
        </Card>
        <Panel id={id('panel')} title="Panel title">
          <p>[Sample panel text, OGSERC to supply]</p>
        </Panel>
      </div>
      <div className="grid gap-4">
        <Field id={id('name')} label="Name or number" required>
          {(c) => <Input id={c.id} name="name" aria-describedby={c.describedBy} />}
        </Field>
        <Field
          id={id('email')}
          label="Email address"
          hint="We will only use this to reply to you."
          error="Enter an email address in the correct format, like name@example.com"
        >
          {(c) => (
            <Input
              id={c.id}
              type="email"
              name="email"
              aria-describedby={c.describedBy}
              aria-invalid={c.invalid}
            />
          )}
        </Field>
        <Field id={id('status')} label="Status">
          {(c) => (
            <Select id={c.id} name="status" aria-describedby={c.describedBy}>
              <option>All statuses</option>
            </Select>
          )}
        </Field>
        <Field id={id('message')} label="Message">
          {(c) => <Textarea id={c.id} name="message" aria-describedby={c.describedBy} />}
        </Field>
      </div>
      <div
        role="region"
        aria-label={`Sample table, ${theme} theme`}
        tabIndex={0}
        className={`overflow-x-auto ${tc.frame}`}
      >
        <table className={`min-w-[28rem] ${tc.table}`}>
          <caption className="sr-only">Sample register</caption>
          <thead className={tc.head}>
            <tr>
              {['Licencee', 'Number', 'Status'].map((heading) => (
                <th key={heading} scope="col" className={tc.headCell}>
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {['current', 'revoked'].map((status) => (
              <tr key={status} className={tc.row}>
                <th scope="row" className={`${tc.cell} font-semibold`}>
                  [Sample licencee]
                </th>
                <td className={tc.cell}>[Sample number]</td>
                <td className={tc.cell}>
                  <Badge tone={status === 'current' ? 'green' : 'danger'}>
                    {status === 'current' ? 'Current' : 'Revoked'}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function DesignSystemPage() {
  // The review page shows the original light palette on white; its Themes panels show both themes.
  // The site is dark by default (D-146), so the page fixes light here.
  return (
    <div data-theme="light" className="bg-white text-ink">
      <Container className="space-y-16 py-8 sm:py-12">
        <div>
          <Breadcrumbs items={[{ label: 'Design system (review)' }]} />
          <h1 className="mt-8 text-3xl font-bold text-green-900 sm:text-4xl">Design system</h1>
          <p className="mt-3 max-w-2xl text-lg">
            For OGSERC review. Colours, type, buttons, cards, badges, form controls and tables used
            across the site.
          </p>
        </div>

        <section aria-labelledby="ds-themes">
          <SectionHeading id="ds-themes" title="Themes (redesign)" />
          <p className="mb-4 max-w-3xl text-ink-muted">
            The redesign&rsquo;s colours as roles, each with a light and a dark value (D-129). Pages
            move onto them slice by slice; dark mode goes live for visitors when every page is done.
            The two panels show both themes. The switch is the control visitors will use; until then
            it only changes its own icon and name here.
          </p>
          <div className="mb-6 flex items-center gap-3">
            <ThemeSwitch className="border border-line-strong text-green-900" />
            <span className="text-sm text-ink-muted">Theme switch (try it, and with Tab)</span>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <ThemeSample theme="light" />
            <ThemeSample theme="dark" />
          </div>
          <ul className="mt-6 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {roles.map((r) => (
              <li key={r.name}>
                <span className="font-semibold text-green-900">{r.name}</span>: {r.use}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ds-colours">
          <SectionHeading id="ds-colours" title="Colours (current design)" />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {swatches.map((s) => (
              <li key={s.name} className="overflow-hidden rounded-lg border border-line">
                <div aria-hidden="true" className={`h-16 ${s.bg}`} />
                <div className="space-y-1 p-4 text-sm">
                  <p className="text-base font-semibold text-green-900">{s.name}</p>
                  <p>{s.role}</p>
                  <p className="text-ink-muted">{s.ratio}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ds-type">
          <SectionHeading id="ds-type" title="Typography" />
          <p className="mb-6 text-ink-muted">Public Sans, self-hosted. Body text 16px minimum.</p>
          <div className="space-y-4">
            <p className="text-4xl font-bold text-green-900 sm:text-5xl">Page title</p>
            <p className="text-2xl font-bold text-green-900 sm:text-3xl">Section heading</p>
            <p className="text-lg font-semibold text-green-900">Card title</p>
            <p className="max-w-2xl">
              Body text. The quick brown fox jumps over the lazy dog. Yoruba place names: Abẹokuta,
              Ijẹbu-Ode, Ṣagamu, Ọta.
            </p>
            <p className="text-sm text-ink-muted">Secondary text, dates and captions.</p>
            <p>
              <Link href={PENDING_PATH} className="text-green-700 underline underline-offset-4">
                An inline text link
              </Link>
            </p>
          </div>
        </section>

        <section aria-labelledby="ds-components">
          <SectionHeading id="ds-components" title="Components (redesign)" />
          <p className="mb-6 max-w-3xl text-ink-muted">
            Buttons, badges, cards, the document row, form fields, the data table, breadcrumbs and
            the note box, the same markup in both themes (D-136). Press Tab to see focus outlines:
            darkest green in the light theme, gold in the dark theme.
          </p>
          <div className="grid gap-6 xl:grid-cols-2">
            <ComponentSample theme="light" />
            <ComponentSample theme="dark" />
          </div>
          <div className="on-dark mt-6 flex flex-wrap gap-3 rounded-3xl rounded-br-md bg-green-900 p-6">
            <Button>Primary on a dark band</Button>
            <Button variant="outline-on-dark">Outline on a dark band</Button>
          </div>
        </section>
      </Container>
    </div>
  )
}

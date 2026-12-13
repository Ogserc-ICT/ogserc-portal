import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { AboutNav } from '@/components/layout/AboutNav'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody, SectionHeading, cardClasses, iconTileClasses } from '@/components/layout/SectionBody'
import { Icon, type IconName } from '@/components/ui/Icon'
import { hrefFor, routes } from '@/lib/navigation'
import { aboutOgserc } from '@/lib/cms/content'

const page = routes.visionMissionValues

export async function generateMetadata(): Promise<Metadata> {
  return { title: page.label, description: (await aboutOgserc()).mission.description }
}

type StatementProps = { id: string; icon: IconName; title: string; children: ReactNode }

function Statement({ id, icon, title, children }: StatementProps) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={`scroll-mt-6 p-6 sm:p-8 ${cardClasses}`}>
      <div className="flex items-center gap-4">
        <span className={iconTileClasses}>
          <Icon name={icon} className="size-6" />
        </span>
        <h2 id={`${id}-heading`} className="text-2xl font-bold text-heading">
          {title}
        </h2>
      </div>
      <p className="mt-4 text-lg leading-relaxed">{children}</p>
    </section>
  )
}

/** SRS Section 4 "Our Mission", as one page with the vision and values (D-061, D-142). */
export default async function VisionMissionValuesPage() {
  const { vision, mission, values } = (await aboutOgserc()).mission

  return (
    <>
      <PageBand
        breadcrumbs={[
          { label: 'About OGSERC', href: hrefFor(routes.about) },
          { label: page.label },
        ]}
        eyebrow="About OGSERC"
        titleId="page-title"
        title={page.label}
      />

      <SectionBody nav={<AboutNav currentPath={page.path} />}>
        <div className="grid gap-6 xl:grid-cols-2">
          <Statement id="vision" icon="eye" title="Our vision">
            {vision}
          </Statement>
          <Statement id="mission" icon="bolt" title="Our mission">
            {mission}
          </Statement>
        </div>

        <section id="values" aria-labelledby="values-heading" className="scroll-mt-6">
          <SectionHeading id="values-heading">Our values: PRIDE</SectionHeading>
          <ul data-reveal-children className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {(values ?? []).map((value, n) => (
              <li key={value.id ?? n} className={`${cardClasses} p-6`}>
                {/* The initials spell PRIDE down the list; the heading carries the word. */}
                <span
                  aria-hidden="true"
                  className="flex size-11 items-center justify-center rounded-2xl rounded-br-sm bg-gold-400 text-2xl font-extrabold text-green-900"
                >
                  {value.name[0]}
                </span>
                <h3 className="mt-4 text-lg font-bold text-heading">{value.name}</h3>
                <p className="mt-2 text-muted">{value.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </SectionBody>
    </>
  )
}

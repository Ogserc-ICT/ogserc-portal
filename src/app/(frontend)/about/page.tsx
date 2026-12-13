import type { Metadata } from 'next'

import { AboutNav } from '@/components/layout/AboutNav'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody, SectionHeading, cardClasses, iconTileClasses } from '@/components/layout/SectionBody'
import { ButtonLink } from '@/components/ui/Button'
import { Icon, type IconName } from '@/components/ui/Icon'
import { hrefFor, routes } from '@/lib/navigation'
import { aboutOgserc } from '@/lib/cms/content'

const page = routes.about

export async function generateMetadata(): Promise<Metadata> {
  return { title: page.label, description: (await aboutOgserc()).aboutUs.description }
}

/** SRS Section 4 "About Us" (D-064), in the redesign's look (D-142). */
export default async function AboutUsPage() {
  const { aboutUs } = await aboutOgserc()
  return (
    <>
      <PageBand
        breadcrumbs={[{ label: page.label }]}
        eyebrow="About OGSERC"
        titleId="page-title"
        title={page.label}
      />

      <SectionBody nav={<AboutNav currentPath={page.path} />}>
        <div className="max-w-3xl space-y-5 text-lg leading-relaxed">
          {(aboutUs.introduction ?? []).map((paragraph, n) => (
            <p key={paragraph.id ?? n}>{paragraph.text}</p>
          ))}
        </div>

        <section id="what-we-do" aria-labelledby="what-we-do-heading" className="scroll-mt-6">
          <SectionHeading id="what-we-do-heading">What we do</SectionHeading>
          <ul data-reveal-children className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {(aboutUs.whatWeDo ?? []).map((item, n) => (
              <li key={item.id ?? n} className={`${cardClasses} p-5 sm:p-6`}>
                <div className="flex items-center gap-4">
                  <span className={iconTileClasses}>
                    <Icon name={item.icon as IconName} className="size-6" />
                  </span>
                  <h3 className="text-lg font-bold text-heading">{item.title}</h3>
                </div>
                <p className="mt-3">{item.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <ReachUs />
      </SectionBody>
    </>
  )
}

/** The design's closing prompt: the way to the contact page. */
function ReachUs() {
  return (
    <aside
      aria-labelledby="reach-us"
      className="rounded-3xl rounded-br-md bg-surface-raised p-6 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-8"
    >
      <div>
        <h2 id="reach-us" className="text-2xl font-bold text-heading">
          Need to reach us?
        </h2>
        <p className="mt-2">Our office address, phone, email and opening hours are on the contact page.</p>
      </div>
      <ButtonLink href={hrefFor(routes.contact)} className="mt-5 shrink-0 sm:mt-0">
        Contact us
        <Icon name="arrowRight" className="size-4" />
      </ButtonLink>
    </aside>
  )
}

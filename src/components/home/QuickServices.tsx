import Link from 'next/link'

import { ArrowDisc } from '@/components/home/ArrowDisc'
import { Container } from '@/components/ui/Container'
import { Icon, type IconName } from '@/components/ui/Icon'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { hrefFor, routes } from '@/lib/navigation'

// FR-WEB-02 quick services, in the order the SRS lists them, then Registered Operators (D-088,
// D-132). Icons as the design draws them (D-138).
const services: { label: string; href: string; icon: IconName }[] = [
  { label: 'Consumer Complaint', href: hrefFor(routes.consumerComplaint), icon: 'chat' },
  { label: 'Licences', href: hrefFor(routes.licences), icon: 'sealCheck' },
  {
    label: 'Regulatory Instruments',
    href: hrefFor(routes.regulatoryInstruments),
    icon: 'document',
  },
  { label: 'Energy Caps', href: hrefFor(routes.energyCaps), icon: 'meter' },
  { label: 'FAQs', href: hrefFor(routes.faqs), icon: 'search' },
  { label: 'Registered Operators', href: hrefFor(routes.registeredOperators), icon: 'pylon' },
]

/**
 * The design's six service tiles: two columns on phones, three from 1024px. Below 1024px each card
 * is the icon above the name, centred, with no arrow (owner, D-146); from 1024px icon, name and
 * arrow sit in one row.
 */
export function QuickServices() {
  return (
    <section
      data-reveal
      aria-labelledby="quick-services-heading"
      className="pt-14 pb-10 sm:pt-20 lg:pt-24 lg:pb-12"
    >
      <Container>
        <SectionHeading id="quick-services-heading" title="Quick services" size="display" />
        <ul data-reveal-children className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-6">
          {services.map((service) => (
            <li key={service.label}>
              <Link
                href={service.href}
                className="group flex h-full flex-col items-center justify-center gap-3 rounded-3xl rounded-br-md border border-edge bg-surface px-3 py-6 text-center font-bold text-heading shadow-sm transition duration-220 ease-out hover:shadow-lg motion-safe:hover:-translate-y-1.5 sm:py-7 lg:min-h-[7.25rem] lg:flex-row lg:justify-start lg:gap-5 lg:px-6 lg:py-4 lg:text-left lg:text-[1.1875rem]"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-[1.125rem] rounded-br-[0.3125rem] bg-mint-400 text-green-900 lg:size-14">
                  <Icon name={service.icon} className="size-6 lg:size-7" />
                </span>
                {/* Below 1024px: room for two lines in every card, so all cards match. */}
                <span className="flex min-h-[2lh] items-center leading-snug [overflow-wrap:anywhere] lg:min-h-0 lg:flex-1">
                  {service.label}
                </span>
                {/* A wrapper hides the arrow below 1024px: the disc's own inline-flex would beat "hidden". */}
                <span className="hidden lg:block">
                  <ArrowDisc size="h-11 w-14" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

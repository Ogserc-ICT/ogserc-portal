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

/** The design's six service tiles: two columns on phones, three from 1024px. */
export function QuickServices() {
  return (
    <section
      data-reveal
      aria-labelledby="quick-services-heading"
      className="pt-14 pb-10 sm:pt-20 lg:pt-24 lg:pb-12"
    >
      <Container>
        <SectionHeading id="quick-services-heading" title="Quick services" size="display" />
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-6">
          {services.map((service) => (
            <li key={service.label}>
              <Link
                href={service.href}
                className="group flex h-full min-h-32 flex-col justify-between gap-4 rounded-3xl rounded-br-md border border-edge bg-surface p-4 font-bold text-heading shadow-sm transition duration-200 hover:shadow-md motion-safe:hover:-translate-y-0.5 sm:p-5 lg:min-h-[7.25rem] lg:flex-row lg:items-center lg:gap-5 lg:px-6 lg:text-[1.1875rem]"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-[1.125rem] rounded-br-[0.3125rem] bg-mint-400 text-green-900 lg:size-14">
                  <Icon name={service.icon} className="size-6 lg:size-7" />
                </span>
                {/* On the narrowest phones a long word leaves no room beside the arrow: it then wraps below. */}
                <span className="flex flex-wrap items-end justify-between gap-2 lg:flex-1 lg:flex-nowrap lg:items-center">
                  <span className="min-w-0 leading-snug [overflow-wrap:anywhere]">
                    {service.label}
                  </span>
                  <ArrowDisc className="ml-auto" size="h-9 w-11 lg:h-11 lg:w-14" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

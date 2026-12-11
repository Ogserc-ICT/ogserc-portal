import Link from 'next/link'

import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import { utilityLinks } from '@/lib/navigation'

/**
 * SRS Section 4 utility bar: Contact Us | Licences | FAQs | Search, as the design's small muted
 * links above the header pill (D-137). Desktop only (lg and up); on smaller screens the same links
 * are in the full-screen menu (D-131).
 */
export function UtilityBar() {
  return (
    <div className="hidden h-9 lg:block">
      <Container className="flex h-full items-center justify-end">
        <nav aria-label="Utility">
          <ul className="flex flex-wrap items-center gap-x-1 text-[0.8125rem] font-medium">
            {utilityLinks.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full px-2 text-muted underline-offset-4 hover:text-accent hover:underline"
                >
                  {link.label === 'Search' ? <Icon name="search" className="size-3.5" /> : null}
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </div>
  )
}

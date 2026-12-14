import type { Metadata } from 'next'

import { RichText } from '@/components/content/RichText'
import { PageBand } from '@/components/layout/PageBand'
import { SectionBody, cardClasses } from '@/components/layout/SectionBody'
import { faqAnchor, groupFaqs, type FaqTopic } from '@/lib/faqs/faqs'
import { listFaqs } from '@/lib/faqs/store'
import { routes } from '@/lib/navigation'

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description: 'Answers to common questions about electricity regulation in Ogun State and the Ogun State Electricity Regulatory Commission (OGSERC).',
}

/**
 * FAQs (SRS Section 4 utility bar, D-119): published questions grouped by topic. Every answer is on
 * the page, with no JavaScript, and each question has its own anchor so search can link to it.
 */
export default async function FaqsPage() {
  const topics = groupFaqs(await listFaqs())
  return (
    <>
      <PageBand breadcrumbs={[{ label: routes.faqs.label }]} eyebrow="Help" titleId="page-title" title="Frequently Asked Questions">
        <p className="mt-4 max-w-2xl text-lg text-body">Answers to common questions about electricity regulation in Ogun State and OGSERC&apos;s work.</p>
      </PageBand>

      <SectionBody nav={topics.length > 1 ? <TopicsNav topics={topics} /> : null}>
        {topics.length === 0 ? (
          <p className={`${cardClasses} p-5`}>No questions have been published yet.</p>
        ) : (
          topics.map((group) => (
            <section key={group.anchor} aria-labelledby={group.anchor} className="max-w-3xl">
              <h2 id={group.anchor} className="scroll-mt-28 text-2xl font-bold text-heading">
                {group.topic}
              </h2>
              <ul data-reveal-children className="mt-4 space-y-4">
                {group.items.map((faq) => (
                  <li key={faq.id} className={`${cardClasses} p-5 sm:p-6`}>
                    <article aria-labelledby={faqAnchor(faq.id)}>
                      <h3 id={faqAnchor(faq.id)} className="scroll-mt-28 text-lg font-bold text-heading">
                        {faq.title}
                      </h3>
                      <RichText data={faq.answer} className="mt-3 space-y-3 leading-relaxed" />
                    </article>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </SectionBody>
    </>
  )
}

/** The topic list: links to each topic's heading, beside the questions from 1024px. */
function TopicsNav({ topics }: { topics: FaqTopic[] }) {
  return (
    <nav aria-labelledby="faq-topics" className="lg:self-start lg:sticky lg:top-28">
      <h2 id="faq-topics" className="mb-3 text-xs font-bold tracking-widest text-kicker uppercase">
        Topics
      </h2>
      <ul className="flex flex-wrap gap-2 lg:block lg:space-y-1">
        {topics.map((group) => (
          <li key={group.anchor}>
            <a
              href={`#${group.anchor}`}
              className="inline-flex min-h-11 items-center rounded-full border border-edge bg-surface px-4 font-semibold text-accent underline-offset-4 hover:underline lg:flex lg:rounded-2xl lg:rounded-br-sm"
            >
              {group.topic}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

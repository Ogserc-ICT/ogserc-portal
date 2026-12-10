import type { Metadata } from 'next'

import { RichText } from '@/components/content/RichText'
import { PageBand } from '@/components/layout/PageBand'
import { Container } from '@/components/ui/Container'
import { faqAnchor, groupFaqs } from '@/lib/faqs/faqs'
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
        <p className="mt-4 max-w-2xl text-lg text-green-50">Answers to common questions about electricity regulation in Ogun State and OGSERC&apos;s work.</p>
      </PageBand>

      <div className="bg-green-50 py-10 sm:py-14">
        <Container>
          {topics.length === 0 ? (
            <p className="rounded-lg border border-line bg-white p-5">No questions have been published yet.</p>
          ) : (
            <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
              {topics.length > 1 && (
                <nav aria-labelledby="faq-topics" className="mb-10 lg:mb-0">
                  <div className="rounded-lg border border-line bg-white p-5 lg:sticky lg:top-6">
                    <h2 id="faq-topics" className="text-sm font-semibold tracking-widest text-green-900 uppercase">
                      Topics
                    </h2>
                    <ul className="mt-3 space-y-1">
                      {topics.map((group) => (
                        <li key={group.anchor}>
                          <a href={`#${group.anchor}`} className="block rounded py-1.5 font-semibold text-green-700 underline-offset-4 hover:underline">
                            {group.topic}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </nav>
              )}
              <div className="max-w-3xl space-y-12">
                {topics.map((group) => (
                  <section key={group.anchor} aria-labelledby={group.anchor}>
                    <h2 id={group.anchor} className="scroll-mt-6 text-2xl font-bold text-green-900">
                      {group.topic}
                    </h2>
                    <ul className="mt-4 space-y-4">
                      {group.items.map((faq) => (
                        <li key={faq.id} className="rounded-lg border border-line bg-white p-5 sm:p-6">
                          <article aria-labelledby={faqAnchor(faq.id)}>
                            <h3 id={faqAnchor(faq.id)} className="scroll-mt-6 text-lg font-bold text-ink">
                              {faq.title}
                            </h3>
                            <RichText data={faq.answer} className="mt-3 space-y-3 leading-relaxed" />
                          </article>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </div>
          )}
        </Container>
      </div>
    </>
  )
}

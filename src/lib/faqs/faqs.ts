// FAQs (SRS Section 4 utility bar, FR-CON-01, FR-MET-01, D-119). Pure, so it can be unit tested.
// Questions are grouped by the topic staff type in; each question has its own anchor on /faqs, so
// search results (Step 10) can link straight to an answer.

export const FAQS_PATH = '/faqs'

/** The anchor of one question on the FAQs page: from its id, so it survives a reworded question. */
export const faqAnchor = (id: string) => `faq-${id}`
export const faqHref = (id: string) => `${FAQS_PATH}#${faqAnchor(id)}`

export type FaqItem = { id: string; title: string; topic: string; order: number; answer: unknown }

export type FaqTopic = { topic: string; anchor: string; items: FaqItem[] }

/** "Metering & Billing" -> "topic-metering-billing"; a number keeps two topics that slug alike apart. */
const topicAnchor = (topic: string, index: number) => {
  const slug = topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `topic-${slug || 'questions'}-${index + 1}`
}

const byOrder = (a: FaqItem, b: FaqItem) => a.order - b.order || a.title.localeCompare(b.title)

/**
 * Questions grouped by topic. Topics whose spelling differs only in case or spaces are one topic
 * (shown as first written). Within a topic, smaller order numbers come first; topics come in the
 * order of their first question, then by name.
 */
export function groupFaqs(items: readonly FaqItem[]): FaqTopic[] {
  const groups = new Map<string, { topic: string; items: FaqItem[] }>()
  for (const item of [...items].sort(byOrder)) {
    const topic = item.topic.trim().replace(/\s+/g, ' ') || 'General'
    const key = topic.toLowerCase()
    const group = groups.get(key) ?? groups.set(key, { topic, items: [] }).get(key)!
    group.items.push(item)
  }
  return [...groups.values()]
    .sort((a, b) => byOrder(a.items[0]!, b.items[0]!) || a.topic.localeCompare(b.topic))
    .map((group, index) => ({ ...group, anchor: topicAnchor(group.topic, index) }))
}

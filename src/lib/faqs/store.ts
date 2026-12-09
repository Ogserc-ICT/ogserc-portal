import { cache } from 'react'

import { cms } from '@/lib/cms/content'

import type { FaqItem } from './faqs'

// FAQs from the CMS (D-119), read as a visitor (`overrideAccess: false`, no user), so only published
// questions, and only their published wording, come back (D-049).

/** Every published question. */
export const listFaqs = cache(async (): Promise<FaqItem[]> => {
  const { docs } = await (await cms()).find({
    collection: 'faqs',
    overrideAccess: false,
    sort: 'order',
    limit: 500,
    depth: 0,
    select: { title: true, topic: true, order: true, answer: true },
  })
  return docs.map((doc) => ({ id: String(doc.id), title: doc.title, topic: doc.topic, order: doc.order ?? 100, answer: doc.answer }))
})

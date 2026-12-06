import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { DocumentDetail } from '@/components/documents/DocumentDetail'
import { findCategory } from '@/lib/documents/categories'
import { categoryPathOf, findDocument } from '@/lib/documents/store'

// A document's own page, for every category but Forms, whose forms are entries on the Forms page
// (D-103, D-104). Published documents only (D-102): any other address, a draft's included, is a 404.

type Props = { params: Promise<{ category: string; slug: string }> }

async function load(params: Props['params']) {
  const { category: value, slug } = await params
  const category = findCategory(value)
  if (!category || category.value === 'forms') notFound()
  const path = categoryPathOf(category.value)
  const doc = await findDocument(path, slug)
  if (!doc) notFound()
  return { doc, category: { label: category.label, path } }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await load(params)
  const kind = doc.consultation ? `${doc.typeLabel} ` : ''
  const reference = doc.reference ? `${doc.reference}: ` : ''
  return { title: `${kind}${reference}${doc.title}`, description: doc.description }
}

export default async function DocumentPage({ params }: Props) {
  const { doc, category } = await load(params)
  return <DocumentDetail doc={doc} category={category} />
}

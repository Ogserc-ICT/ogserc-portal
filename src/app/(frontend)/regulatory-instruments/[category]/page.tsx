import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { DocumentCategoryPage } from '@/components/documents/DocumentCategoryPage'
import { type DocumentCategory, findCategory } from '@/lib/documents/categories'
import { parseQuery } from '@/lib/documents/filters'

// Every Regulatory Instruments category but Forms, which has its own page beside this one (D-063,
// D-103): one design for all of them (D-104). Any other address is a 404.

type Props = {
  params: Promise<{ category: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function load(params: Props['params']): Promise<DocumentCategory> {
  const category = findCategory((await params).category)
  if (!category || category.value === 'forms') notFound()
  return category
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await load(params)
  return { title: category.label, description: category.intro }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const category = await load(params)
  const query = parseQuery(await searchParams)
  return <DocumentCategoryPage category={category} query={query || undefined} />
}

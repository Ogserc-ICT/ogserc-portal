import Image from 'next/image'
import Link from 'next/link'

import { Container } from '@/components/ui/Container'
import { ImagePlaceholder } from '@/components/ui/Card'
import { SectionHeading } from '@/components/ui/SectionHeading'
import { byNewestFirst, formatDate } from '@/lib/format-date'
import { hrefFor, routes } from '@/lib/navigation'
import type { NewsItem } from '@/lib/cms/content'

/**
 * FR-WEB-02 Latest Updates in the design's layout (D-138): the newest item large, the next two as
 * cards beside it with their photographs, and the rest as headlines in a row underneath. On phones
 * they stack in the same order. Each item is one article whose title is its only link; the link's
 * hit area covers the card. Photographs are decorative (empty alt): the title names the story.
 * Photographs fill their frames; flyers marked "Show the whole image" are shown whole (D-139).
 */
export function LatestUpdates({ items }: { items: NewsItem[] }) {
  const [lead, ...rest] = byNewestFirst(items)
  if (!lead) return null
  const beside = rest.slice(0, 2)
  const headlines = rest.slice(2)
  return (
    <section data-reveal aria-labelledby="latest-updates-heading" className="py-10 lg:py-12">
      <Container>
        <SectionHeading
          id="latest-updates-heading"
          title="Latest updates"
          size="display"
          action={{ label: 'View all news', href: hrefFor(routes.news) }}
        />
        <div className="grid gap-3 lg:grid-cols-[8fr_7fr] lg:gap-4">
          <LeadStory item={lead} />
          {beside.length > 0 ? (
            <div className="grid gap-3 lg:grid-rows-2">
              {beside.map((item) => (
                <SideStory key={item.id} item={item} />
              ))}
            </div>
          ) : null}
        </div>
        {headlines.length > 0 ? (
          <ul data-reveal-children className="mt-6 grid gap-x-6 sm:grid-cols-2 lg:mt-8 lg:grid-cols-3">
            {headlines.map((item) => (
              <li key={item.id}>
                <article className="relative border-t-2 border-divider pt-4 pb-5">
                  <Dated date={item.date} className="text-[0.8125rem]" />
                  <h3 className="mt-1.5 text-[1.0625rem] leading-6 font-bold text-heading">
                    <StoryLink item={item} />
                  </h3>
                </article>
              </li>
            ))}
          </ul>
        ) : null}
      </Container>
    </section>
  )
}

const card =
  'relative overflow-hidden rounded-[1.75rem] rounded-br-md border border-edge bg-surface p-3 shadow-sm transition duration-220 ease-out focus-within:shadow-md hover:shadow-lg motion-safe:hover:-translate-y-1.5'

function LeadStory({ item }: { item: NewsItem }) {
  return (
    <article className={`${card} flex flex-col`}>
      <Photo
        item={item}
        sizes="(min-width: 80rem) 38rem, (min-width: 64rem) 50vw, 92vw"
        className="aspect-[616/300]"
      />
      <div className="flex flex-1 flex-col gap-2 px-3 pt-5 pb-4 lg:px-6 lg:pt-6">
        <Dated date={item.date} className="text-sm" />
        <h3 className="text-[1.375rem] leading-snug font-extrabold tracking-[-0.01em] text-heading lg:text-[1.625rem] lg:leading-[2.125rem]">
          <StoryLink item={item} />
        </h3>
        <p className="line-clamp-3 text-[0.9375rem] leading-[1.45] text-muted">{item.excerpt}</p>
      </div>
    </article>
  )
}

function SideStory({ item }: { item: NewsItem }) {
  return (
    <article className={`${card} flex gap-4 lg:gap-5`}>
      <Photo
        item={item}
        sizes="(min-width: 64rem) 12.5rem, 8rem"
        className="w-28 shrink-0 self-stretch sm:w-40 lg:w-[12.5rem]"
      />
      <div className="flex min-w-0 flex-col gap-2 py-1 pr-2 lg:py-3">
        <Dated date={item.date} className="text-sm" />
        <h3 className="text-[1.0625rem] leading-snug font-bold text-heading lg:text-[1.1875rem] lg:leading-[1.625rem]">
          <StoryLink item={item} />
        </h3>
        <p className="hidden text-sm leading-[1.5] text-muted sm:line-clamp-3">{item.excerpt}</p>
      </div>
    </article>
  )
}

function Photo({ item, sizes, className }: { item: NewsItem; sizes: string; className: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[1.25rem] ${className}`}>
      {item.image && item.imageWhole ? (
        <>
          {/* A flyer, shown whole (D-139): the space it leaves is filled with a soft, blurred copy of
              itself, the same file, so it matches any flyer and costs no extra download. */}
          <Image
            src={item.image}
            alt=""
            aria-hidden="true"
            fill
            sizes={sizes}
            className="scale-110 object-cover blur-xl"
          />
          <Image src={item.image} alt="" fill sizes={sizes} className="object-contain" />
        </>
      ) : item.image ? (
        <Image src={item.image} alt="" fill sizes={sizes} className="object-cover" />
      ) : (
        <div className="absolute inset-0 [&>*]:h-full">
          <ImagePlaceholder />
        </div>
      )}
    </div>
  )
}

function Dated({ date, className }: { date: string; className: string }) {
  return (
    <time dateTime={date} className={`block font-semibold text-accent ${className}`}>
      {formatDate(date)}
    </time>
  )
}

/** The story's only link; its hit area covers the whole card. */
function StoryLink({ item }: { item: NewsItem }) {
  return (
    <Link
      href={item.href}
      className="underline-offset-4 after:absolute after:inset-0 after:content-[''] hover:underline"
    >
      {item.title}
    </Link>
  )
}

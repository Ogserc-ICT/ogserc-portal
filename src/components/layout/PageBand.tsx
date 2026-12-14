import Image from 'next/image'
import type { ReactNode } from 'react'

import bandPhoto from '@/assets/hero/band-1600.jpg'
import { BoltOutline } from '@/components/layout/BoltOutline'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { Container } from '@/components/ui/Container'

type PageBandProps = {
  breadcrumbs: { label: string; href?: string }[]
  /** Small label above the title, e.g. "Get in touch". */
  eyebrow: string
  title: ReactNode
  /** Id for the h1, so the band's section can be labelled by it. */
  titleId: string
  /** Smaller title for long document names. */
  long?: boolean
  children?: ReactNode
}

/**
 * The design's page band for inner pages (D-140), dark in both themes (D-147): the pylon photograph under a veil of the
 * page colour, pulled up behind the header pill like the homepage hero, with breadcrumbs, a small
 * label, the page's h1 and an intro (children; use `text-body`). On wide screens the gold glow and
 * bolt outline sit on the right and a short gold rule ends the band. The photograph is decorative
 * and loads lazily, so it never competes with the page's own images. It is a small ready-made copy
 * of the hero photograph (scripts/brand-display-images.mjs, D-141), because the VPS serves images as
 * they are (D-056).
 */
export function PageBand({ breadcrumbs, eyebrow, title, titleId, long, children }: PageBandProps) {
  return (
    <section
      aria-labelledby={titleId}
      // Dark in both themes, like the header above it (owner, D-147).
      data-theme="dark"
      className="relative isolate -mt-21 overflow-hidden rounded-bl-3xl rounded-br-md border-b border-edge bg-page text-heading lg:rounded-bl-[2.5rem]"
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <Image src={bandPhoto} alt="" fill sizes="100vw" quality={60} className="object-cover" />
        <div className="band-veil absolute inset-0" />
        <div className="hero-glow absolute inset-y-0 right-[-10%] hidden w-[56rem] lg:block" />
        <BoltOutline className="absolute top-5 right-[max(1rem,calc(50%-45rem))] hidden size-88 text-gold-400 opacity-50 lg:block" />
      </div>
      <Container className="pt-28 pb-8 sm:pt-32 lg:pt-44 lg:pb-0">
        <Breadcrumbs items={breadcrumbs} />
        <p className="mt-4 text-xs font-bold tracking-[0.08em] text-emphasis uppercase sm:text-[0.8125rem]">
          {eyebrow}
        </p>
        <h1
          id={titleId}
          className={`mt-2 max-w-5xl font-extrabold tracking-tight text-balance ${
            long
              ? 'text-[1.625rem] leading-tight sm:text-4xl'
              : 'text-[2rem] leading-tight sm:text-[2.5rem]'
          }`}
        >
          {title}
        </h1>
        {children}
        <span aria-hidden="true" className="mt-8 hidden h-1 w-12 rounded-xs bg-gold-400 lg:block" />
      </Container>
    </section>
  )
}

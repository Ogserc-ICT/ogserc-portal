'use client'

import Image, { type StaticImageData } from 'next/image'
import Link from 'next/link'
import { useEffect, useState, useSyncExternalStore, type FocusEvent } from 'react'

import { BoltOutline } from '@/components/layout/BoltOutline'
import { ButtonLink } from '@/components/ui/Button'
import { Container } from '@/components/ui/Container'
import { Icon } from '@/components/ui/Icon'
import type { HeroSlide } from '@/lib/cms/content'

type Slide = HeroSlide & { image: StaticImageData }

/** How long each slide shows before the next one fades in. Change it here only. */
export const HERO_INTERVAL_MS = 6000

/** How long a slide staff marked "Show this slide longer" shows, such as an announcement (D-158). */
export const HERO_LONG_INTERVAL_MS = 15000

const durationOf = (slide: Slide) => (slide.showLonger ? HERO_LONG_INTERVAL_MS : HERO_INTERVAL_MS)

/**
 * Homepage hero carousel (FR-WEB-08, D-037, D-130, D-138), following the WAI-ARIA carousel pattern.
 *
 * - The design's light hero: the photograph under a veil of the page colour, so text is dark in
 *   the light theme and light in the dark one. It runs up behind the header pill.
 * - From 1024px a slide strip along the bottom lists every slide: its number, its title (a button
 *   that shows it) and its action link, with a gold bar that fills while it shows. Smaller screens
 *   have only a row of short bars, one a slide, so the hero ends just after its button (D-161).
 *   Plus the pause/play button (WCAG 2.2.2). With one slide there is nothing to choose or rotate:
 *   no strip, no bars, no button (D-112).
 * - The server-rendered HTML shows slide 1 in full, and the strip's titles as plain text, so the
 *   page works without JavaScript.
 * - Only slide 1's photo loads with the page (preloaded, as the likely LCP image). The others are
 *   added after the page's load event.
 * - Autoplay is off for users who prefer reduced motion. It pauses while the pointer is over the
 *   carousel, and stops when keyboard focus enters it, until the user presses Play.
 * - A timer for each slide advances them; the gold bar is only a picture of it, restarted with it.
 */
export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [active, setActive] = useState(0)
  const [loadAll, setLoadAll] = useState(false)
  const [hovering, setHovering] = useState(false)
  // Counts the visitor's choices in the strip, to restart the timer.
  const [chosen, setChosen] = useState(0)
  // null until the user presses Pause/Play (or focus enters); then their choice wins.
  const [userPaused, setUserPaused] = useState<boolean | null>(null)
  const hydrated = useHydrated()
  const reducedMotion = usePrefersReducedMotion()
  const rotates = slides.length > 1
  const playing = rotates && (userPaused === null ? !reducedMotion : !userPaused)
  const running = hydrated && playing && !hovering

  // Fetch the other photos once the page has finished loading, so they never compete with it.
  useEffect(() => {
    const load = () => setLoadAll(true)
    if (document.readyState === 'complete') {
      const id = setTimeout(load, 0)
      return () => clearTimeout(id)
    }
    window.addEventListener('load', load, { once: true })
    return () => window.removeEventListener('load', load)
  }, [])

  // One timer per slide; choosing a slide (`chosen`) or leaving the hero starts it again, so the
  // slide showing always gets its full time, as its progress bar shows.
  const duration = durationOf(slides[active])
  useEffect(() => {
    if (!running) return
    const id = setTimeout(() => {
      setLoadAll(true)
      setActive((i) => (i + 1) % slides.length)
    }, duration)
    return () => clearTimeout(id)
  }, [running, active, chosen, duration, slides.length])

  // Keyboard focus entering the carousel stops rotation (except on the Pause/Play button itself).
  const onFocus = (event: FocusEvent<HTMLElement>) => {
    if (!(event.target as HTMLElement).closest('[data-rotation-control]')) setUserPaused(true)
  }

  const show = (i: number) => {
    setLoadAll(true)
    setActive(i)
    setChosen((n) => n + 1)
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Highlights"
      // Set once the carousel runs in the browser; tests wait for it (it has no Pause button when held).
      data-hydrated={hydrated || undefined}
      // Dark in both themes, like the header (owner, D-147).
      data-theme="dark"
      // Pulled up behind the header pill (84px tall with its padding, at every width: D-138).
      className="relative isolate -mt-21 flex flex-col overflow-hidden bg-page text-heading"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      onFocus={onFocus}
    >
      <HeroBackground slides={slides} active={active} loadAll={loadAll} />

      <Container className="flex flex-1 flex-col pt-32 pb-4 sm:pt-36 lg:pt-40 lg:pb-12">
        <h1 className="hero-rise text-xs font-bold tracking-[0.12em] text-kicker uppercase sm:text-[0.8125rem]">
          Ogun State Electricity Regulatory Commission
        </h1>

        <div className="mt-5 grid lg:mt-7" aria-live={playing ? 'off' : 'polite'}>
          {slides.map((slide, i) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${slides.length}`}
              inert={i !== active}
              className={`col-start-1 row-start-1 transition-opacity duration-700 motion-reduce:transition-none ${
                isLong(slide) ? 'max-w-4xl' : 'max-w-3xl'
              } ${i === active ? 'opacity-100' : 'opacity-0'}`}
            >
              <h2
                className={`hero-rise [--rise-delay:80ms] leading-[1.02] font-extrabold tracking-[-0.035em] text-balance sm:text-6xl lg:leading-none lg:tracking-[-0.04em] ${
                  isLong(slide) ? 'lg:text-[5rem]' : 'lg:text-[6.5rem]'
                } ${isVeryLong(slide) ? 'text-[1.875rem]' : 'text-[2.75rem]'}`}
              >
                <Headline slide={slide} />
              </h2>
              {slide.text ? (
                <p className="hero-rise mt-5 max-w-xl text-lg text-body [--rise-delay:160ms] lg:mt-7 lg:text-[1.3125rem] lg:leading-8">{slide.text}</p>
              ) : null}
              <ButtonLink href={slide.action.href} className="hero-rise mt-7 min-h-14 [--rise-delay:240ms] px-6 text-[0.9375rem] font-bold lg:mt-8">
                {slide.action.label}
                {slide.action.context ? <span className="sr-only"> {slide.action.context}</span> : null}
                <Icon name="arrowRight" className="size-5" />
              </ButtonLink>
            </div>
          ))}
        </div>

        {rotates ? (
          <SlideStrip
            slides={slides}
            active={active}
            hydrated={hydrated}
            running={running}
            playing={playing}
            onShow={show}
            onToggle={() => setUserPaused(playing)}
          />
        ) : null}
      </Container>
    </section>
  )
}

/**
 * Headlines up to the design's length ("Electricity for all in Ogun State") show at its 104px on
 * desktop; longer ones at 80px, so the slide strip stays on the first screen.
 */
const isLong = (slide: Slide) => slide.headline.length > 34

/**
 * Headlines over 50 characters show at 30px on phones instead of 44px. Every slide takes the height
 * of the tallest, so one six-line headline would leave the others mostly empty (D-160).
 */
const isVeryLong = (slide: Slide) => slide.headline.length > 50

/** The headline, with its highlighted ending on its own line in the accent colour (D-138). */
function Headline({ slide }: { slide: Slide }) {
  if (!slide.highlight) return slide.headline
  const start = slide.headline.trimEnd().length - slide.highlight.length
  return (
    <>
      {slide.headline.slice(0, start).trimEnd()}{' '}
      <span className="block text-emphasis">{slide.highlight}</span>
    </>
  )
}

/**
 * The photographs, the veil that keeps text readable over them, and the design's gold glow and
 * bolt outline. Decorative: the headlines carry the meaning.
 */
function HeroBackground({ slides, active, loadAll }: { slides: Slide[]; active: number; loadAll: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10">
      {slides.map((slide, i) =>
        i === 0 || loadAll ? (
          <Image
            key={slide.id}
            src={slide.image}
            alt=""
            fill
            sizes="100vw"
            quality={60}
            preload={i === 0}
            className={`object-cover transition-opacity duration-700 motion-reduce:transition-none ${
              i === active ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : null,
      )}
      <div className="hero-veil absolute inset-0" />
      <div className="hero-glow absolute top-16 right-[-15%] hidden h-[50rem] w-[56rem] lg:block" />
      <BoltOutline className="absolute top-36 right-[max(1rem,calc(50%-45rem))] hidden size-[32.5rem] text-gold-400 opacity-50 lg:block" />
    </div>
  )
}

type SlideStripProps = {
  slides: Slide[]
  active: number
  hydrated: boolean
  running: boolean
  playing: boolean
  onShow: (i: number) => void
  onToggle: () => void
}

/**
 * The slide strip (D-130), one panel, from 1024px only (D-161). Each title is a button (once the
 * page runs; plain text before), and each action is a separate link, so no link sits inside a
 * button. Smaller screens get `SlideBars` instead. The pause/play button is shared by both.
 */
function SlideStrip({ slides, active, hydrated, running, playing, onShow, onToggle }: SlideStripProps) {
  return (
    <div className="hero-slide-in relative mt-auto pt-3 lg:pt-16">
      <ul
        aria-label="Slides"
        className="hidden auto-cols-fr grid-flow-col rounded-[2rem] rounded-br-md border border-edge bg-surface/95 pr-16 backdrop-blur-md lg:grid"
      >
        {slides.map((slide, i) => {
          const current = i === active
          return (
            <li
              key={slide.id}
              className="relative flex flex-col px-8 pt-6 pb-5 [&+&]:before:absolute [&+&]:before:top-6 [&+&]:before:bottom-6 [&+&]:before:left-0 [&+&]:before:w-px [&+&]:before:bg-divider"
            >
              {current ? (
                <span
                  aria-hidden="true"
                  // Keyed by slide and state, so the bar starts again whenever the timer does.
                  key={`${active}-${running}`}
                  className={`hero-progress absolute top-0 left-8 h-[3px] w-[calc(100%-3rem)] max-w-56 rounded-full bg-gold-400 ${running ? 'is-running' : ''}`}
                  style={{ animationDuration: `${durationOf(slide)}ms` }}
                />
              ) : null}
              <span aria-hidden="true" className="text-[0.8125rem] font-bold tracking-[0.06em] text-accent">
                {String(i + 1).padStart(2, '0')}
              </span>
              {hydrated ? (
                <button
                  type="button"
                  aria-current={current ? 'true' : undefined}
                  onClick={() => onShow(i)}
                  className="mt-1.5 min-h-11 text-left text-[1.0625rem] leading-[1.35] font-bold text-heading underline-offset-4 hover:underline"
                >
                  {slide.headline}
                </button>
              ) : (
                <span className="mt-1.5 min-h-11 text-[1.0625rem] leading-[1.35] font-bold text-heading">
                  {slide.headline}
                </span>
              )}
              <Link
                href={slide.action.href}
                className={`mt-auto inline-flex min-h-8 items-center gap-1.5 self-start pt-1 text-[0.8125rem] font-bold underline-offset-4 hover:underline ${current ? 'text-accent' : 'text-muted'}`}
              >
                {slide.action.label}
                {slide.action.context ? <span className="sr-only"> {slide.action.context}</span> : null}
                <Icon name="arrowRight" className="size-3.5" />
              </Link>
            </li>
          )
        })}
      </ul>
      {/* Its height is kept before the page runs, so nothing below moves when the controls appear. */}
      <div className="flex min-h-11 items-center justify-between gap-4 lg:contents">
        {hydrated ? <SlideBars slides={slides} active={active} running={running} onShow={onShow} /> : null}
        {hydrated ? <RotationButton playing={playing} onToggle={onToggle} /> : null}
      </div>
    </div>
  )
}

type SlideBarsProps = Pick<SlideStripProps, 'slides' | 'active' | 'running' | 'onShow'>

/**
 * Below 1024px: a short bar for each slide, the one showing filled in gold (D-161). Each is a button
 * named after its slide, with a 44px tall target around the thin bar.
 */
function SlideBars({ slides, active, running, onShow }: SlideBarsProps) {
  return (
    <ul aria-label="Slides" className="-ml-1 flex min-w-0 flex-1 lg:hidden">
      {slides.map((slide, i) => (
        <li key={slide.id} className="max-w-11 min-w-0 flex-1">
          <button
            type="button"
            aria-label={`Slide ${i + 1}: ${slide.headline}`}
            aria-current={i === active ? 'true' : undefined}
            onClick={() => onShow(i)}
            className="flex h-11 w-full items-center px-1"
          >
            <span className="block h-1 w-full overflow-hidden rounded-full bg-heading/50">
              {i === active ? (
                <span
                  key={`${active}-${running}`}
                  className={`hero-progress block h-full rounded-full bg-gold-400 ${running ? 'is-running' : ''}`}
                  style={{ animationDuration: `${durationOf(slide)}ms` }}
                />
              ) : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/**
 * The pause/play control (WCAG 2.2.2), beside the bars on phones and in the strip's corner from 1024px.
 * The target is 44x44px; the visible disc is smaller so it stays unobtrusive. The focus ring has a
 * halo of the page colour, so it shows over any photo.
 */
function RotationButton({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      data-rotation-control
      onClick={onToggle}
      aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
      className="group relative z-10 -mr-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:shadow-[0_0_0_7px_var(--color-page)] lg:absolute lg:right-3 lg:bottom-11 lg:mr-0"
    >
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent text-on-accent transition-colors group-hover:bg-heading group-hover:text-page">
        <Icon name={playing ? 'pause' : 'play'} className="size-4" />
      </span>
    </button>
  )
}

const noopSubscribe = () => () => {}

/** False during server rendering and hydration, true afterwards. */
function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  )
}

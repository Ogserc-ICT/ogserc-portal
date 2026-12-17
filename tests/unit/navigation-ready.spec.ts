import { expect, test } from '@playwright/test'

import { MANDATE_TEXT_PAGES } from '../../src/lib/mandate/text-pages'
import { PENDING_PATH, footerQuickLinks, mainMenu, routes, utilityLinks } from '../../src/lib/navigation'

// Before launch every menu link leads to its own page, never to "This section is being prepared"
// (D-027, RUNBOOK Section 11, D-151). A page whose text is not yet published says so at its own address.

test('no route and no menu link is still waiting for its page', () => {
  expect(Object.values(routes).filter((route) => !route.ready).map((route) => route.path)).toEqual([])
  const hrefs = [
    ...mainMenu.flatMap((entry) => (entry.kind === 'link' ? [entry.href] : entry.links.map((link) => link.href))),
    ...utilityLinks.map((link) => link.href),
    ...footerQuickLinks.map((link) => link.href),
  ]
  expect(hrefs.length).toBeGreaterThan(20)
  expect(hrefs).not.toContain(PENDING_PATH)
})

test('the Mandate text pages are in the Mandate menu, at addresses that match their Pages entries', () => {
  const mandate = mainMenu.find((entry) => entry.id === 'mandate')
  expect(mandate?.kind).toBe('group')
  const hrefs = mandate?.kind === 'group' ? mandate.links.map((link) => link.href) : []
  for (const { slug, route } of MANDATE_TEXT_PAGES) {
    expect(route.path).toBe(`/mandate/${slug}`)
    expect(hrefs).toContain(route.path)
  }
})

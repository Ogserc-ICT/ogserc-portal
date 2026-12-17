import { SideNav } from '@/components/layout/SideNav'
import { mandatePages, mediaCenterPages, resourcesPages } from '@/lib/navigation'

// The Mandate, Media Center and Resources pages beside their content (D-143, D-151), as the About
// pages have theirs (D-142). A story, notice or other single item marks its list page as current.

export function MediaCenterNav({ currentPath }: { currentPath: string }) {
  return (
    <SideNav
      title="Media Center"
      titleId="media-center-pages"
      currentKey={currentPath}
      items={mediaCenterPages().map((link) => ({ key: link.path, href: link.href, label: link.label }))}
    />
  )
}

export function ResourcesNav({ currentPath }: { currentPath: string }) {
  return (
    <SideNav
      title="Resources"
      titleId="resources-pages"
      currentKey={currentPath}
      items={resourcesPages().map((link) => ({ key: link.path, href: link.href, label: link.label }))}
    />
  )
}

export function MandateNav({ currentPath }: { currentPath: string }) {
  return (
    <SideNav
      title="Mandate"
      titleId="mandate-pages"
      currentKey={currentPath}
      items={mandatePages().map((link) => ({ key: link.path, href: link.href, label: link.label }))}
    />
  )
}

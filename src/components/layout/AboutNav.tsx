import { SideNav } from '@/components/layout/SideNav'
import { aboutPages } from '@/lib/navigation'

/** The About OGSERC pages beside their content, the current page marked (D-142). */
export function AboutNav({ currentPath }: { currentPath: string }) {
  return (
    <SideNav
      title="About OGSERC"
      titleId="about-pages"
      currentKey={currentPath}
      items={aboutPages().map((link) => ({ key: link.path, href: link.href, label: link.label }))}
    />
  )
}

import Image from 'next/image'

import hat from '@/assets/brand/santa-hat-66.png' // the designer's hat, mirrored and tilted 8° (D-134)

/**
 * A Santa hat on the "O" of the header wordmark in the Christmas season (D-114, D-134). Decorative
 * only: empty alt text, hidden from assistive technology and never in the way of the pointer. It is
 * placed absolutely, in percentages of the wordmark (measured from the designer's Figma file), so
 * the header keeps its size and nothing shifts at any width.
 */
export function ChristmasHat() {
  return (
    <Image
      src={hat}
      alt=""
      aria-hidden="true"
      loading="eager"
      draggable={false}
      sizes="(min-width: 1024px) 31px, 24px"
      className="pointer-events-none absolute top-[-37%] left-[-5.7%] h-auto w-[20.5%] max-w-none select-none"
    />
  )
}

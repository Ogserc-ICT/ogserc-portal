import Image from 'next/image'

// Pre-sized at twice the largest display size (64px tall), because the VPS serves images as they are (D-056, D-127).
import crest from '@/assets/brand/ogun-state-crest-128.png'

/** The Ogun State crest beside the OGSERC logo (SRS 2.4): 40px tall on phones, 64px from lg. */
export function Crest() {
  return (
    <Image
      src={crest}
      alt="Ogun State Government crest"
      sizes="(min-width: 1024px) 65px, 41px"
      className="h-10 w-auto shrink-0 lg:h-16"
    />
  )
}

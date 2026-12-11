import Image from 'next/image'

// Pre-sized (128px tall, sharp at its largest 44px), because the VPS serves images as they are (D-056, D-127).
import crest from '@/assets/brand/ogun-state-crest-128.png'

/** The Ogun State crest beside the OGSERC logo (SRS 2.4): 36px tall on phones, 44px from lg (D-137). */
export function Crest() {
  return (
    <Image
      src={crest}
      alt="Ogun State Government crest"
      sizes="(min-width: 1024px) 45px, 37px"
      className="h-9 w-auto shrink-0 lg:h-11"
    />
  )
}

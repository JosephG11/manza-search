'use client'

import { useState } from 'react'
import { Carousel } from '@/components/ui/carousel'

import Autoplay from 'embla-carousel-autoplay'
import { ArticleAdsCarouselProps } from './types'

export function ArticleAdsCarousel({ children }: ArticleAdsCarouselProps) {
  // Created once: a new plugin instance on every render makes Embla re-init, and useAutoplay's
  // setState on re-init loops forever when the parent re-renders often (e.g. the editor).
  const [plugins] = useState(() => [
    Autoplay({
      playOnInit: true,
      delay: 5000 + Math.random() * 2 * 1000,
    }),
  ])

  return <Carousel plugins={plugins}>{children}</Carousel>
}

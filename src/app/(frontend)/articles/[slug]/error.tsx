'use client'

import { RouteErrorFallback } from '@/features/shared/components/RouteErrorFallback'

export default function ArticleError(props: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return <RouteErrorFallback {...props} message="This article could not be loaded right now." />
}

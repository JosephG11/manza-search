'use client'

import Link from 'next/link'
import React, { useEffect } from 'react'
import { Button } from '@/components/ui/button'

type Props = {
  error: Error & { digest?: string }
  reset: () => void
  message?: string
}

// Shared body for route `error.tsx` files: the page never shows a broken screen.
export function RouteErrorFallback({ error, reset, message }: Props) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="container py-28">
      <div className="prose max-w-none">
        <h1 style={{ marginBottom: 0 }}>Something went wrong</h1>
        <p className="mb-4">{message ?? 'This page could not be loaded right now.'}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="default" onClick={reset}>
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  )
}

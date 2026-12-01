import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/features/webSearch/rateLimit'
import { searchPocket } from '@/features/pocket/server'
import { POCKET_KINDS, type PocketKind } from '@/features/pocket/types'

const RATE_LIMIT = 120
const RATE_LIMIT_WINDOW_MS = 60_000

// GET /api/pocket?kind=article|book&q=title — published library content (RFC 009 phase 3).
export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get('kind') as PocketKind | null
  const query = request.nextUrl.searchParams.get('q') ?? ''

  if (!kind || !POCKET_KINDS.some((option) => option.kind === kind && option.enabled)) {
    return NextResponse.json({ error: 'Invalid "kind" query param' }, { status: 400 })
  }

  const { allowed, retryAfterSeconds } = checkRateLimit(
    `pocket:${getClientIp(request)}`,
    RATE_LIMIT,
    RATE_LIMIT_WINDOW_MS,
  )
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } },
    )
  }

  return NextResponse.json({ items: await searchPocket(kind, query) })
}

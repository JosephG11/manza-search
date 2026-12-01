import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { resolvePocketItems } from '@/features/pocket/server'

const bodySchema = z.object({
  items: z
    .array(
      z.object({
        kind: z.enum(['article', 'book', 'music', 'image']),
        source: z.enum(['convex', 'payload']),
        refId: z.string().min(1).max(64),
      }),
    )
    .max(100),
})

// POST /api/pocket/resolve — summaries for container references (editor previews).
export async function POST(request: NextRequest) {
  const body = bodySchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return NextResponse.json({ error: 'Invalid body' }, { status: 400 })

  return NextResponse.json({ items: await resolvePocketItems(body.data.items) })
}

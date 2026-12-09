import { auth } from '@clerk/nextjs/server'
import { createHash } from 'node:crypto'
import { fetchQuery } from 'convex/nextjs'
import { NextResponse } from 'next/server'
import { api } from '../../../../../convex/_generated/api'

// Signs a direct browser → Cloudinary upload for Monza content (images, and MP3s for albums).
// Only editors get a signature, so the API secret never leaves the server and nobody else can
// upload. The folder is chosen here, never by the browser.
const UPLOAD_FOLDERS = { image: 'monza-articles', audio: 'monza-music' } as const

// Cloudinary's signature: SHA-1 of the alphabetically sorted params plus the API secret.
// Done by hand on purpose: importing the `cloudinary` SDK here changed how it gets bundled and
// broke the Payload Cloudinary adapter in production builds (`v2.config is not a function`).
function signParams(params: Record<string, string | number>, apiSecret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&')
  return createHash('sha1')
    .update(toSign + apiSecret)
    .digest('hex')
}

export async function POST(request: Request) {
  const { userId, getToken } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.NEXT_PUBLIC_CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET

  if (!cloudName || !apiKey || !apiSecret) {
    console.error('upload-signature: Cloudinary env vars are missing')
    return NextResponse.json({ error: 'Uploads are not configured' }, { status: 500 })
  }

  const token = await getToken({ template: 'convex' })
  const role = await fetchQuery(api.articles.viewerRole, {}, { token: token ?? undefined })

  if (!role.isEditor) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body: unknown = await request.json().catch(() => null)
  const kind =
    body && typeof body === 'object' && (body as { kind?: unknown }).kind === 'audio'
      ? 'audio'
      : 'image'

  const timestamp = Math.round(Date.now() / 1000)
  const params = { folder: UPLOAD_FOLDERS[kind], timestamp }
  const signature = signParams(params, apiSecret)

  return NextResponse.json({ ...params, signature, apiKey, cloudName })
}

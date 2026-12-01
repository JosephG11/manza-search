import type { CloudinaryImage } from '../types'

const MAX_FILE_BYTES = 10 * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']

export const ACCEPTED_IMAGE_TYPES = ACCEPTED_TYPES.join(',')

type Signature = {
  signature: string
  timestamp: number
  folder: string
  apiKey: string
  cloudName: string
}

// Direct browser → Cloudinary upload, signed by our API (editors only). Returns what Convex
// stores: URL + public_id.
export async function uploadImage(file: File): Promise<CloudinaryImage> {
  if (!ACCEPTED_TYPES.includes(file.type))
    throw new Error('Use a JPG, PNG, WebP, GIF or AVIF image')
  if (file.size > MAX_FILE_BYTES) throw new Error('Image must be 10MB or smaller')

  const signatureRes = await fetch('/api/monza-articles/upload-signature', { method: 'POST' })
  if (!signatureRes.ok) {
    throw new Error(
      signatureRes.status === 403 ? 'Only editors can upload images' : 'Unable to start the upload',
    )
  }
  const { signature, timestamp, folder, apiKey, cloudName }: Signature = await signatureRes.json()

  const form = new FormData()
  form.append('file', file)
  form.append('api_key', apiKey)
  form.append('timestamp', String(timestamp))
  form.append('folder', folder)
  form.append('signature', signature)

  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  })
  if (!uploadRes.ok) throw new Error('Image upload failed')

  const json: { secure_url: string; public_id: string; width?: number; height?: number } =
    await uploadRes.json()

  return { url: json.secure_url, publicId: json.public_id, width: json.width, height: json.height }
}

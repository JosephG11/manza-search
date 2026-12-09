import type { Doc } from '../../../convex/_generated/dataModel'

export type CloudinaryAudio = NonNullable<Doc<'albumTracks'>['audio']>

const MAX_FILE_BYTES = 50 * 1024 * 1024
const ACCEPTED_TYPES = ['audio/mpeg', 'audio/mp3']

export const ACCEPTED_AUDIO_TYPES = '.mp3,audio/mpeg'

type Signature = {
  signature: string
  timestamp: number
  folder: string
  apiKey: string
  cloudName: string
}

// Direct browser → Cloudinary upload of an MP3, signed by our API (editors only). Cloudinary
// stores audio under the `video` resource type and returns its duration.
export async function uploadAudio(file: File): Promise<CloudinaryAudio> {
  const isMp3 = ACCEPTED_TYPES.includes(file.type) || /\.mp3$/i.test(file.name)
  if (!isMp3) throw new Error('Use an MP3 file')
  if (file.size > MAX_FILE_BYTES) throw new Error('Songs must be 50MB or smaller')

  const signatureRes = await fetch('/api/monza-articles/upload-signature', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'audio' }),
  })
  if (!signatureRes.ok) {
    throw new Error(
      signatureRes.status === 403 ? 'Only editors can upload songs' : 'Unable to start the upload',
    )
  }
  const { signature, timestamp, folder, apiKey, cloudName }: Signature = await signatureRes.json()

  const form = new FormData()
  form.append('file', file)
  form.append('api_key', apiKey)
  form.append('timestamp', String(timestamp))
  form.append('folder', folder)
  form.append('signature', signature)

  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
    method: 'POST',
    body: form,
  })
  if (!uploadRes.ok) throw new Error('Song upload failed')

  const json: { secure_url: string; public_id: string; duration?: number; bytes?: number } =
    await uploadRes.json()

  return {
    url: json.secure_url,
    publicId: json.public_id,
    duration: json.duration,
    bytes: json.bytes,
  }
}

// Song title from a file name: "01 - Tonight I'm lovin' you.mp3" → "Tonight I'm lovin' you".
export function titleFromFileName(name: string) {
  return (
    name
      .replace(/\.[^.]+$/, '')
      .replace(/^\s*\d+\s*[-_.)]\s*/, '')
      .replace(/[_]+/g, ' ')
      .trim() || 'Untitled'
  )
}

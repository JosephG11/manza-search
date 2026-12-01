import { z } from 'zod'
import type { WikipediaArticle, WikipediaImage, WikipediaSection, WikipediaSource } from './types'

// Pure parsing of Wikipedia API responses. No fetch here so it can be tested with fixtures.
// Every field the API may omit has a default, and malformed items are dropped instead of
// throwing: one bad external link must never take down the whole article page (RFC 002).

export const MAX_IMAGES = 20
export const MAX_RELATED = 20
export const MAX_SOURCES = 10

const SKIPPED_SECTIONS = new Set([
  'references',
  'external links',
  'see also',
  'notes',
  'further reading',
  'bibliography',
  'footnotes',
  'citations',
  'sources',
])

const IGNORED_IMAGE_PATTERN =
  /\.(svg|ogg|ogv|webm|mid|pdf|tif|tiff)$|icon|logo|flag_of|symbol|commons-|edit-|wikidata|ambox/i

const articlePageSchema = z.object({
  title: z.string(),
  extract: z.string().optional(),
  fullurl: z.string().optional(),
  original: z.object({ source: z.string() }).partial().optional().catch(undefined),
  links: z
    .array(z.object({ title: z.string() }).partial())
    .catch([])
    .default([]),
  extlinks: z
    .array(z.object({ '*': z.string() }).partial())
    .catch([])
    .default([]),
})

export const articleResponseSchema = z.object({
  query: z.object({ pages: z.record(z.string(), z.unknown()).optional() }).optional(),
})

const imageInfoPageSchema = z.object({
  title: z.string(),
  imageinfo: z
    .array(
      z.object({
        url: z.string(),
        thumburl: z.string().optional(),
        width: z.number(),
        height: z.number(),
        extmetadata: z
          .object({ ImageDescription: z.object({ value: z.string() }).optional() })
          .optional()
          .catch(undefined),
      }),
    )
    .optional()
    .catch(undefined),
})

export const imagesResponseSchema = z.object({
  query: z.object({ pages: z.record(z.string(), z.unknown()).optional() }).optional(),
})

export function safeHostname(url: string | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url, 'https://en.wikipedia.org')
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return parsed.hostname.replace(/^www\./, '') || null
  } catch {
    return null
  }
}

function toAbsoluteUrl(url: string): string {
  return url.startsWith('//') ? `https:${url}` : url
}

export function parseSections(extract: string): Pick<WikipediaArticle, 'intro' | 'sections'> {
  const intro: string[] = []
  const sections: WikipediaSection[] = []
  let current: WikipediaSection | null = null
  let skipping = false

  for (const rawLine of extract.split('\n')) {
    const line = rawLine.trim()
    if (!line) continue

    const heading = line.match(/^(={2,6})\s*(.+?)\s*\1$/)
    if (heading) {
      const title = heading[2]!
      skipping = SKIPPED_SECTIONS.has(title.toLowerCase())
      current = skipping ? null : { title, paragraphs: [] }
      if (current) sections.push(current)
      continue
    }

    if (skipping) continue
    if (current) current.paragraphs.push(line)
    else intro.push(line)
  }

  return { intro, sections: sections.filter((section) => section.paragraphs.length > 0) }
}

export function parseImages(json: unknown): WikipediaImage[] {
  const response = imagesResponseSchema.safeParse(json)
  if (!response.success) return []

  return Object.values(response.data.query?.pages ?? {})
    .flatMap((raw) => {
      const page = imageInfoPageSchema.safeParse(raw)
      if (!page.success || IGNORED_IMAGE_PATTERN.test(page.data.title)) return []

      const info = page.data.imageinfo?.[0]
      if (!info || info.width < 200 || info.height < 200) return []

      const description = info.extmetadata?.ImageDescription?.value.replace(/<[^>]*>/g, '').trim()
      const caption = description || page.data.title.replace(/^File:/, '').replace(/\.\w+$/, '')

      return [
        {
          url: toAbsoluteUrl(info.url),
          thumbnail: toAbsoluteUrl(info.thumburl ?? info.url),
          caption,
          width: info.width,
          height: info.height,
        },
      ]
    })
    .filter((image, index, all) => all.findIndex((other) => other.url === image.url) === index)
    .slice(0, MAX_IMAGES)
}

function parseSources(extlinks: { '*'?: string }[]): WikipediaSource[] {
  const seen = new Set<string>()

  return extlinks
    .flatMap((link) => {
      const url = link['*'] ? toAbsoluteUrl(link['*']) : undefined
      const label = safeHostname(url)
      if (!url || !label || seen.has(url)) return []
      seen.add(url)
      return [{ label, link: url }]
    })
    .slice(0, MAX_SOURCES)
}

// Returns null when the response isn't a usable article (missing page, disambiguation,
// empty extract or unexpected shape). Callers render not-found in that case.
export function parseArticle(
  json: unknown,
  images: WikipediaImage[],
  requestedTitle = '',
): WikipediaArticle | null {
  const response = articleResponseSchema.safeParse(json)
  const rawPage = response.success ? Object.values(response.data.query?.pages ?? {})[0] : undefined
  if (rawPage === undefined) return null

  const parsed = articlePageSchema.safeParse(rawPage)
  if (!parsed.success) {
    console.error(
      `Invalid Wikipedia article response for "${requestedTitle}":`,
      parsed.error.issues,
    )
    return null
  }

  const page = parsed.data
  if (!page.extract || !page.fullurl) return null

  const { intro, sections } = parseSections(page.extract)
  if (intro.length === 0 && sections.length === 0) return null
  if (/\bmay refer to\b/i.test(intro[0] ?? '')) return null

  const related = [
    ...new Set(page.links.flatMap((link) => (link.title ? [link.title] : []))),
  ].slice(0, MAX_RELATED)

  return {
    title: page.title,
    url: page.fullurl,
    heroImage: page.original?.source
      ? toAbsoluteUrl(page.original.source)
      : (images[0]?.url ?? null),
    intro,
    sections,
    images,
    related,
    sources: parseSources(page.extlinks),
  }
}

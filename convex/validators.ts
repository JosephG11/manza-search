import { v } from 'convex/values'

export const contentTypeValidator = v.union(
  v.literal('article'),
  v.literal('image'),
  v.literal('book'),
  v.literal('link'),
  v.literal('video'),
)

export const externalContentValidator = v.object({
  url: v.string(),
  title: v.string(),
  thumbnail: v.optional(v.string()),
  source: v.optional(v.string()),
})

export const indexSectionValidator = v.union(
  v.literal('scope'),
  v.literal('art'),
  v.literal('img'),
  v.literal('sound'),
  v.literal('literature'),
  v.literal('travel'),
  v.literal('healthAndWellness'),
)

export const cityValidator = v.object({
  id: v.number(),
  name: v.string(),
  region: v.string(),
  country: v.string(),
  lat: v.number(),
  lon: v.number(),
  timeZone: v.string(),
})

// Monza articles (RFC 009) ------------------------------------------------------------------

export const contentStatusValidator = v.union(v.literal('draft'), v.literal('published'))

export const articleSectionTypeValidator = v.union(
  v.literal('text'),
  v.literal('imageLeft'),
  v.literal('imageRight'),
  v.literal('imageDouble'),
  v.literal('imageCenter'),
  v.literal('container'),
)

// Cloudinary asset. `publicId` is kept so the image can be transformed or deleted later.
export const cloudinaryImageValidator = v.object({
  url: v.string(),
  publicId: v.string(),
  width: v.optional(v.number()),
  height: v.optional(v.number()),
  alt: v.optional(v.string()),
})

export const containerItemKindValidator = v.union(
  v.literal('article'),
  v.literal('book'),
  v.literal('music'),
  v.literal('image'),
)

// Reference to library content shown inside a `container` section (RFC 009 phase 3).
export const containerItemValidator = v.object({
  kind: containerItemKindValidator,
  source: v.union(v.literal('convex'), v.literal('payload')),
  refId: v.string(),
})

export const articleSectionInputValidator = v.object({
  key: v.string(),
  label: v.string(),
  type: articleSectionTypeValidator,
  content: v.optional(v.any()),
  images: v.optional(v.array(cloudinaryImageValidator)),
  containerKind: v.optional(containerItemKindValidator),
  items: v.optional(v.array(containerItemValidator)),
})

export const articleAuthorValidator = v.object({
  name: v.string(),
  role: v.optional(v.string()),
  userId: v.optional(v.id('users')),
})

export const articleSourceValidator = v.object({
  name: v.string(),
  url: v.string(),
})

export const articleSidebarLinkValidator = v.object({
  label: v.string(),
  sectionKey: v.string(),
})

// Monza books (RFC 011) ---------------------------------------------------------------------

export const bookMetaValidator = v.object({
  pages: v.optional(v.number()),
  publishedAt: v.optional(v.string()),
  publisher: v.optional(v.string()),
  language: v.optional(v.string()),
  genre: v.optional(v.array(v.string())),
  audience: v.optional(v.string()),
})

export const bookShopValidator = v.object({
  name: v.string(),
  url: v.optional(v.string()),
  price: v.optional(v.number()),
})

export const bookPageInputValidator = v.object({
  key: v.string(),
  chapterTitle: v.optional(v.string()),
  content: v.optional(v.any()),
  image: v.optional(cloudinaryImageValidator),
  caption: v.optional(v.string()),
})

// Badges (2026-12 week 1) -------------------------------------------------------------------

// A link tile inside a badge: library content (article/book/album) or any link, with a cover.
export const badgeItemInputValidator = v.object({
  title: v.string(),
  href: v.string(),
  coverUrl: v.optional(v.string()),
  coverPublicId: v.optional(v.string()),
})

// Music albums (RFC 016) --------------------------------------------------------------------

export const albumMetaValidator = v.object({
  publishedAt: v.optional(v.string()),
  publisher: v.optional(v.string()),
  language: v.optional(v.string()),
  genre: v.optional(v.array(v.string())),
  audience: v.optional(v.string()),
  producers: v.optional(v.string()),
  writers: v.optional(v.string()),
})

// Cloudinary audio asset (uploaded as resource_type `video`, which is how Cloudinary stores audio).
export const cloudinaryAudioValidator = v.object({
  url: v.string(),
  publicId: v.string(),
  duration: v.optional(v.number()), // seconds
  bytes: v.optional(v.number()),
})

export const albumTrackInputValidator = v.object({
  key: v.string(),
  title: v.string(),
  audio: v.optional(cloudinaryAudioValidator),
})

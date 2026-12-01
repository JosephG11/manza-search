// Convex book → Payload Book adapter used by the reader (RFC 011). Run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toPayloadBook } from '../toPayloadBook.ts'

const image = { url: 'https://res.cloudinary.com/x/a.jpg', publicId: 'monza-articles/a' }
const text = (value) => ({ root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: value }] }] } })
const page = (key, extra = {}) => ({ _id: key, key, order: 0, bookId: 'b', _creationTime: 0, ...extra })

const book = {
  _id: 'b1',
  _creationTime: 0,
  title: 'Stars',
  titleLower: 'stars',
  authorId: 'u1',
  authorName: 'Brian',
  cover: image,
  shop: { name: 'Shop', url: 'https://shop.com', price: 9 },
  status: 'published',
  updatedAt: 0,
  pages: [
    page('p1', { content: text('intro') }),
    page('p2', { chapterTitle: 'The Night Market', content: text('one') }),
    page('p3', { image, caption: 'A view' }),
    page('p4', { chapterTitle: 'The Collector', image, content: text('two') }),
  ],
}

test('groups pages into chapters, with a default chapter before the first title', () => {
  const chapters = toPayloadBook(book).content.chapters
  assert.deepEqual(chapters.map((c) => c.title), ['Pages', 'The Night Market', 'The Collector'])
  assert.deepEqual(chapters.map((c) => c.content.length), [1, 2, 1])
})

test('image-only page becomes imagePage; image + text becomes textPage with an upload node', () => {
  const [, second, third] = toPayloadBook(book).content.chapters
  assert.equal(second.content[1].blockType, 'imagePage')
  assert.equal(second.content[1].image.cloudinary.public_id, 'monza-articles/a')
  const body = third.content[0].body.root.children
  assert.equal(third.content[0].blockType, 'textPage')
  assert.equal(body[0].type, 'upload')
  assert.equal(body[0].value.mimeType, 'image/jpeg')
})

test('shop maps to a custom link and price', () => {
  const { meta, content } = toPayloadBook(book)
  assert.equal(meta.shop.enableLink, true)
  assert.equal(meta.shop.link.url, 'https://shop.com')
  assert.equal(meta.price, 9)
  assert.equal(content.cover.cloudinary.secure_url, image.url)
})

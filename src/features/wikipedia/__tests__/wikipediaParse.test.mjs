// Regression tests for RFC 002 (Batman page crash). Run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parseArticle, parseImages, safeHostname } from '../wikipediaParse.ts'

const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'))

const page = (overrides) => ({
  query: {
    pages: {
      1: {
        title: 'Test',
        extract: 'Intro paragraph.\n== History ==\nSome history.',
        fullurl: 'https://en.wikipedia.org/wiki/Test',
        ...overrides,
      },
    },
  },
})

test('Batman fixture renders a full article', () => {
  const images = parseImages(fixture('batman-images'))
  const article = parseArticle(fixture('batman'), images, 'Batman')

  assert.ok(article)
  assert.equal(article.title, 'Batman')
  assert.ok(article.intro.length > 0)
  assert.ok(article.sections.length > 0)
  assert.ok(article.sources.length > 0)
  assert.ok(article.sources.every((source) => source.label && source.link))
  assert.ok(images.length > 0)
  assert.equal(article.heroImage, images[0].url)
})

test('malformed external links are dropped instead of throwing', () => {
  const article = parseArticle(
    page({
      extlinks: [
        { '*': 'http://[::1' },
        {},
        { '*': '' },
        { '*': 'javascript:alert(1)' },
        { '*': '//example.org/path' },
        { '*': 'https://www.good.com/a' },
        { '*': 'https://www.good.com/a' },
      ],
    }),
    [],
  )

  assert.deepEqual(article.sources, [
    { label: 'example.org', link: 'https://example.org/path' },
    { label: 'good.com', link: 'https://www.good.com/a' },
  ])
})

test('missing optional fields fall back to defaults', () => {
  const article = parseArticle(page({ links: undefined, extlinks: 'oops', original: 42 }), [])

  assert.ok(article)
  assert.deepEqual(article.related, [])
  assert.deepEqual(article.sources, [])
  assert.equal(article.heroImage, null)
})

test('unusable responses return null', () => {
  assert.equal(parseArticle(null, []), null)
  assert.equal(parseArticle({}, []), null)
  assert.equal(parseArticle({ error: { code: 'x' } }, []), null)
  assert.equal(
    parseArticle({ query: { pages: { '-1': { title: 'Nope', missing: '' } } } }, []),
    null,
  )
  assert.equal(parseArticle({ query: { pages: { 1: { extract: 'no title' } } } }, []), null)
  assert.equal(parseArticle(page({ extract: 'Foo may refer to:' }), []), null)
})

test('broken image entries are skipped', () => {
  const images = parseImages({
    query: {
      pages: {
        1: { title: 'File:Missing.jpg', missing: '' },
        2: { title: 'File:Bad.jpg', imageinfo: [{ url: 'x' }] },
        3: {
          title: 'File:Ok.jpg',
          imageinfo: [{ url: 'https://a/b.jpg', width: 800, height: 600 }],
        },
      },
    },
  })

  assert.equal(images.length, 1)
  assert.equal(images[0].caption, 'Ok')
})

test('safeHostname never throws', () => {
  assert.equal(safeHostname(undefined), null)
  assert.equal(safeHostname('http://[::1'), null)
  assert.equal(safeHostname('mailto:a@b.com'), null)
  assert.equal(safeHostname('https://www.example.com/x'), 'example.com')
})

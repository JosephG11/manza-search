import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolveFiloGroups, resolveFiloRows } from '../externalFiloContent.ts'

const mongoId = '507f1f77bcf86cd799439011'
const convexId = 'j57c6d4v3n2b1m9x8z7k6p5q4r3s2t1v'

for (const section of ['saved', 'pinned']) {
  test(`${section}: mixed database IDs do not poison the list and keep their order`, async () => {
    const rows = [
      { contentId: convexId, contentType: 'article' },
      {
        contentId: 'https://example.com',
        contentType: 'link',
        external: { url: 'https://example.com', title: 'Web' },
      },
      { contentId: mongoId, contentType: 'article' },
      { contentId: 'invalid-image', contentType: 'image' },
    ]
    const calls = []
    const result = await resolveFiloRows(rows, {
      loadPayload: async (type, ids) => {
        calls.push(['payload', type, ids])
        for (const id of ids) assert.match(id, /^[a-f\d]{24}$/i)
        return ids.map((id) => ({ id, type, title: 'Payload' }))
      },
      loadConvex: async (type, ids) => {
        calls.push(['convex', type, ids])
        return ids.map((id) => ({ id, type: 'link', url: '/articles/title-1', title: 'Manza' }))
      },
    })
    assert.deepEqual(
      result.map((item) => item.id),
      [convexId, 'https://example.com', mongoId],
    )
    assert.equal(result[0].url, '/articles/title-1')
    assert.deepEqual(calls, [
      ['payload', 'article', [mongoId]],
      ['convex', 'article', [convexId]],
    ])
  })
}

test('external-only rows never initialize either database', async () => {
  const fail = async () => assert.fail('unexpected database query')
  const result = await resolveFiloRows(
    [
      {
        contentId: 'video',
        contentType: 'video',
        external: { url: 'https://example.com/video', title: 'Video' },
      },
    ],
    { loadPayload: fail, loadConvex: fail },
  )
  assert.equal(result[0].type, 'video')
  assert.deepEqual(await resolveFiloRows([], { loadPayload: fail, loadConvex: fail }), [])
})

test('books go to their own backend; deleted/unpublished/invalid references can be omitted', async () => {
  const calls = []
  const result = await resolveFiloRows(
    [
      { contentId: convexId, contentType: 'book' },
      { contentId: mongoId, contentType: 'book' },
      { contentId: 'missing', contentType: 'article' },
    ],
    {
      loadPayload: async (type, ids) => {
        calls.push([type, ids])
        return [{ id: mongoId, type: 'book' }]
      },
      loadConvex: async (type) => (type === 'book' ? [{ id: convexId, type: 'book' }] : []),
    },
  )
  assert.deepEqual(calls, [['book', [mongoId]]])
  assert.deepEqual(
    result.map((item) => item.id),
    [convexId, mongoId],
  )
})

test('deduplicates reads and batches Convex lookups to respect the 100-item query cap', async () => {
  const ids = Array.from({ length: 101 }, (_, i) => `convex-${i}`)
  const batches = []
  const rows = [...ids, ids[0]].map((contentId) => ({ contentId, contentType: 'article' }))
  const result = await resolveFiloRows(rows, {
    loadPayload: async () => assert.fail('unexpected MongoDB query'),
    loadConvex: async (type, batch) => {
      batches.push(batch.length)
      return batch.map((id) => ({ id, type: 'link', title: id, url: `/articles/${id}` }))
    },
  })
  assert.deepEqual(batches, [100, 1])
  assert.equal(result.length, 101)
})

test('full book reads use the lower 50-item query cap', async () => {
  const batches = []
  const rows = Array.from({ length: 51 }, (_, i) => ({
    contentId: `book-${i}`,
    contentType: 'book',
  }))
  const result = await resolveFiloRows(rows, {
    loadPayload: async () => assert.fail('unexpected MongoDB query'),
    loadConvex: async (type, batch) => {
      batches.push(batch.length)
      return batch.map((id) => ({ id, type: 'book' }))
    },
  })
  assert.deepEqual(batches, [50, 1])
  assert.equal(result.length, 51)
})

test('folders preserve metadata, empty folders, mixed sources, and item ordering', async () => {
  const folders = [
    {
      _id: 'folder-one',
      name: 'Reading',
      items: [
        { contentId: convexId, contentType: 'article' },
        { contentId: mongoId, contentType: 'article' },
      ],
    },
    { _id: 'folder-two', name: 'Empty', items: [] },
  ]
  const loaders = {
    loadPayload: async (type, ids) => {
      ids.forEach((id) => assert.match(id, /^[a-f\d]{24}$/i))
      return ids.map((id) => ({ id, type }))
    },
    loadConvex: async (type, ids) =>
      ids.map((id) => ({ id, type: 'link', title: 'Manza', url: '/articles/example' })),
  }
  const result = await resolveFiloGroups(folders, (rows) => resolveFiloRows(rows, loaders))
  assert.deepEqual(
    result.map((folder) => [folder._id, folder.name]),
    [
      ['folder-one', 'Reading'],
      ['folder-two', 'Empty'],
    ],
  )
  assert.deepEqual(
    result[0].items.map((item) => item.id),
    [convexId, mongoId],
  )
  assert.deepEqual(result[1].items, [])
  assert.deepEqual(await resolveFiloGroups([], async () => assert.fail('unexpected read')), [])
})

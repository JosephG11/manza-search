// Sanitizer for Monza article rich text (RFC 009). Run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  isRichTextEmpty,
  sanitizeLinkUrl,
  sanitizeRichText,
  toLexicalEditorState,
} from '../../../../convex/lib/richText.ts'

const text = (value, format = 0) => ({ type: 'text', text: value, format })
const doc = (...children) => ({ root: { type: 'root', children } })
const paragraph = (...children) => ({ type: 'paragraph', children })

test('drops dangerous links but keeps their text', () => {
  const state = sanitizeRichText(
    doc(paragraph({ type: 'link', url: 'javascript:alert(1)', children: [text('click')] })),
  )
  assert.deepEqual(
    state.root.children[0].children.map((n) => n.text),
    ['click'],
  )
  assert.equal(JSON.stringify(state).includes('javascript'), false)
})

test('normalizes lexical links to payload shape and back', () => {
  const state = sanitizeRichText(
    doc(paragraph({ type: 'link', url: 'https://a.com', target: '_blank', children: [text('a')] })),
  )
  const link = state.root.children[0].children[0]
  assert.deepEqual(link.fields, { linkType: 'custom', url: 'https://a.com', newTab: true })

  const lexical = toLexicalEditorState(state).root.children[0].children[0]
  assert.equal(lexical.url, 'https://a.com')
  assert.equal(lexical.target, '_blank')
  assert.equal(lexical.fields, undefined)
})

test('unknown nodes are unwrapped, formats limited to bold/italic, h1 becomes h2', () => {
  const state = sanitizeRichText(
    doc(
      { type: 'heading', tag: 'h1', children: [text('Title')] },
      { type: 'quote', children: [paragraph(text('q', 1 | 4 | 16))] },
      { type: 'upload', value: { id: 'x' } },
    ),
  )
  assert.equal(state.root.children[0].tag, 'h2')
  assert.equal(state.root.children[1].type, 'paragraph')
  assert.equal(state.root.children[1].children[0].format, 1)
  assert.equal(state.root.children.length, 2)
})

test('inline nodes at root get wrapped in a paragraph; garbage becomes empty doc', () => {
  assert.equal(sanitizeRichText(doc(text('x'))).root.children[0].type, 'paragraph')
  for (const input of [null, 'html', { root: 1 }, []]) {
    const state = sanitizeRichText(input)
    assert.equal(state.root.children.length, 1)
    assert.ok(isRichTextEmpty(state))
  }
})

test('sanitizeLinkUrl', () => {
  assert.equal(sanitizeLinkUrl('/articles/x'), '/articles/x')
  assert.equal(sanitizeLinkUrl('//evil.com'), null)
  assert.equal(sanitizeLinkUrl('data:text/html,x'), null)
  assert.equal(sanitizeLinkUrl('example.com/a'), 'https://example.com/a')
  assert.equal(sanitizeLinkUrl('mailto:a@b.c'), 'mailto:a@b.c')
})

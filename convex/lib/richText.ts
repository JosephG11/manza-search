// Rich text of Monza article sections. Stored as Lexical JSON in Payload's shape so the existing
// Payload renderer (`@/components/RichText`) draws it. Used by Convex mutations (on save) and by
// the frontend (on render and when loading into the editor). Pure, no imports.
//
// v1 only allows: paragraphs, h2/h3, bold/italic text, links, bullet/numbered lists.

type JsonObject = Record<string, unknown>

export type RichTextNode = JsonObject & { type: string; children?: RichTextNode[] }

export type RichTextState = { root: RichTextNode }

const MAX_DEPTH = 12
const MAX_NODES = 5000
const MAX_TEXT_LENGTH = 100_000

const IS_BOLD = 1
const IS_ITALIC = 2
const ALLOWED_FORMAT = IS_BOLD | IS_ITALIC
const HEADING_TAGS = new Set(['h2', 'h3'])
const ALIGNMENTS = new Set(['', 'left', 'center', 'right', 'justify', 'start', 'end'])

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

// Only http(s), mailto and same-site links. Blocks `javascript:`, `data:` and friends.
export function sanitizeLinkUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const url = raw.trim()
  if (!url || url.length > 2048) return null
  if (url.startsWith('/') && !url.startsWith('//')) return url
  if (url.startsWith('#')) return url
  if (/^(https?:\/\/|mailto:)/i.test(url)) return url
  if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(url)) return `https://${url}`
  return null
}

function blockBase(node: JsonObject) {
  return {
    direction: node.direction === 'rtl' ? 'rtl' : 'ltr',
    format: typeof node.format === 'string' && ALIGNMENTS.has(node.format) ? node.format : '',
    indent: typeof node.indent === 'number' ? Math.max(0, Math.min(6, Math.floor(node.indent))) : 0,
    version: 1,
  }
}

type Budget = { nodes: number; text: number }

function sanitizeChildren(children: unknown, depth: number, budget: Budget): RichTextNode[] {
  if (!Array.isArray(children) || depth > MAX_DEPTH) return []
  return children.flatMap((child) => sanitizeNode(child, depth + 1, budget))
}

// Returns zero or more nodes: unknown nodes are unwrapped (children kept) or dropped.
function sanitizeNode(node: unknown, depth: number, budget: Budget): RichTextNode[] {
  if (!isObject(node) || typeof node.type !== 'string') return []
  if (++budget.nodes > MAX_NODES) return []

  switch (node.type) {
    case 'text': {
      const text = typeof node.text === 'string' ? node.text : ''
      if (!text) return []
      const remaining = MAX_TEXT_LENGTH - budget.text
      if (remaining <= 0) return []
      budget.text += text.length
      const format = typeof node.format === 'number' ? node.format & ALLOWED_FORMAT : 0
      return [
        {
          type: 'text',
          text: text.slice(0, remaining),
          format,
          detail: 0,
          mode: 'normal',
          style: '',
          version: 1,
        },
      ]
    }

    case 'linebreak':
      return [{ type: 'linebreak', version: 1 }]

    case 'tab':
      return [
        { type: 'tab', text: '\t', format: 0, detail: 0, mode: 'normal', style: '', version: 1 },
      ]

    case 'paragraph':
      return [
        {
          type: 'paragraph',
          ...blockBase(node),
          textFormat: 0,
          textStyle: '',
          children: sanitizeChildren(node.children, depth, budget),
        },
      ]

    case 'heading': {
      const tag = typeof node.tag === 'string' && HEADING_TAGS.has(node.tag) ? node.tag : 'h2'
      return [
        {
          type: 'heading',
          tag,
          ...blockBase(node),
          children: sanitizeChildren(node.children, depth, budget),
        },
      ]
    }

    case 'list': {
      const listType = node.listType === 'number' ? 'number' : 'bullet'
      const children = sanitizeChildren(node.children, depth, budget).filter(
        (child) => child.type === 'listitem',
      )
      if (children.length === 0) return []
      return [
        {
          type: 'list',
          listType,
          tag: listType === 'number' ? 'ol' : 'ul',
          start: typeof node.start === 'number' ? Math.max(1, Math.floor(node.start)) : 1,
          ...blockBase(node),
          children,
        },
      ]
    }

    case 'listitem':
      return [
        {
          type: 'listitem',
          value: typeof node.value === 'number' ? Math.max(1, Math.floor(node.value)) : 1,
          ...blockBase(node),
          children: sanitizeChildren(node.children, depth, budget),
        },
      ]

    // Payload shape: `fields.url`. Lexical shape (@lexical/link): `url` / `target`.
    case 'link':
    case 'autolink': {
      const children = sanitizeChildren(node.children, depth, budget)
      const fields = isObject(node.fields) ? node.fields : {}
      const url = sanitizeLinkUrl(fields.url ?? node.url)
      if (!url) return children
      const newTab = fields.newTab === true || node.target === '_blank'
      return [
        {
          type: 'link',
          fields: { linkType: 'custom', url, newTab },
          ...blockBase(node),
          version: 3,
          children,
        },
      ]
    }

    default:
      return sanitizeChildren(node.children, depth, budget)
  }
}

const emptyParagraph = (): RichTextNode => ({
  type: 'paragraph',
  direction: 'ltr',
  format: '',
  indent: 0,
  version: 1,
  textFormat: 0,
  textStyle: '',
  children: [],
})

// Normalizes any input into a safe editor state. Inline nodes at the root are wrapped in a
// paragraph, because Lexical's root only accepts block nodes.
export function sanitizeRichText(input: unknown): RichTextState {
  const root = isObject(input) && isObject(input.root) ? input.root : null
  const budget: Budget = { nodes: 0, text: 0 }
  const blocks: RichTextNode[] = []
  let inline: RichTextNode | null = null

  for (const child of sanitizeChildren(root?.children, 0, budget)) {
    const isBlock = ['paragraph', 'heading', 'list'].includes(child.type)
    if (isBlock) {
      inline = null
      blocks.push(child)
    } else {
      if (!inline) {
        inline = emptyParagraph()
        blocks.push(inline)
      }
      inline.children!.push(child)
    }
  }

  return {
    root: {
      type: 'root',
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
      children: blocks.length > 0 ? blocks : [emptyParagraph()],
    },
  }
}

export function isRichTextEmpty(state: RichTextState | null | undefined): boolean {
  if (!state) return true
  const hasText = (node: RichTextNode): boolean =>
    (node.type === 'text' && typeof node.text === 'string' && node.text.trim() !== '') ||
    (node.children ?? []).some(hasText)
  return !hasText(state.root)
}

// Payload link shape → @lexical/link shape, for loading into the client editor.
export function toLexicalEditorState(state: RichTextState): RichTextState {
  const convert = (node: RichTextNode): RichTextNode => {
    const children = node.children?.map(convert)
    if (node.type === 'link' && isObject(node.fields)) {
      const { fields, ...rest } = node
      return {
        ...rest,
        version: 1,
        url: typeof fields.url === 'string' ? fields.url : '',
        target: fields.newTab ? '_blank' : null,
        rel: fields.newTab ? 'noopener noreferrer' : null,
        title: null,
        children,
      }
    }
    return children ? { ...node, children } : node
  }

  return { root: convert(state.root) }
}

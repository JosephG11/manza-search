'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { $isLinkNode, LinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link'
import {
  $isListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListItemNode,
  ListNode,
  REMOVE_LIST_COMMAND,
} from '@lexical/list'
import { LexicalComposer, type InitialConfigType } from '@lexical/react/LexicalComposer'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { ContentEditable } from '@lexical/react/LexicalContentEditable'
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary'
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin'
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin'
import { ListPlugin } from '@lexical/react/LexicalListPlugin'
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin'
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin'
import { $createHeadingNode, $isHeadingNode, HeadingNode } from '@lexical/rich-text'
import { $setBlocksType } from '@lexical/selection'
import { $findMatchingParent, $getNearestNodeOfType } from '@lexical/utils'
import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  type EditorState,
  type LexicalNode,
} from 'lexical'
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Pilcrow } from 'lucide-react'
import { cn } from '@/utilities/ui'
import {
  sanitizeLinkUrl,
  sanitizeRichText,
  toLexicalEditorState,
  type RichTextState,
} from '../../../../convex/lib/richText'

// WYSIWYG for one article section. v1 only has the basics agreed on 2026-11-30: bold, italic,
// links, h2/h3 and lists. Content is emitted in Payload's Lexical JSON shape (sanitized).

const theme: InitialConfigType['theme'] = {
  paragraph: 'mb-3',
  heading: { h2: 'mb-3 text-2xl font-bold', h3: 'mb-3 text-xl font-semibold' },
  text: { bold: 'font-bold', italic: 'italic' },
  link: 'text-secondary-blue underline',
  list: {
    ul: 'mb-3 list-disc pl-6',
    ol: 'mb-3 list-decimal pl-6',
    listitem: 'mb-1',
    nested: { listitem: 'list-none' },
  },
}

type BlockType = 'paragraph' | 'h2' | 'h3' | 'bullet' | 'number'

type ToolbarState = { bold: boolean; italic: boolean; link: boolean; block: BlockType }

const initialToolbar: ToolbarState = { bold: false, italic: false, link: false, block: 'paragraph' }

function ToolbarButton({
  active,
  label,
  onClick,
  children,
}: {
  active?: boolean
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        'flex size-8 items-center justify-center rounded border-2 border-transparent text-black hover:bg-slate-200',
        active && 'border-black bg-slate-200',
      )}
    >
      {children}
    </button>
  )
}

function Toolbar() {
  const [editor] = useLexicalComposerContext()
  const [state, setState] = useState<ToolbarState>(initialToolbar)
  const [linkDraft, setLinkDraft] = useState<string | null>(null)
  const [linkError, setLinkError] = useState(false)

  useEffect(
    () =>
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          const selection = $getSelection()
          if (!$isRangeSelection(selection)) return

          const anchor = selection.anchor.getNode()
          const top: LexicalNode =
            anchor.getKey() === 'root' ? anchor : anchor.getTopLevelElementOrThrow()
          let block: BlockType = 'paragraph'

          if ($isListNode(top)) {
            const list = $getNearestNodeOfType(anchor, ListNode)
            block = (list ?? top).getListType() === 'number' ? 'number' : 'bullet'
          } else if ($isHeadingNode(top)) {
            block = top.getTag() === 'h3' ? 'h3' : 'h2'
          }

          setState({
            bold: selection.hasFormat('bold'),
            italic: selection.hasFormat('italic'),
            link: !!$findMatchingParent(anchor, $isLinkNode),
            block,
          })
        })
      }),
    [editor],
  )

  const setBlock = useCallback(
    (block: BlockType) => {
      if (block === 'bullet' || block === 'number') {
        const isSame = state.block === block
        editor.dispatchCommand(
          isSame
            ? REMOVE_LIST_COMMAND
            : block === 'bullet'
              ? INSERT_UNORDERED_LIST_COMMAND
              : INSERT_ORDERED_LIST_COMMAND,
          undefined,
        )
        return
      }

      if (state.block === 'bullet' || state.block === 'number') {
        editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined)
      }

      editor.update(() => {
        const selection = $getSelection()
        if (!$isRangeSelection(selection)) return
        const target = block === state.block ? 'paragraph' : block
        $setBlocksType(selection, () =>
          target === 'paragraph' ? $createParagraphNode() : $createHeadingNode(target),
        )
      })
    },
    [editor, state.block],
  )

  function applyLink() {
    const url = sanitizeLinkUrl(linkDraft)
    if (!url) {
      setLinkError(true)
      return
    }
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, {
      url,
      target: url.startsWith('/') || url.startsWith('#') ? null : '_blank',
      rel: 'noopener noreferrer',
    })
    setLinkDraft(null)
  }

  return (
    <div className="flex flex-wrap items-center gap-1 border-b-2 border-black bg-slate-100 px-2 py-1">
      <ToolbarButton
        label="Bold"
        active={state.bold}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')}
      >
        <Bold className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Italic"
        active={state.italic}
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')}
      >
        <Italic className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label={state.link ? 'Remove link' : 'Add link'}
        active={state.link || linkDraft !== null}
        onClick={() => {
          if (state.link) editor.dispatchCommand(TOGGLE_LINK_COMMAND, null)
          else setLinkDraft((draft) => (draft === null ? 'https://' : null))
        }}
      >
        <Link2 className="size-4" />
      </ToolbarButton>

      <span className="mx-1 h-6 w-px bg-black/30" />

      <ToolbarButton
        label="Paragraph"
        active={state.block === 'paragraph'}
        onClick={() => setBlock('paragraph')}
      >
        <Pilcrow className="size-4" />
      </ToolbarButton>
      <ToolbarButton label="Heading 2" active={state.block === 'h2'} onClick={() => setBlock('h2')}>
        <Heading2 className="size-4" />
      </ToolbarButton>
      <ToolbarButton label="Heading 3" active={state.block === 'h3'} onClick={() => setBlock('h3')}>
        <Heading3 className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Bulleted list"
        active={state.block === 'bullet'}
        onClick={() => setBlock('bullet')}
      >
        <List className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        active={state.block === 'number'}
        onClick={() => setBlock('number')}
      >
        <ListOrdered className="size-4" />
      </ToolbarButton>

      {linkDraft !== null && (
        <form
          className="flex w-full items-center gap-2 pt-1 sm:w-auto sm:pt-0"
          onSubmit={(event) => {
            event.preventDefault()
            applyLink()
          }}
        >
          <input
            autoFocus
            value={linkDraft}
            onChange={(event) => {
              setLinkDraft(event.target.value)
              setLinkError(false)
            }}
            onKeyDown={(event) => event.key === 'Escape' && setLinkDraft(null)}
            placeholder="https://… or /articles/…"
            aria-label="Link URL"
            aria-invalid={linkError}
            className={cn(
              'h-8 min-w-0 flex-1 rounded border-2 border-black px-2 text-sm sm:w-64',
              linkError && 'border-red-600',
            )}
          />
          <button type="submit" className="h-8 rounded bg-black px-3 text-sm text-white">
            Apply
          </button>
        </form>
      )}
    </div>
  )
}

type RichTextEditorProps = {
  value?: RichTextState
  onChange: (value: RichTextState) => void
  placeholder?: string
  ariaLabel: string
}

export function RichTextEditor({ value, onChange, placeholder, ariaLabel }: RichTextEditorProps) {
  // Only read on mount: Lexical owns the state afterwards.
  const initialConfig = useMemo<InitialConfigType>(
    () => ({
      namespace: 'monza-article-section',
      theme,
      nodes: [HeadingNode, ListNode, ListItemNode, LinkNode],
      editorState: value
        ? JSON.stringify(toLexicalEditorState(sanitizeRichText(value)))
        : undefined,
      onError: (error) => console.error('Lexical error:', error),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const handleChange = useCallback(
    (editorState: EditorState) => onChange(sanitizeRichText(editorState.toJSON())),
    [onChange],
  )

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <div className="overflow-hidden rounded border-2 border-black bg-white">
        <Toolbar />
        <div className="relative">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                aria-label={ariaLabel}
                className="min-h-32 px-4 py-3 font-serif text-base outline-none"
              />
            }
            placeholder={
              <p className="pointer-events-none absolute left-4 top-3 font-serif text-neutral-400">
                {placeholder ?? 'Write here…'}
              </p>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
        </div>
      </div>
      <HistoryPlugin />
      <ListPlugin />
      <LinkPlugin validateUrl={(url) => sanitizeLinkUrl(url) !== null} />
      <OnChangePlugin onChange={handleChange} ignoreSelectionChange />
    </LexicalComposer>
  )
}

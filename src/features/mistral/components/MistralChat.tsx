'use client'

import { useEffect, useRef, useState } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { Button } from '@/components/ui/button'
import { cn } from '@/utilities/ui'
import { AiIcon } from './AiIcon'

// Start page suggestions (RFC 013). Clicking one fills the input.
const SUGGESTIONS = [
  'Explain how tree frogs survive in the rainforest',
  'Suggest a book to read this weekend',
  'Plan a 3-day trip to Lisbon',
  'Summarize the history of jazz in 5 points',
  'Give me a healthy breakfast idea',
]

function StartPage({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-4 py-8 text-center">
      <div className="flex flex-col items-center gap-3">
        <span className="rounded-full bg-black px-4 py-1 font-serif text-sm uppercase tracking-wide text-white">
          My AI
        </span>
        <span className="flex size-20 items-center justify-center rounded-full bg-white text-black sm:size-24">
          <AiIcon className="size-14 sm:size-16" />
        </span>
        <h2 className="font-serif text-4xl text-white">
          Hello<span className="sm:hidden">, ask Manza anything</span>
        </h2>
        <p className="hidden font-serif text-lg text-white/70 sm:block">Ask Manza anything.</p>
      </div>

      <ul className="grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SUGGESTIONS.map((suggestion) => (
          <li key={suggestion}>
            <button
              type="button"
              onClick={() => onPick(suggestion)}
              className="h-full w-full rounded-2xl border border-secondary-blue/60 bg-black/30 px-4 py-3 text-left text-sm text-white hover:bg-secondary-blue/20"
            >
              {suggestion}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MistralChat() {
  const { messages, sendMessage, status, stop } = useChat({
    transport: new DefaultChatTransport({ api: '/api/mistral-chat' }),
  })
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const isBusy = status === 'submitted' || status === 'streaming'

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || isBusy) return
    sendMessage({ text: input })
    setInput('')
  }

  return (
    <div className="flex h-full min-h-0 flex-col text-white">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {/* Start page disappears once the user starts typing or sends a message. */}
        {messages.length === 0 && !input && (
          <StartPage
            onPick={(text) => {
              setInput(text)
              inputRef.current?.focus()
            }}
          />
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}
          >
            <div
              className={cn(
                'max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2',
                message.role === 'user' ? 'bg-secondary-blue text-black' : 'bg-black/40 text-white',
              )}
            >
              {message.parts.map((part, i) =>
                part.type === 'text' ? <span key={i}>{part.text}</span> : null,
              )}
            </div>
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-black/40 p-4">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSubmit(e)
            }
          }}
          rows={1}
          placeholder="Ask Manza anything…"
          className="max-h-32 flex-1 resize-none rounded-md border border-black/40 bg-black/20 px-3 py-2 text-white placeholder:text-white/40 focus:outline-none"
        />
        {isBusy ? (
          <Button type="button" onClick={() => stop()} className="bg-black hover:bg-black/70">
            Stop
          </Button>
        ) : (
          <Button
            type="submit"
            disabled={!input.trim()}
            className="rounded-full bg-secondary-blue text-black hover:bg-secondary-blue/80"
          >
            Send
          </Button>
        )}
      </form>
    </div>
  )
}

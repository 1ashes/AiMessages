import { useEffect, useRef, useState } from 'react'
import { getProvider } from '../data/providers'
import { formatSeparator } from '../lib/format'
import type { Bot, ChatMessage } from '../types'
import { Avatar } from './Avatar'
import {
  ArrowUpIcon,
  BubbleTail,
  CameraIcon,
  ChevronLeftIcon,
  GearIcon,
  InfoIcon,
  KeyIcon,
  MicIcon,
  PlusIcon,
  SparkleIcon,
  StopIcon,
  TrashIcon,
} from './Icons'
import { Markdown } from './Markdown'

interface Props {
  bot: Bot
  messages: ChatMessage[]
  hasKey: boolean
  puterSignedIn: boolean
  streaming: boolean
  onBack: () => void
  onSend: (text: string) => void
  onStop: () => void
  onRetry: () => void
  onOpenInfo: () => void
  onOpenKeys: () => void
  onPuterSignIn: () => void
  onCompose: () => void
  onClearChat: () => void
}

export function ChatThread({
  bot,
  messages,
  hasKey,
  puterSignedIn,
  streaming,
  onBack,
  onSend,
  onStop,
  onRetry,
  onOpenInfo,
  onOpenKeys,
  onPuterSignIn,
  onCompose,
  onClearChat,
}: Props) {
  const [draft, setDraft] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const nearBottom = useRef(true)

  const provider = getProvider(bot.providerId)

  useEffect(() => {
    if (nearBottom.current) {
      const el = scrollRef.current
      if (el) el.scrollTop = el.scrollHeight
    }
  }, [messages, streaming])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
    setDraft('')
    setDrawerOpen(false)
  }, [bot.id])

  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${Math.min(ta.scrollHeight, 110)}px`
  }, [draft])

  const submit = () => {
    const text = draft.trim()
    if (!text || streaming) return
    onSend(text)
    setDraft('')
    nearBottom.current = true
    setDrawerOpen(false)
  }

  const attachFile = async (file?: File) => {
    if (!file) return
    try {
      const text = await file.text()
      setDraft((d) => `${d}${d ? '\n\n' : ''}📎 ${file.name}\n\`\`\`\n${text.slice(0, 20000)}\n\`\`\``)
      textareaRef.current?.focus()
    } catch {
      // ignore unreadable files
    }
  }

  return (
    <div className="screen thread-screen">
      <div className="ios-nav thread-nav">
        <button className="nav-back" onClick={onBack} aria-label="Back to Messages">
          <ChevronLeftIcon width={22} height={22} />
          <span>Messages</span>
        </button>
        <button className="thread-contact" onClick={onOpenInfo} aria-label={`${bot.name} details`}>
          <Avatar bot={bot} size={32} />
          <div className="thread-contact-text">
            <span className="thread-contact-name">{bot.name}</span>
            <span className="thread-contact-sub">{provider.name} · {bot.model}</span>
          </div>
        </button>
        <div className="nav-right thread-actions">
          <button className="nav-icon-btn" onClick={onOpenKeys} aria-label="Settings" title="Settings">
            <GearIcon width={21} height={21} />
          </button>
          <button className="nav-icon-btn" onClick={onOpenInfo} aria-label="Bot info" title="Bot details">
            <InfoIcon width={22} height={22} />
          </button>
        </div>
      </div>

      <div
        className="messages-scroll"
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget
          nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
        }}
      >
        <div className="thread-inner">
        {messages.length === 0 ? (
          <div className="thread-empty">
            <Avatar bot={bot} size={88} />
            <div className="thread-empty-name">{bot.name}</div>
            <div className="thread-empty-sub">AI Assistant · {provider.name} · {bot.model}</div>
            {provider.apiFormat === 'puter' && !puterSignedIn ? (
              <div className="key-prompt">
                <button className="ios-fill-btn" onClick={onPuterSignIn}>
                  <span>{provider.glyph}</span>
                  Sign in with Puter
                </button>
                <span>Free account · no API key or billing · or just tap Send to sign in</span>
              </div>
            ) : !hasKey ? (
              <div className="key-prompt">
                <button className="ios-fill-btn" onClick={onOpenKeys}>
                  <KeyIcon width={16} height={16} />
                  Add {provider.name} API Key
                </button>
                <span>Your API key is saved only on this device.</span>
              </div>
            ) : (
              <div className="key-prompt">
                <span className="ready-dot" />
                <span className="ready-text">
                  {provider.keyless ? 'Free · No key needed' : 'Connected'} · Send a message to start
                </span>
                <div className="suggestions">
                  {['Say hello 👋', 'Explain quantum computing simply', 'Write a short poem'].map((s) => (
                    <button key={s} className="suggestion-chip" onClick={() => onSend(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="messages-list">
            {messages.map((msg, idx) => {
              const prev = messages[idx - 1]
              const next = messages[idx + 1]
              const showSeparator =
                !prev ||
                prev.role !== msg.role ||
                msg.createdAt - prev.createdAt > 5 * 60 * 1000
              const groupedBefore = prev?.role === msg.role && !showSeparator
              const groupedAfter = next?.role === msg.role && next.createdAt - msg.createdAt <= 5 * 60 * 1000
              const isOut = msg.role === 'user'
              const isError = msg.role === 'error'
              const isLastOut = isOut && !groupedAfter
              const isStreamingThis = streaming && idx === messages.length - 1 && msg.role === 'assistant'

              return (
                <div key={msg.id} className="msg-group">
                  {showSeparator && (
                    <div className="msg-separator">{formatSeparator(msg.createdAt)}</div>
                  )}
                  <div className={`msg-row ${isOut ? 'out' : 'in'}`}>
                    <div
                      className={[
                        'bubble',
                        isOut ? 'bubble-out' : 'bubble-in',
                        isError ? 'bubble-error' : '',
                        groupedBefore ? 'grouped-before' : '',
                        groupedAfter ? 'grouped-after' : '',
                        isStreamingThis && !msg.text ? 'bubble-typing' : '',
                      ].filter(Boolean).join(' ')}
                    >
                      {!groupedAfter && (
                        <BubbleTail
                          side={isOut ? 'out' : 'in'}
                          color={isError ? 'var(--bubble-in)' : isOut ? 'var(--bubble-out)' : 'var(--bubble-in)'}
                        />
                      )}
                      {isStreamingThis && !msg.text ? (
                        <div className="typing-dots" aria-label="Thinking">
                          <span /><span /><span />
                        </div>
                      ) : isError ? (
                        <div className="error-content">
                          <span>{msg.text}</span>
                          <button className="retry-btn" onClick={onRetry}>Retry</button>
                        </div>
                      ) : (
                        <div className="bubble-content">
                          <Markdown text={msg.text} />
                          {isStreamingThis && <span className="stream-cursor" />}
                        </div>
                      )}
                    </div>
                  </div>
                  {isLastOut && <div className="delivered-label">Delivered</div>}
                </div>
              )
            })}
          </div>
        )}
        </div>
      </div>

      {drawerOpen && (
        <div className="app-drawer">
          <div className="drawer-inner">
            <button className="drawer-item" onClick={() => { setDrawerOpen(false); onOpenKeys() }}>
              <span className="drawer-icon drawer-blue"><GearIcon width={26} height={26} /></span>
              <span>Settings</span>
            </button>
            <button className="drawer-item" onClick={() => { setDrawerOpen(false); onCompose() }}>
              <span className="drawer-icon drawer-green"><SparkleIcon width={24} height={24} /></span>
              <span>New AI</span>
            </button>
            <button className="drawer-item" onClick={() => { setDrawerOpen(false); onOpenInfo() }}>
              <span className="drawer-icon drawer-indigo"><InfoIcon width={26} height={26} /></span>
              <span>Bot Info</span>
            </button>
            <button className="drawer-item" onClick={() => { setDrawerOpen(false); onClearChat() }}>
              <span className="drawer-icon drawer-red"><TrashIcon width={25} height={25} /></span>
              <span>Clear Chat</span>
            </button>
          </div>
        </div>
      )}

      <div className="composer-bar">
        <div className="composer-inner">
        <button
          className={`plus-btn ${drawerOpen ? 'open' : ''}`}
          onClick={() => setDrawerOpen((o) => !o)}
          aria-label="Apps"
        >
          <PlusIcon width={19} height={19} />
        </button>
        <div className="composer-input-wrap">
          <textarea
            ref={textareaRef}
            className="composer-input"
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            placeholder="iMessage"
            aria-label="Message"
          />
          <button className="composer-camera" onClick={() => fileRef.current?.click()} aria-label="Attach text file" title="Attach a text file">
            <CameraIcon width={19} height={19} />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.md,.json,.csv,.js,.ts,.tsx,.py,.html,.css,.xml,.yml,.yaml,.log"
            hidden
            onChange={(e) => {
              attachFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
        {streaming ? (
          <button className="send-btn" onClick={onStop} aria-label="Stop generating">
            <StopIcon width={15} height={15} />
          </button>
        ) : draft.trim() ? (
          <button className="send-btn" onClick={submit} aria-label="Send">
            <ArrowUpIcon width={19} height={19} />
          </button>
        ) : (
          <button className="mic-btn" onClick={() => textareaRef.current?.focus()} aria-label="Dictate">
            <MicIcon width={20} height={20} />
          </button>
        )}
        </div>
      </div>
    </div>
  )
}

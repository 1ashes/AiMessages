import { useMemo, useState } from 'react'
import { getProvider, isBotReady } from '../data/providers'
import { formatListTime, previewText } from '../lib/format'
import type { AppState, Bot } from '../types'
import { Avatar } from './Avatar'
import { ComposeIcon, GearIcon, SearchIcon, XIcon } from './Icons'

interface Props {
  state: AppState
  puterSignedIn: boolean
  onSelect: (botId: string) => void
  onCompose: () => void
  onSettings: () => void
  onDeleteBot: (botId: string) => void
}

export function ChatList({ state, puterSignedIn, onSelect, onCompose, onSettings, onDeleteBot }: Props) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(false)
  const [revealedId, setRevealedId] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(false)

  const rows = useMemo(() => {
    return state.bots
      .map((bot) => {
        const msgs = state.messages[bot.id] ?? []
        const last = msgs[msgs.length - 1]
        const provider = getProvider(bot.providerId)
        const hasKey = isBotReady(bot, state.apiKeys)
        return {
          bot,
          last,
          provider,
          hasKey,
          time: last?.createdAt ?? bot.createdAt,
        }
      })
      .filter((r) => {
        if (!query.trim()) return true
        const q = query.toLowerCase()
        return (
          r.bot.name.toLowerCase().includes(q) ||
          r.bot.model.toLowerCase().includes(q) ||
          r.provider.name.toLowerCase().includes(q) ||
          (r.last?.text.toLowerCase().includes(q) ?? false)
        )
      })
      .sort((a, b) => Number(Boolean(b.bot.pinned)) - Number(Boolean(a.bot.pinned)) || b.time - a.time)
  }, [state.bots, state.messages, state.apiKeys, query])

  return (
    <div className="screen chat-list-screen">
      <div className={`ios-nav ${scrolled ? 'compact' : ''}`}>
        <div className="nav-left">
          {editing ? (
            <button className="nav-text-btn" onClick={() => { setEditing(false); setRevealedId(null) }}>
              Done
            </button>
          ) : (
            <button className="nav-text-btn" onClick={() => setEditing(true)}>
              Edit
            </button>
          )}
        </div>
        {scrolled && <div className="nav-title">Messages</div>}
        <div className="nav-right">
          {!editing && (
            <>
              <button className="nav-icon-btn" onClick={onSettings} aria-label="Settings" title="Settings">
                <GearIcon width={22} height={22} />
              </button>
              <button className="nav-icon-btn" onClick={onCompose} aria-label="New Chatbot" title="New Chatbot">
                <ComposeIcon width={23} height={23} />
              </button>
            </>
          )}
        </div>
      </div>

      <div
        className="chat-list-scroll"
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 20)}
      >
        {!scrolled && (
          <div className="large-title-row">
            <h1>Messages</h1>
          </div>
        )}

        <div className="search-wrap">
          <div className="ios-search">
            <SearchIcon width={16} height={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search conversations"
            />
            {query && (
              <button className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                <XIcon width={12} height={12} />
              </button>
            )}
          </div>
        </div>

        <div className="conversation-list">
          {rows.map(({ bot, last, provider, hasKey, time }) => {
            const revealed = revealedId === bot.id
            const needsPuter = provider.apiFormat === 'puter' && !puterSignedIn
            const preview = last
              ? previewText(last.text)
              : needsPuter
                ? 'Sign in with Puter to start'
                : hasKey
                  ? 'Say hello to ' + bot.name
                  : `Add your ${provider.name} API key to start`
            return (
              <div className={`conv-row-wrap ${revealed ? 'revealed' : ''} ${state.activeBotId === bot.id ? 'selected' : ''}`} key={bot.id}>
                {editing && (
                  <button
                    className="edit-minus"
                    aria-label={`Delete ${bot.name}`}
                    onClick={() => setRevealedId(revealed ? null : bot.id)}
                  >
                    <span />
                  </button>
                )}
                <button
                  className="conv-row"
                  onClick={() => (editing ? setRevealedId(revealed ? null : bot.id) : onSelect(bot.id))}
                >
                  <Avatar bot={bot} size={50} />
                  <div className="conv-body">
                    <div className="conv-top">
                      <span className="conv-name">{bot.name}</span>
                      <span className="conv-meta">
                        <span className="conv-time">{formatListTime(time)}</span>
                        <span className="conv-chevron" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="conv-bottom">
                      <span className={`conv-preview ${!last && (!hasKey || needsPuter) ? 'muted' : ''}`}>{preview}</span>
                    </div>
                  </div>
                </button>
                {editing && revealed && (
                  <button
                    className="edit-delete"
                    onClick={() => {
                      setRevealedId(null)
                      onDeleteBot(bot.id)
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            )
          })}
          {rows.length === 0 && (
            <div className="empty-search">No Conversations Found</div>
          )}
        </div>
      </div>
    </div>
  )
}

export type { Bot }

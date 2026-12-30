import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PROVIDERS, getProvider } from '../data/providers'
import type { AppState, Bot, ProviderId } from '../types'
import { Avatar } from './Avatar'
import { CheckIcon, ChevronRightIcon, KeyIcon, XIcon } from './Icons'

export const AVATAR_PRESETS = [
  { bg: 'linear-gradient(145deg, #34d399, #059669)', glyph: '✦' },
  { bg: 'linear-gradient(145deg, #f0a988, #c85a36)', glyph: '✳' },
  { bg: 'linear-gradient(145deg, #7aa7ff, #4f6ef7 55%, #9b6cf6)', glyph: '✧' },
  { bg: 'linear-gradient(145deg, #fb923c, #ea580c)', glyph: '⚡' },
  { bg: 'linear-gradient(145deg, #6ea8ff, #3557d9)', glyph: '◈' },
  { bg: 'linear-gradient(145deg, #c084fc, #9333ea)', glyph: '❋' },
  { bg: 'linear-gradient(145deg, #f472b6, #db2777)', glyph: '✿' },
  { bg: 'linear-gradient(145deg, #60a5fa, #1d4ed8)', glyph: '⬡' },
  { bg: 'linear-gradient(145deg, #facc15, #d97706)', glyph: '☀' },
  { bg: 'linear-gradient(145deg, #94a3b8, #475569)', glyph: '⌘' },
]

function Sheet({
  title,
  onClose,
  children,
  rightAction,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  rightAction?: ReactNode
}) {
  return (
    <div className="sheet-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="ios-sheet" role="dialog" aria-label={title}>
        <div className="sheet-grabber" />
        <div className="sheet-nav">
          <div className="sheet-nav-left">
            <button className="nav-text-btn" onClick={onClose}>Cancel</button>
          </div>
          <span className="sheet-title">{title}</span>
          <div className="sheet-nav-right">{rightAction}</div>
        </div>
        <div className="sheet-scroll">{children}</div>
      </div>
    </div>
  )
}

export function SettingsSheet({
  state,
  puterSignedIn,
  puterUsername,
  onPuterSignIn,
  onPuterSignOut,
  onClose,
  onUpdateKey,
  onUpdateDarkMode,
  onUpdateUserName,
  onCompose,
  onEditBot,
  onClearAll,
  onExport,
  onImport,
  onToast,
}: {
  state: AppState
  puterSignedIn: boolean
  puterUsername?: string
  onPuterSignIn: () => void
  onPuterSignOut: () => void
  onClose: () => void
  onUpdateKey: (id: ProviderId, key: string) => void
  onUpdateDarkMode: (v: boolean) => void
  onUpdateUserName: (v: string) => void
  onCompose: () => void
  onEditBot: (bot: Bot) => void
  onClearAll: () => void
  onExport: () => void
  onImport: (file: File) => void
  onToast: (msg: string) => void
}) {
  const [expanded, setExpanded] = useState<ProviderId | null>(null)
  const [draftKey, setDraftKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [serverHealth, setServerHealth] = useState<'checking' | 'ready' | 'missing' | 'offline'>('checking')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setServerHealth(d.hasKey ? 'ready' : 'missing'))
      .catch(() => setServerHealth('offline'))
  }, [])

  const puter = getProvider('puter')
  const openRouterServer = getProvider('openrouter-server')
  const freeProviders = PROVIDERS.filter((p) => p.keyless && p.id !== 'puter')
  const keyProviders = PROVIDERS.filter((p) => !p.keyless)

  return (
    <Sheet
      title="Settings"
      onClose={onClose}
      rightAction={<button className="nav-text-btn bold" onClick={onClose}>Done</button>}
    >
      <div className="group-header">OPENROUTER · SERVER-SIDE KEY</div>
      <div className="group-box">
        <div className="group-row">
          <span className="provider-dot" style={{ background: openRouterServer.avatarBg }}>{openRouterServer.glyph}</span>
          <span className="group-row-title">OpenRouter Free Models</span>
          <span className={`status-label ${serverHealth === 'ready' ? 'connected' : ''}`}>
            {serverHealth === 'ready'
              ? 'Key on server'
              : serverHealth === 'offline'
                ? 'Run npm run server'
                : serverHealth === 'missing'
                  ? 'Set .env key'
                  : 'Checking…'}
          </span>
        </div>
      </div>
      <div className="group-footer">
        Uses your OpenRouter key from .env in a server-side POST to https://openrouter.ai/api/v1/chat/completions with free models — the key is never in the browser. Free models have rate limits.
      </div>

      <div className="group-header">PUTER · CHATGPT, CLAUDE, GEMINI</div>
      <div className="group-box">
        <div className="group-row">
          <span className="provider-dot" style={{ background: puter.avatarBg }}>{puter.glyph}</span>
          <span className="group-row-title">
            {puterSignedIn ? (puterUsername ? `Signed in as ${puterUsername}` : 'Connected to Puter') : 'Sign in with Puter'}
          </span>
          <button className="field-mini-btn" onClick={puterSignedIn ? onPuterSignOut : onPuterSignIn}>
            {puterSignedIn ? 'Sign out' : 'Sign in'}
          </button>
        </div>
      </div>
      <div className="group-footer">
        One free Puter account unlocks ChatGPT, Claude, Gemini, Grok, DeepSeek and 500+ models with no API key, no developer billing, and free starter credits. You can also just tap Send in a chat and sign in when prompted.
      </div>

      <div className="group-header">FREE · NO SIGN-IN NEEDED</div>
      <div className="group-box">
        {freeProviders.map((p, idx) => (
          <div key={p.id}>
            <button
              className={`group-row ${idx > 0 ? 'separated' : ''}`}
              onClick={() => onToast(p.note ?? `${p.name} works with no API key`)}
            >
              <span className="provider-dot" style={{ background: p.avatarBg }}>{p.glyph}</span>
              <span className="group-row-title">{p.name}</span>
              <span className="status-label connected">Ready</span>
            </button>
            <div className="free-note">{p.note}</div>
          </div>
        ))}
      </div>
      <div className="group-footer">Public anonymous endpoints are rate-limited and receive your prompts, so avoid private data.</div>

      <div className="group-header">API KEYS (OPTIONAL · BRING YOUR OWN)</div>
      <div className="group-box">
        {keyProviders.map((p, idx) => {
          const key = state.apiKeys[p.id] ?? ''
          const isOpen = expanded === p.id
          return (
            <div key={p.id}>
              <button
                className={`group-row ${idx > 0 ? 'separated' : ''}`}
                onClick={() => {
                  setExpanded(isOpen ? null : p.id)
                  setDraftKey(key)
                  setShowKey(false)
                }}
              >
                <span className="provider-dot" style={{ background: p.avatarBg }}>{p.glyph}</span>
                <span className="group-row-title">{p.name}</span>
                <span className={`status-label ${key ? 'connected' : ''}`}>
                  {key ? 'Connected' : 'Not set'}
                </span>
                <ChevronRightIcon width={15} height={15} className="row-chevron" />
              </button>
              {isOpen && (
                <div className="key-editor">
                  <div className="ios-field">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={draftKey}
                      onChange={(e) => setDraftKey(e.target.value)}
                      placeholder={p.keyPlaceholder}
                      autoComplete="off"
                      spellCheck={false}
                      aria-label={`${p.name} API key`}
                    />
                    <button className="field-mini-btn" onClick={() => setShowKey((s) => !s)}>
                      {showKey ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <div className="key-actions">
                    {p.keyUrl && (
                      <a href={p.keyUrl} target="_blank" rel="noopener noreferrer" className="key-link">
                        Get a {p.name} key ↗
                      </a>
                    )}
                    <div className="key-buttons">
                      {key && (
                        <button
                          className="text-destructive"
                          onClick={() => {
                            onUpdateKey(p.id, '')
                            setDraftKey('')
                            onToast(`Removed ${p.name} key`)
                          }}
                        >
                          Remove
                        </button>
                      )}
                      <button
                        className="text-primary bold"
                        onClick={() => {
                          onUpdateKey(p.id, draftKey.trim())
                          setExpanded(null)
                          onToast(draftKey.trim() ? `${p.name} connected` : `${p.name} key cleared`)
                        }}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className="group-footer">
        Optional keys are stored locally in your browser and sent directly to the provider. You don't need any of them to start chatting.
      </div>

      <div className="group-header">CHATBOTS</div>
      <div className="group-box">
        {state.bots.map((bot, idx) => (
          <button key={bot.id} className={`group-row ${idx > 0 ? 'separated' : ''}`} onClick={() => onEditBot(bot)}>
            <Avatar bot={bot} size={30} />
            <span className="group-row-title">{bot.name}</span>
            <span className="status-label">{bot.model}</span>
            <ChevronRightIcon width={15} height={15} className="row-chevron" />
          </button>
        ))}
        <button className="group-row separated text-primary" onClick={onCompose}>
          <span className="row-plus">＋</span>
          <span>Add New Chatbot</span>
        </button>
      </div>

      <div className="group-header">APPEARANCE</div>
      <div className="group-box">
        <div className="group-row">
          <span className="row-icon dark-icon">☾</span>
          <span className="group-row-title">Dark Mode</span>
          <button
            className={`ios-switch ${state.darkMode ? 'on' : ''}`}
            onClick={() => onUpdateDarkMode(!state.darkMode)}
            role="switch"
            aria-checked={state.darkMode}
            aria-label="Dark Mode"
          >
            <span />
          </button>
        </div>
        <label className="group-row separated">
          <span className="row-icon name-icon">◉</span>
          <span className="group-row-title">Your Name</span>
          <input
            className="inline-input"
            value={state.userName}
            onChange={(e) => onUpdateUserName(e.target.value)}
            placeholder="You"
          />
        </label>
      </div>

      <div className="group-header">DATA</div>
      <div className="group-box">
        <button className="group-row" onClick={onExport}>
          <span className="group-row-title">Export Chats &amp; Keys (JSON)</span>
          <ChevronRightIcon width={15} height={15} className="row-chevron" />
        </button>
        <button className="group-row separated" onClick={() => fileRef.current?.click()}>
          <span className="group-row-title">Import Backup</span>
          <ChevronRightIcon width={15} height={15} className="row-chevron" />
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onImport(f)
          e.target.value = ''
        }} />
      </div>
      <div className="group-box danger-box">
        <button className="group-row text-destructive center" onClick={onClearAll}>
          Clear All Conversations
        </button>
      </div>
      <div className="group-footer">AiMessagesbyAshes · Works free out of the box · Optional BYO keys</div>
    </Sheet>
  )
}

export function ComposeSheet({
  existing,
  onClose,
  onSave,
}: {
  existing?: Bot
  onClose: () => void
  onSave: (bot: Bot) => void
}) {
  const [name, setName] = useState(existing?.name ?? '')
  const [providerId, setProviderId] = useState<ProviderId>(existing?.providerId ?? 'puter')
  const [model, setModel] = useState(existing?.model ?? 'gpt-5.4-nano')
  const [customBaseUrl, setCustomBaseUrl] = useState(existing?.customBaseUrl ?? '')
  const [systemPrompt, setSystemPrompt] = useState(existing?.systemPrompt ?? '')
  const [avatarBg, setAvatarBg] = useState(existing?.avatarBg ?? AVATAR_PRESETS[0].bg)
  const [avatarGlyph, setAvatarGlyph] = useState(existing?.avatarGlyph ?? AVATAR_PRESETS[0].glyph)

  const currentProvider = getProvider(providerId)
  const canSave = name.trim().length > 0 && model.trim().length > 0 && (providerId !== 'custom' || customBaseUrl.trim().length > 0)
  const previewBot: Bot = {
    id: 'preview',
    name: name || 'New AI',
    providerId,
    model: model || currentProvider.models[0] || '',
    avatarBg,
    avatarGlyph,
    createdAt: 0,
  }

  const selectProvider = (id: ProviderId) => {
    const p = getProvider(id)
    setProviderId(id)
    setModel(p.models[0] ?? '')
    if (!existing || existing.providerId !== id) {
      const preset = AVATAR_PRESETS.find((a) => a.glyph === p.glyph)
      if (preset) {
        setAvatarBg(preset.bg)
        setAvatarGlyph(preset.glyph)
      }
    }
  }

  return (
    <Sheet
      title={existing ? 'Edit Chatbot' : 'New Chatbot'}
      onClose={onClose}
      rightAction={
        <button
          className="nav-text-btn bold"
          disabled={!canSave}
          onClick={() =>
            onSave({
              id: existing?.id ?? `bot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
              name: name.trim(),
              providerId,
              model: model.trim(),
              customBaseUrl: providerId === 'custom' ? customBaseUrl.trim() : undefined,
              systemPrompt: systemPrompt.trim() || undefined,
              avatarBg,
              avatarGlyph,
              subtitle: currentProvider.keyless ? `${currentProvider.name} · Free` : currentProvider.name,
              createdAt: existing?.createdAt ?? Date.now(),
              pinned: existing?.pinned,
            })
          }
        >
          Save
        </button>
      }
    >
      <div className="compose-preview">
        <Avatar bot={previewBot} size={72} />
        <div className="compose-preview-name">{name || 'New AI'}</div>
        <div className="compose-preview-sub">{currentProvider.name} · {model || 'choose a model'}</div>
      </div>

      <div className="group-header">NAME</div>
      <div className="group-box">
        <div className="ios-field">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. ChatGPT, Claude, Personal Assistant" maxLength={40} />
        </div>
      </div>

      <div className="group-header">PROVIDER</div>
      <div className="provider-picker">
        {PROVIDERS.map((p) => (
          <button
            key={p.id}
            className={`provider-chip ${providerId === p.id ? 'selected' : ''}`}
            onClick={() => selectProvider(p.id)}
          >
            <span className="provider-dot" style={{ background: p.avatarBg }}>{p.glyph}</span>
            <span>{p.name}</span>
            {providerId === p.id && <CheckIcon width={14} height={14} />}
          </button>
        ))}
      </div>

      <div className="group-header">MODEL</div>
      <div className="group-box">
        <div className="ios-field">
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder={currentProvider.models[0] || 'model name'}
            spellCheck={false}
          />
        </div>
        {currentProvider.models.length > 0 && (
          <div className="model-chips">
            {currentProvider.models.map((m) => (
              <button
                key={m}
                className={`model-chip ${model === m ? 'selected' : ''}`}
                onClick={() => setModel(m)}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      {providerId === 'custom' && (
        <>
          <div className="group-header">BASE URL (OPENAI-COMPATIBLE)</div>
          <div className="group-box">
            <div className="ios-field">
              <input
                value={customBaseUrl}
                onChange={(e) => setCustomBaseUrl(e.target.value)}
                placeholder="http://localhost:11434/v1"
                spellCheck={false}
              />
            </div>
          </div>
        </>
      )}

      <div className="group-header">SYSTEM PROMPT (OPTIONAL)</div>
      <div className="group-box">
        <textarea
          className="ios-textarea"
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="You are a helpful, concise assistant..."
          rows={3}
        />
      </div>

      <div className="group-header">ICON</div>
      <div className="avatar-picker">
        {AVATAR_PRESETS.map((a) => (
          <button
            key={a.bg + a.glyph}
            className={`avatar-option ${avatarBg === a.bg && avatarGlyph === a.glyph ? 'selected' : ''}`}
            onClick={() => { setAvatarBg(a.bg); setAvatarGlyph(a.glyph) }}
            aria-label={`Icon ${a.glyph}`}
          >
            <span style={{ background: a.bg }}>{a.glyph}</span>
          </button>
        ))}
      </div>
      <div className="group-footer">
        {currentProvider.keyless
          ? `${currentProvider.name} works free with no API key.${currentProvider.note ? ' ' + currentProvider.note : ''}`
          : `Optional: add a ${currentProvider.name} API key in Settings to use this chatbot.`}
      </div>
    </Sheet>
  )
}

export function BotInfoSheet({
  bot,
  hasKey,
  onClose,
  onOpenKeys,
  onEdit,
  onClearChat,
  onDeleteBot,
}: {
  bot: Bot
  hasKey: boolean
  onClose: () => void
  onOpenKeys: () => void
  onEdit: () => void
  onClearChat: () => void
  onDeleteBot: () => void
}) {
  const provider = getProvider(bot.providerId)
  return (
    <Sheet title="Contact Info" onClose={onClose}>
      <div className="contact-card">
        <Avatar bot={bot} size={96} />
        <div className="contact-name">{bot.name}</div>
        <div className="contact-sub">AI Assistant · {provider.name}</div>
      </div>
      <div className="group-box">
        <div className="group-row">
          <span className="group-row-title">Model</span>
          <span className="status-label">{bot.model}</span>
        </div>
        <button className="group-row separated" onClick={onOpenKeys}>
          <KeyIcon width={19} height={19} className="row-svg-icon" />
          <span className="group-row-title">{provider.keyless ? 'Free Access' : 'API Key'}</span>
          <span className={`status-label ${hasKey ? 'connected' : ''}`}>
            {provider.keyless ? 'No key needed' : hasKey ? 'Connected' : 'Add key'}
          </span>
          <ChevronRightIcon width={15} height={15} className="row-chevron" />
        </button>
        <button className="group-row separated" onClick={onEdit}>
          <span className="group-row-title">Edit Chatbot</span>
          <ChevronRightIcon width={15} height={15} className="row-chevron" />
        </button>
      </div>
      <div className="group-box danger-box">
        <button className="group-row text-destructive center" onClick={onClearChat}>
          Clear Conversation
        </button>
        <button className="group-row separated text-destructive center" onClick={onDeleteBot}>
          Delete Chatbot
        </button>
      </div>
      <div className="group-footer">Created with AiMessagesbyAshes</div>
    </Sheet>
  )
}

export function ConfirmAlert({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div className="alert-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel() }}>
      <div className="ios-alert" role="alertdialog" aria-label={title}>
        <div className="alert-title">{title}</div>
        <div className="alert-message">{message}</div>
        <div className="alert-actions">
          <button className="alert-btn" onClick={onCancel}>Cancel</button>
          <button className="alert-btn destructive bold" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}

export function Toast({ text }: { text: string | null }) {
  if (!text) return null
  return <div className="ios-toast">{text}</div>
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="icon-circle-btn" onClick={onClick} aria-label="Close">
      <XIcon width={14} height={14} />
    </button>
  )
}

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { ChatList } from './components/ChatList'
import { ChatThread } from './components/ChatThread'
import { BotInfoSheet, ComposeSheet, ConfirmAlert, SettingsSheet, Toast } from './components/Sheets'
import { GearIcon, MessagesAppIcon } from './components/Icons'
import { isBotReady } from './data/providers'
import { streamChat } from './lib/api'
import { isPuterSignedIn, signInPuter, signOutPuter } from './lib/puter'
import { SIDEBAR_KEY, STORAGE_KEY, hydrateDesktopStore, loadState, normalizeState, saveSidebarWidth, saveState, uid } from './lib/storage'
import type { AppState, Bot, ChatMessage, ProviderId } from './types'

type SheetName = null | 'settings' | 'compose' | 'botInfo'

interface AlertConfig {
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
}

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    const loaded = loadState()
    if (!loaded.activeBotId && window.innerWidth >= 760 && loaded.bots.length) {
      return { ...loaded, activeBotId: loaded.bots[0].id }
    }
    return loaded
  })
  const [sheet, setSheet] = useState<SheetName>(null)
  const [editingBot, setEditingBot] = useState<Bot | null>(null)
  const [alert, setAlert] = useState<AlertConfig | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [streaming, setStreaming] = useState(false)
  const [puterSignedIn, setPuterSignedIn] = useState(() => isPuterSignedIn())
  const [puterUsername, setPuterUsername] = useState<string | undefined>(undefined)
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = Number(localStorage.getItem(SIDEBAR_KEY))
    return saved >= 260 && saved <= 520 ? saved : 360
  })
  const [hydrated, setHydrated] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dragging = useRef(false)

  // In the desktop app, hydrate from the file-backed store before saving so
  // default state can never overwrite previously saved conversations.
  useEffect(() => {
    let active = true
    void hydrateDesktopStore().then((data) => {
      if (!active) return
      if (data[STORAGE_KEY]) {
        try {
          setState(normalizeState(JSON.parse(data[STORAGE_KEY])))
        } catch {
          // ignore corrupt data
        }
      }
      const width = Number(data[SIDEBAR_KEY])
      if (width >= 260 && width <= 520) setSidebarWidth(width)
      setHydrated(true)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (hydrated) saveState(state)
  }, [state, hydrated])
  useEffect(() => {
    if (hydrated) saveSidebarWidth(sidebarWidth)
  }, [sidebarWidth, hydrated])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.darkMode)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.darkMode ? '#000000' : '#ffffff')
  }, [state.darkMode])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return
      setSidebarWidth(Math.max(260, Math.min(520, window.innerWidth - 320, e.clientX)))
    }
    const onUp = () => {
      dragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }, [])

  useEffect(() => () => {
    abortRef.current?.abort()
    if (toastTimer.current) clearTimeout(toastTimer.current)
  }, [])

  const handlePuterSignIn = useCallback(async () => {
    try {
      const user = await signInPuter()
      setPuterSignedIn(true)
      setPuterUsername(user?.username ?? undefined)
      showToast('Connected to Puter — ready to chat')
    } catch {
      showToast('Puter sign-in was cancelled')
    }
  }, [showToast])

  const handlePuterSignOut = useCallback(async () => {
    try {
      await signOutPuter()
    } finally {
      setPuterSignedIn(false)
      setPuterUsername(undefined)
      showToast('Signed out of Puter')
    }
  }, [showToast])

  const activeBot = state.bots.find((b) => b.id === state.activeBotId) ?? null
  const activeMessages = activeBot ? state.messages[activeBot.id] ?? [] : []

  const appendMessage = useCallback((botId: string, msg: ChatMessage) => {
    setState((s) => ({
      ...s,
      messages: { ...s.messages, [botId]: [...(s.messages[botId] ?? []), msg] },
    }))
  }, [])

  const patchMessage = useCallback((botId: string, msgId: string, patch: Partial<ChatMessage>) => {
    setState((s) => ({
      ...s,
      messages: {
        ...s.messages,
        [botId]: (s.messages[botId] ?? []).map((m) => (m.id === msgId ? { ...m, ...patch } : m)),
      },
    }))
  }, [])

  const runCompletion = useCallback(async (bot: Bot, history: ChatMessage[]) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const assistantId = uid()
    appendMessage(bot.id, {
      id: assistantId,
      role: 'assistant',
      text: '',
      createdAt: Date.now(),
      model: bot.model,
    })
    setStreaming(true)
    let hasContent = false
    let fullText = ''
    try {
      await streamChat(
        bot,
        history,
        state.apiKeys,
        (delta) => {
          hasContent = true
          fullText += delta
          patchMessage(bot.id, assistantId, { text: fullText })
        },
        controller.signal,
      )
      if (!hasContent) {
        patchMessage(bot.id, assistantId, { text: '*(No response returned by the model.)*' })
      }
      if (bot.providerId === 'puter') setPuterSignedIn(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      if (controller.signal.aborted) {
        if (!hasContent) {
          setState((s) => ({
            ...s,
            messages: {
              ...s.messages,
              [bot.id]: (s.messages[bot.id] ?? []).map((m) =>
                m.id === assistantId ? { ...m, role: 'error', text: 'Stopped' } : m,
              ),
            },
          }))
        }
      } else {
        patchMessage(bot.id, assistantId, { role: 'error', text: message })
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setStreaming(false)
    }
  }, [state.apiKeys, appendMessage, patchMessage])

  const send = useCallback((text: string) => {
    if (!activeBot || streaming) return
    const userMsg: ChatMessage = { id: uid(), role: 'user', text, createdAt: Date.now() }
    const history = [...(state.messages[activeBot.id] ?? []), userMsg].filter(
      (m) => m.role !== 'error' && m.text.trim(),
    )
    appendMessage(activeBot.id, userMsg)
    void runCompletion(activeBot, history)
  }, [activeBot, streaming, state.messages, appendMessage, runCompletion])

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const retry = useCallback(() => {
    if (!activeBot || streaming) return
    const msgs = state.messages[activeBot.id] ?? []
    const cleaned = msgs.filter((m, idx) => !(idx === msgs.length - 1 && m.role !== 'user'))
    const lastUser = [...cleaned].reverse().find((m) => m.role === 'user')
    if (!lastUser) return
    setState((s) => ({ ...s, messages: { ...s.messages, [activeBot.id]: cleaned } }))
    void runCompletion(activeBot, cleaned)
  }, [activeBot, streaming, state.messages, runCompletion])

  const updateKey = (id: ProviderId, key: string) => {
    setState((s) => ({ ...s, apiKeys: { ...s.apiKeys, [id]: key } }))
  }

  const saveBot = (bot: Bot) => {
    setState((s) => {
      const exists = s.bots.some((b) => b.id === bot.id)
      return {
        ...s,
        bots: exists ? s.bots.map((b) => (b.id === bot.id ? bot : b)) : [...s.bots, bot],
        activeBotId: sheet === 'compose' && !editingBot ? bot.id : s.activeBotId,
      }
    })
    setSheet(null)
    setEditingBot(null)
    showToast(`${bot.name} saved`)
  }

  const deleteBot = (botId: string) => {
    const bot = state.bots.find((b) => b.id === botId)
    if (!bot) return
    setAlert({
      title: `Delete ${bot.name}?`,
      message: 'This deletes the chatbot and its conversation. This cannot be undone.',
      confirmLabel: 'Delete',
      onConfirm: () => {
        setState((s) => {
          const messages = { ...s.messages }
          delete messages[botId]
          const remaining = s.bots.filter((b) => b.id !== botId)
          return {
            ...s,
            bots: remaining,
            messages,
            activeBotId:
              s.activeBotId === botId
                ? (window.innerWidth >= 760 ? remaining[0]?.id ?? null : null)
                : s.activeBotId,
          }
        })
        setAlert(null)
        setSheet(null)
        showToast(`${bot.name} deleted`)
      },
    })
  }

  const clearChat = (botId: string) => {
    const bot = state.bots.find((b) => b.id === botId)
    setAlert({
      title: 'Clear Conversation?',
      message: `All messages with ${bot?.name ?? 'this chatbot'} will be permanently deleted.`,
      confirmLabel: 'Clear',
      onConfirm: () => {
        abortRef.current?.abort()
        setState((s) => ({ ...s, messages: { ...s.messages, [botId]: [] } }))
        setAlert(null)
        setSheet(null)
        showToast('Conversation cleared')
      },
    })
  }

  const clearAll = () => {
    setAlert({
      title: 'Clear All Conversations?',
      message: 'Every chat will be deleted. API keys and chatbots will be kept.',
      confirmLabel: 'Clear All',
      onConfirm: () => {
        abortRef.current?.abort()
        setState((s) => ({ ...s, messages: {} }))
        setAlert(null)
        setSheet(null)
        showToast('All conversations cleared')
      },
    })
  }

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `messages-ai-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Backup exported')
  }

  const importData = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<AppState>
      if (!Array.isArray(parsed.bots)) throw new Error('Invalid backup')
      setState((s) => ({
        ...s,
        bots: parsed.bots!.length ? parsed.bots! : s.bots,
        messages: parsed.messages ?? s.messages,
        apiKeys: parsed.apiKeys ?? s.apiKeys,
      }))
      showToast('Backup imported')
    } catch {
      showToast('Could not read backup file')
    }
  }

  const layoutStyle = { '--sidebar-width': `${sidebarWidth}px` } as CSSProperties

  return (
    <div className={`app ${state.darkMode ? 'dark' : ''}`}>
      <div className={`app-layout ${activeBot ? 'has-active' : 'no-active'}`} style={layoutStyle}>
        <aside className="sidebar">
          <ChatList
            state={state}
            puterSignedIn={puterSignedIn}
            onSelect={(id) => setState((s) => ({ ...s, activeBotId: id }))}
            onCompose={() => { setEditingBot(null); setSheet('compose') }}
            onSettings={() => { setEditingBot(null); setSheet('settings') }}
            onDeleteBot={deleteBot}
          />
        </aside>

        <div
          className="resize-handle"
          onPointerDown={() => {
            dragging.current = true
            document.body.style.cursor = 'col-resize'
            document.body.style.userSelect = 'none'
          }}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
        />

        <main className="main-pane">
          {activeBot ? (
            <ChatThread
              bot={activeBot}
              messages={activeMessages}
              hasKey={isBotReady(activeBot, state.apiKeys)}
              puterSignedIn={puterSignedIn}
              streaming={streaming}
              onBack={() => setState((s) => ({ ...s, activeBotId: null }))}
              onSend={send}
              onStop={stop}
              onRetry={retry}
              onOpenInfo={() => { setEditingBot(null); setSheet('botInfo') }}
              onOpenKeys={() => { setEditingBot(null); setSheet('settings') }}
              onPuterSignIn={() => void handlePuterSignIn()}
              onCompose={() => { setEditingBot(null); setSheet('compose') }}
              onClearChat={() => clearChat(activeBot.id)}
            />
          ) : (
            <div className="empty-pane">
              <div className="empty-pane-bubble">
                <MessagesAppIcon width={72} height={72} />
              </div>
              <h2>Messages</h2>
              <p>Select a conversation on the left to start chatting with an AI.</p>
              <button className="ios-fill-btn" onClick={() => { setEditingBot(null); setSheet('settings') }}>
                <GearIcon width={16} height={16} />
                Settings
              </button>
            </div>
          )}
        </main>
      </div>

      {sheet === 'settings' && (
        <SettingsSheet
          state={state}
          puterSignedIn={puterSignedIn}
          puterUsername={puterUsername}
          onPuterSignIn={() => void handlePuterSignIn()}
          onPuterSignOut={() => void handlePuterSignOut()}
          onClose={() => setSheet(null)}
          onUpdateKey={updateKey}
          onUpdateDarkMode={(v) => setState((s) => ({ ...s, darkMode: v }))}
          onUpdateUserName={(v) => setState((s) => ({ ...s, userName: v }))}
          onCompose={() => { setEditingBot(null); setSheet('compose') }}
          onEditBot={(bot) => { setEditingBot(bot); setSheet('compose') }}
          onClearAll={clearAll}
          onExport={exportData}
          onImport={importData}
          onToast={showToast}
        />
      )}

      {sheet === 'compose' && (
        <ComposeSheet
          existing={editingBot ?? undefined}
          onClose={() => { setSheet(null); setEditingBot(null) }}
          onSave={saveBot}
        />
      )}

      {sheet === 'botInfo' && activeBot && (
        <BotInfoSheet
          bot={activeBot}
          hasKey={isBotReady(activeBot, state.apiKeys)}
          onClose={() => setSheet(null)}
          onOpenKeys={() => setSheet('settings')}
          onEdit={() => { setEditingBot(activeBot); setSheet('compose') }}
          onClearChat={() => clearChat(activeBot.id)}
          onDeleteBot={() => deleteBot(activeBot.id)}
        />
      )}

      {alert && <ConfirmAlert {...alert} onCancel={() => setAlert(null)} />}
      <Toast text={toast} />
    </div>
  )
}

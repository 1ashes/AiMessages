import { createDefaultBots } from '../data/providers'
import type { AppState } from '../types'

export const STORAGE_KEY = 'messages-ai-state-v1'
export const SIDEBAR_KEY = 'messages-ai-sidebar-width'

interface DesktopStore {
  load: () => Promise<Record<string, string>>
  save: (data: Record<string, string>) => Promise<boolean>
}

declare global {
  interface Window {
    desktopStore?: DesktopStore
  }
}

const desktopCache: Record<string, string> = {}
let flushTimer: ReturnType<typeof setTimeout> | null = null

export async function hydrateDesktopStore(): Promise<Record<string, string>> {
  if (!window.desktopStore) return {}
  try {
    const data = await window.desktopStore.load()
    if (data && typeof data === 'object') Object.assign(desktopCache, data)
  } catch {
    // ignore read errors, fall back to browser storage
  }
  return { ...desktopCache }
}

function persistDesktop(key: string, value: string): void {
  if (!window.desktopStore) return
  desktopCache[key] = value
  if (flushTimer) clearTimeout(flushTimer)
  flushTimer = setTimeout(() => {
    flushTimer = null
    void window.desktopStore?.save({ ...desktopCache })
  }, 100)
}

export function normalizeState(parsed: Partial<AppState>): AppState {
  const base = defaultState()
  return {
    bots: Array.isArray(parsed.bots) && parsed.bots.length ? parsed.bots : base.bots,
    messages: parsed.messages && typeof parsed.messages === 'object' ? parsed.messages : {},
    apiKeys: parsed.apiKeys && typeof parsed.apiKeys === 'object' ? parsed.apiKeys : {},
    activeBotId: typeof parsed.activeBotId === 'string' ? parsed.activeBotId : null,
    darkMode: Boolean(parsed.darkMode),
    userName: typeof parsed.userName === 'string' ? parsed.userName : 'You',
  }
}

export function defaultState(): AppState {
  return {
    bots: createDefaultBots(),
    messages: {},
    apiKeys: {},
    activeBotId: null,
    darkMode: false,
    userName: 'You',
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    return normalizeState(JSON.parse(raw) as Partial<AppState>)
  } catch {
    return defaultState()
  }
}

export function saveState(state: AppState): void {
  const json = JSON.stringify(state)
  try {
    localStorage.setItem(STORAGE_KEY, json)
  } catch {
    // Ignore quota / private-mode errors
  }
  persistDesktop(STORAGE_KEY, json)
}

export function saveSidebarWidth(width: number): void {
  const value = String(width)
  try {
    localStorage.setItem(SIDEBAR_KEY, value)
  } catch {
    // ignore
  }
  persistDesktop(SIDEBAR_KEY, value)
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export type ProviderId =
  | 'openrouter-server'
  | 'puter'
  | 'pollinations'
  | 'freeai'
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'groq'
  | 'deepseek'
  | 'openrouter'
  | 'custom'

export interface Provider {
  id: ProviderId
  name: string
  baseUrl: string
  apiFormat: 'openai' | 'anthropic' | 'google' | 'puter' | 'openrouter-server'
  models: string[]
  keyUrl: string
  keyPlaceholder: string
  supportsCustomModel?: boolean
  keyless?: boolean
  note?: string
  accent: string
  avatarBg: string
  glyph: string
}

export interface Bot {
  id: string
  name: string
  providerId: ProviderId
  model: string
  customBaseUrl?: string
  systemPrompt?: string
  avatarBg: string
  avatarGlyph: string
  subtitle?: string
  pinned?: boolean
  createdAt: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'error'
  text: string
  createdAt: number
  model?: string
}

export interface AppState {
  bots: Bot[]
  messages: Record<string, ChatMessage[]>
  apiKeys: Partial<Record<ProviderId, string>>
  activeBotId: string | null
  darkMode: boolean
  userName: string
}

import { getProvider } from '../data/providers'
import { streamPuter } from './puter'
import type { Bot, ChatMessage, Provider } from '../types'

interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

function toTurns(history: ChatMessage[], systemPrompt?: string): ChatTurn[] {
  const turns: ChatTurn[] = []
  for (const msg of history) {
    if (msg.role === 'error' || !msg.text.trim()) continue
    turns.push({ role: msg.role, content: msg.text })
  }
  if (systemPrompt?.trim()) {
    return [{ role: 'user', content: systemPrompt.trim() }, ...turns]
  }
  return turns
}

async function readError(res: Response): Promise<string> {
  try {
    const text = await res.text()
    try {
      const json = JSON.parse(text)
      const msg = json?.error?.message ?? json?.message ?? json?.error
      if (typeof msg === 'string') return `${res.status}: ${msg}`
    } catch {
      // plain text
    }
    return `${res.status}: ${text.slice(0, 300) || res.statusText}`
  } catch {
    return `${res.status} ${res.statusText}`
  }
}

async function streamSSE(
  res: Response,
  extract: (data: unknown) => string | null | undefined,
  onDelta: (delta: string) => void,
): Promise<void> {
  if (!res.body) {
    const text = await res.text()
    onDelta(text)
    return
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split(/\r?\n/)
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith('data:')) continue
      const payload = trimmed.slice(5).trim()
      if (!payload || payload === '[DONE]') continue
      try {
        const json = JSON.parse(payload)
        const delta = extract(json)
        if (delta) onDelta(delta)
      } catch {
        // Ignore malformed keep-alive frames
      }
    }
  }
  if (buffer.trim().startsWith('data:')) {
    const payload = buffer.trim().slice(5).trim()
    if (payload && payload !== '[DONE]') {
      try {
        const delta = extract(JSON.parse(payload))
        if (delta) onDelta(delta)
      } catch {
        // Ignore
      }
    }
  }
}

export async function streamChat(
  bot: Bot,
  history: ChatMessage[],
  apiKeys: Partial<Record<string, string>>,
  onDelta: (delta: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  const provider: Provider = getProvider(bot.providerId)

  if (provider.apiFormat === 'openrouter-server') {
    const system = bot.systemPrompt?.trim()
    const messages = [
      ...(system ? [{ role: 'system', content: system }] : []),
      ...toTurns(history),
    ]
    let res: Response
    try {
      res = await fetch('/api/chat', {
        method: 'POST',
        signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: bot.model, messages, stream: true }),
      })
    } catch (err) {
      throw new Error(`Could not reach the local server — run "npm run server" first. (${err instanceof Error ? err.message : String(err)})`)
    }
    if (!res.ok) {
      const msg = await readError(res)
      if (res.status === 429) throw new Error(`OpenRouter free model is rate-limited right now. ${msg}`)
      throw new Error(msg)
    }
    await streamSSE(res, (data: any) => {
      if (data?.error) throw new Error(data.error?.message ?? 'OpenRouter error')
      const delta = data?.choices?.[0]?.delta?.content
      return typeof delta === 'string' ? delta : null
    }, onDelta)
    return
  }

  if (provider.apiFormat === 'puter') {
    const system = bot.systemPrompt?.trim()
    const messages = [
      ...(system ? [{ role: 'system', content: system }] : []),
      ...toTurns(history),
    ]
    await streamPuter(messages, bot.model, onDelta, signal)
    return
  }

  const apiKey = (apiKeys[bot.providerId] ?? '').trim()
  const baseUrl = (bot.providerId === 'custom' ? bot.customBaseUrl : provider.baseUrl)
    ?.trim()
    .replace(/\/+$/, '')

  if (!baseUrl) {
    throw new Error(`Add a Base URL for ${bot.name} in Settings.`)
  }
  if (!provider.keyless) {
    if (bot.providerId !== 'custom' && !apiKey) {
      throw new Error(`Add your ${provider.name} API key to chat with ${bot.name}, or switch to a Free contact.`)
    }
    if (bot.providerId === 'custom' && !apiKey && !/localhost|127\.0\.0\.1/.test(baseUrl)) {
      throw new Error(`Add an API key for ${bot.name} in Settings.`)
    }
  }

  const messages = toTurns(history, bot.systemPrompt)

  if (provider.apiFormat === 'anthropic') {
    const system = bot.systemPrompt?.trim()
    const res = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: bot.model,
        max_tokens: 4096,
        stream: true,
        ...(system ? { system } : {}),
        messages: toTurns(history),
      }),
    })
    if (!res.ok) throw new Error(await readError(res))
    await streamSSE(res, (data: any) => {
      if (data?.type === 'content_block_delta' && data?.delta?.type === 'text_delta') {
        return data.delta.text
      }
      if (data?.type === 'error') throw new Error(data?.error?.message ?? 'Anthropic stream error')
      return null
    }, onDelta)
    return
  }

  if (provider.apiFormat === 'google') {
    const url = `${baseUrl}/models/${encodeURIComponent(bot.model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`
    const system = bot.systemPrompt?.trim()
    const res = await fetch(url, {
      method: 'POST',
      signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        contents: toTurns(history).map((turn) => ({
          role: turn.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: turn.content }],
        })),
      }),
    })
    if (!res.ok) throw new Error(await readError(res))
    await streamSSE(res, (data: any) => {
      const parts = data?.candidates?.[0]?.content?.parts
      if (Array.isArray(parts)) return parts.map((p: any) => p?.text ?? '').join('')
      return null
    }, onDelta)
    return
  }

  // OpenAI-compatible (OpenAI, Groq, DeepSeek, OpenRouter, Custom)
  const endpoint = /\/chat\/completions$/.test(baseUrl)
    ? baseUrl
    : `${baseUrl}/chat/completions`
  const res = await fetch(endpoint, {
    method: 'POST',
    signal,
    headers: {
      'content-type': 'application/json',
      ...(apiKey && !provider.keyless ? { authorization: `Bearer ${apiKey}` } : {}),
      ...(bot.providerId === 'openrouter'
        ? { 'HTTP-Referer': location.origin, 'X-Title': 'AiMessagesbyAshes' }
        : {}),
    },
    body: JSON.stringify({
      model: bot.model,
      stream: true,
      messages: messages.map((turn) => ({ role: turn.role, content: turn.content })),
    }),
  })
  if (!res.ok) throw new Error(await readError(res))
  await streamSSE(res, (data: any) => {
    if (data?.error) throw new Error(data.error?.message ?? 'API error')
    return data?.choices?.[0]?.delta?.content ?? data?.choices?.[0]?.text ?? null
  }, onDelta)
}

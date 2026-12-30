export interface PuterUser {
  username?: string
  email?: string
}

export interface PuterChunk {
  type?: string
  text?: string
  message?: string
}

interface PuterAPI {
  auth: {
    isSignedIn: () => boolean
    signIn: () => Promise<unknown>
    signOut: () => Promise<void>
    getUser: () => Promise<PuterUser | null>
  }
  ai: {
    chat: (
      messages: Array<{ role: string; content: string }>,
      options: { model: string; stream: boolean; signal?: AbortSignal; normalize?: boolean },
    ) => Promise<AsyncIterable<PuterChunk> | { text?: string; message?: { content?: string } }>
    listModels?: () => Promise<Array<{ id: string; puterId?: string }>>
  }
}

declare global {
  interface Window {
    puter?: PuterAPI
  }
}

export function getPuter(): PuterAPI {
  if (!window.puter) {
    throw new Error('Puter.js could not load. Check your internet connection and reload.')
  }
  return window.puter
}

export function isPuterSignedIn(): boolean {
  try {
    return Boolean(window.puter?.auth?.isSignedIn())
  } catch {
    return false
  }
}

export async function signInPuter(): Promise<PuterUser | null> {
  const puter = getPuter()
  await puter.auth.signIn()
  try {
    return await puter.auth.getUser()
  } catch {
    return null
  }
}

export async function signOutPuter(): Promise<void> {
  await getPuter().auth.signOut()
}

export async function streamPuter(
  messages: Array<{ role: string; content: string }>,
  model: string,
  onDelta: (delta: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  const puter = getPuter()
  if (!isPuterSignedIn()) {
    await puter.auth.signIn()
  }
  const response = await puter.ai.chat(messages, {
    model,
    stream: true,
    normalize: true,
    signal,
  })
  if (response && typeof response === 'object' && Symbol.asyncIterator in response) {
    for await (const part of response as AsyncIterable<PuterChunk>) {
      if (signal?.aborted) break
      if (part?.type === 'error') {
        throw new Error(part.message ?? 'Puter AI stream error')
      }
      if (part?.text) onDelta(part.text)
    }
    return
  }
  const text =
    (response as { text?: string; message?: { content?: string } })?.text ??
    (response as { message?: { content?: string } })?.message?.content
  if (text) onDelta(text)
}

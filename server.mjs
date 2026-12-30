import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))

function loadEnv() {
  const file = path.join(ROOT, '.env')
  if (!fs.existsSync(file)) return
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line)
    if (!match) continue
    const key = match[1]
    if (process.env[key] !== undefined) continue
    const value = match[2].replace(/^["']|["']$/g, '')
    process.env[key] = value
  }
}

loadEnv()

const PORT = Number(process.env.PORT || 8787)
const OPENROUTER_API_KEY = (process.env.OPENROUTER_API_KEY || '').trim()
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
const MODELS_URL = 'https://openrouter.ai/api/v1/models'
const DIST = path.join(ROOT, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data)
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(body)
}

async function readJson(req, limit = 2 * 1024 * 1024) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new Error('Request too large')
    chunks.push(chunk)
  }
  if (!chunks.length) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

let cachedModels = null
let cachedAt = 0

async function getFreeModels() {
  if (cachedModels && Date.now() - cachedAt < 10 * 60 * 1000) return cachedModels
  const headers = { Authorization: `Bearer ${OPENROUTER_API_KEY}` }
  const res = await fetch(MODELS_URL, { headers })
  if (!res.ok) throw new Error(`OpenRouter models: ${res.status}`)
  const json = await res.json()
  const free = (json.data || [])
    .filter((m) => m.id === 'openrouter/free' || m.id.endsWith(':free') || Number(m.pricing?.prompt) === 0)
    .map((m) => ({
      id: m.id,
      name: m.name || m.id,
      context: m.context_length,
    }))
  cachedModels = free
  cachedAt = Date.now()
  return free
}

async function handleChat(req, res) {
  if (!OPENROUTER_API_KEY) {
    sendJson(res, 500, { error: 'OPENROUTER_API_KEY is missing in .env on the server.' })
    return
  }

  let body
  try {
    body = await readJson(req)
  } catch (err) {
    sendJson(res, 400, { error: `Invalid request: ${err.message}` })
    return
  }

  const { model, messages, stream = true } = body
  if (typeof model !== 'string' || !model.trim() || !Array.isArray(messages) || !messages.length) {
    sendJson(res, 400, { error: 'Expected "model" and a non-empty "messages" array.' })
    return
  }

  const controller = new AbortController()
  res.on('close', () => controller.abort())

  let upstream
  try {
    upstream = await fetch(OPENROUTER_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'AiMessagesbyAshes',
      },
      body: JSON.stringify({ model, messages, stream }),
    })
  } catch (err) {
    if (!controller.signal.aborted) {
      sendJson(res, 502, { error: `Could not reach OpenRouter: ${err.message}` })
    }
    return
  }

  if (!upstream.ok) {
    const text = await upstream.text()
    res.writeHead(upstream.status, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(text)
    return
  }

  if (!stream || !upstream.body) {
    sendJson(res, 200, await upstream.json())
    return
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  try {
    for await (const chunk of upstream.body) {
      if (res.writableEnded) break
      res.write(chunk)
    }
  } catch {
    // client disconnected or upstream closed
  }
  if (!res.writableEnded) res.end()
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, `http://localhost:${PORT}`).pathname)
  const safePath = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, '')
  let file = path.join(DIST, safePath)
  if (!file.startsWith(DIST)) {
    res.writeHead(403)
    res.end('Forbidden')
    return
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(DIST, 'index.html')
  }
  if (!fs.existsSync(file)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Build the app first with npm run build, or run npm run dev.')
    return
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const origin = req.headers.origin
    if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin)
      res.setHeader('Vary', 'Origin')
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }

    const pathname = new URL(req.url, `http://localhost:${PORT}`).pathname

    if (pathname === '/api/health' && req.method === 'GET') {
      sendJson(res, 200, { ok: true, hasKey: Boolean(OPENROUTER_API_KEY) })
      return
    }

    if (pathname === '/api/models' && req.method === 'GET') {
      try {
        sendJson(res, 200, { models: await getFreeModels() })
      } catch (err) {
        sendJson(res, 502, { error: err.message })
      }
      return
    }

    if (pathname === '/api/chat' && req.method === 'POST') {
      await handleChat(req, res)
      return
    }

    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'Not found' })
      return
    }

    serveStatic(req, res)
  })
}

// Run directly (npm run server / npm start); when imported by Electron, the main process starts it.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createAppServer().listen(PORT, () => {
    console.log(`AiMessagesbyAshes server listening on http://localhost:${PORT}`)
    console.log(`OpenRouter key ${OPENROUTER_API_KEY ? 'loaded from .env (server-side only)' : 'MISSING — set OPENROUTER_API_KEY in .env'}`)
  })
}

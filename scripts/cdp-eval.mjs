// Small CDP helper for verifying the Electron desktop window during development.
// Usage: node scripts/cdp-eval.mjs <expression-or-file>
import fs from 'node:fs'

const arg = process.argv[2]
const expression = fs.existsSync(arg) ? fs.readFileSync(arg, 'utf8') : arg

const port = process.env.CDP_PORT || '9222'
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
const page = targets.find((t) => t.type === 'page' && t.url.startsWith('http://127.0.0.1:'))
if (!page) throw new Error('Electron page not found')

const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = reject
})

let id = 0
function send(method, params = {}) {
  const msgId = ++id
  return new Promise((resolve, reject) => {
    const onMessage = (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id !== msgId) return
      ws.removeEventListener('message', onMessage)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
    }
    ws.addEventListener('message', onMessage)
    ws.send(JSON.stringify({ id: msgId, method, params }))
  })
}

const result = await send('Runtime.evaluate', {
  expression,
  awaitPromise: true,
  returnByValue: true,
})
ws.close()
if (result.exceptionDetails) {
  console.error(result.exceptionDetails.text, result.exceptionDetails.exception?.description)
  process.exitCode = 1
} else {
  console.log(JSON.stringify(result.result.value, null, 2))
}

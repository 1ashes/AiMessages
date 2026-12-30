// Verify the Electron page loads cleanly with no console errors or uncaught exceptions.
const port = process.env.CDP_PORT || '9222'
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
const page = targets.find((t) => t.type === 'page' && t.url.startsWith('http://127.0.0.1:'))
if (!page) throw new Error('Electron page not found')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })

let id = 0
const errors = []
function send(method, params = {}) {
  const msgId = ++id
  return new Promise((resolve, reject) => {
    const onMessage = (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id === msgId) {
        ws.removeEventListener('message', onMessage)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      } else if (msg.method === 'Runtime.exceptionThrown') {
        errors.push('exception: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text))
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        errors.push('console.error: ' + msg.params.args.map((a) => a.value || a.description).join(' '))
      } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        errors.push('log: ' + msg.params.entry.text)
      }
    }
    ws.addEventListener('message', onMessage)
    ws.send(JSON.stringify({ id: msgId, method, params }))
  })
}

await send('Runtime.enable')
await send('Log.enable')
await send('Page.reload', { ignoreCache: true })
await new Promise((r) => setTimeout(r, 2000))
const r = await send('Runtime.evaluate', {
  expression: `({
    title: document.title,
    puterLoaded: typeof window.puter !== 'undefined',
    rows: document.querySelectorAll('.conv-row').length,
    theme: getComputedStyle(document.documentElement).colorScheme,
    bodyText: document.body.innerText.slice(0, 300)
  })`,
  returnByValue: true,
})
ws.close()
console.log(JSON.stringify({ page: r.result.value, errors }, null, 2))

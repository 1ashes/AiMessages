import fs from 'node:fs'

const port = process.env.CDP_PORT || '9222'
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
const page = targets.find((t) => t.type === 'page' && t.url.startsWith('http://127.0.0.1:'))
if (!page) throw new Error('Electron page not found')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })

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

const expr = fs.readFileSync('scripts/geometry.js', 'utf8')
for (const [width, height] of [[1920, 1080], [1440, 900], [1280, 800], [1024, 768], [900, 600], [760, 600], [600, 800]]) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true })
  const v = r.result.value
  const contact = v.threadContact
  const actions = v.threadActions
  const overlap = contact && actions && contact.right > actions.x
  const issues = []
  if (v.overflow.body.scrollW > v.overflow.body.clientW) issues.push('body horizontal overflow')
  if (v.overflow.app.scrollW > v.overflow.app.clientW) issues.push('app horizontal overflow')
  if (overlap) issues.push('header contact overlaps actions')
  if (v.main.w < 0) issues.push('negative main width')
  console.log(`${width}x${height}: sidebar=${v.sidebar.w} main=${v.main.w} contact=${contact ? `${contact.x}..${contact.right}` : 'n/a'} actions=${actions ? `${actions.x}..${actions.right}` : 'n/a'} issues=${issues.join(', ') || 'none'}`)
}
await send('Emulation.clearDeviceMetricsOverride')
ws.close()

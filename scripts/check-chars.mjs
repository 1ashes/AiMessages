import fs from 'node:fs'
import path from 'node:path'

const allowed = new Set(['•', '—', '–', '’', '“', '”', '…', '◈', '⚡', '✧', '✳', '⬢', '✦', '⇧', '✓', '✕', '✚', '⌘', '☀', '☾', '❝', '➝', '◉', '◐', '☺', '★', '☁', '✿', '❖'])
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else {
      const lines = fs.readFileSync(p, 'utf8').split('\n')
      lines.forEach((l, i) => {
        const bad = [...l].filter((c) => c === '\uFFFD' || (c.codePointAt(0) > 0x2000 && c.codePointAt(0) < 0x2FFF && !allowed.has(c)))
        if (bad.length) console.log(`${p}:${i + 1} [${[...new Set(bad)].map((c) => 'U+' + c.codePointAt(0).toString(16)).join(',')}] ${l.trim().slice(0, 120)}`)
      })
    }
  }
}
for (const d of ['src', 'electron', 'index.html', 'server.mjs']) {
  if (fs.statSync(d).isDirectory()) walk(d)
  else {
    const lines = fs.readFileSync(d, 'utf8').split('\n')
    lines.forEach((l, i) => {
      if (l.includes('\uFFFD')) console.log(`${d}:${i + 1} [REPLACEMENT] ${l.trim().slice(0, 120)}`)
    })
  }
}

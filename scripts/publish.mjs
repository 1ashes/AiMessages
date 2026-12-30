// One-shot publishing helper for AiMessages (GitHub + Vercel).
// Usage: node scripts/publish.mjs <path-to-publish.env>
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const envPath = process.argv[2]
if (!envPath || !fs.existsSync(envPath)) throw new Error('Pass path to publish.env')
const env = Object.fromEntries(
  fs.readFileSync(envPath, 'utf8').trim().split(/\r?\n/).map((l) => {
    const i = l.indexOf('=')
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
  }),
)
const GH = env.GITHUB_TOKEN
const VC = env.VERCEL_TOKEN
const OWNER = '1ashes'
const REPO = 'AiMessages'
const VERSION = '1.0.0'
const ghHeaders = {
  Authorization: `Bearer ${GH}`,
  Accept: 'application/vnd.github+json',
  'User-Agent': 'messages-ai-publisher',
  'X-GitHub-Api-Version': '2022-11-28',
}

async function api(url, options = {}) {
  const res = await fetch(url, options)
  const text = await res.text()
  let json
  try { json = JSON.parse(text) } catch { json = text }
  if (!res.ok) throw new Error(`${options.method || 'GET'} ${url} -> ${res.status}: ${JSON.stringify(json).slice(0, 600)}`)
  return json
}

const root = process.cwd()
const run = (cmd, args) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit', env: process.env })

// 1. Use the existing GitHub repository, or create it if missing (classic PAT only)
let repo
try {
  repo = await api(`https://api.github.com/repos/${OWNER}/${REPO}`, { headers: ghHeaders })
  console.log('Using repo:', repo.html_url)
} catch (err) {
  if (!String(err.message).includes('404')) throw err
  repo = await api('https://api.github.com/user/repos', {
    method: 'POST',
    headers: { ...ghHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: REPO,
      private: false,
      description: 'Free iOS Messages-style AI chat desktop app for Windows 10 and 11 (64-bit)',
      homepage: 'https://github.com/1ashes/AiMessages',
      has_issues: true,
      has_releases: true,
      auto_init: false,
    }),
  })
  console.log('Created repo:', repo.html_url)
}

// 2. Fill download links with the real owner before pushing
const siteIndex = path.join(root, 'site', 'index.html')
const siteJs = path.join(root, 'site', 'site.js')
fs.writeFileSync(siteIndex, fs.readFileSync(siteIndex, 'utf8').replaceAll('__GITHUB_OWNER__', OWNER))
fs.writeFileSync(siteJs, fs.readFileSync(siteJs, 'utf8').replaceAll('__GITHUB_OWNER__', OWNER))
run('git', ['add', 'site/index.html', 'site/site.js'])
try {
  run('git', ['commit', '-m', 'Point download site links at 1ashes/AiMessages releases'])
} catch { /* nothing to commit */ }

// 3. Push source
const authRemote = `https://x-access-token:${GH}@github.com/${OWNER}/${REPO}.git`
try { run('git', ['remote', 'add', 'origin', `https://github.com/${OWNER}/${REPO}.git`]) } catch { /* exists */ }
run('git', ['push', authRemote, 'main'])
run('git', ['tag', '-f', `v${VERSION}`])
try {
  run('git', ['push', authRemote, `v${VERSION}`])
} catch {
  // Keep the existing release tag if it is already published.
}

// 4. Create GitHub release
let release
try {
  release = await api(`https://api.github.com/repos/${OWNER}/${REPO}/releases`, {
    method: 'POST',
    headers: { ...ghHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tag_name: `v${VERSION}`,
      name: `AiMessagesbyAshes ${VERSION}`,
      body: [
        '## Windows 10 & 11 (64-bit)',
        '- **AiMessagesbyAshes.Setup.1.0.0.exe** — installer with desktop & Start Menu shortcuts',
        '- **AiMessagesbyAshes-Portable-1.0.0.zip** — portable app, extract and run `AiMessagesbyAshes.exe` (no install required)',
        '',
        '### What is new',
        '- Stable local origin + file-backed state persistence: chats, settings, and sign-in survive restarts',
        '- iOS Messages-style conversation row alignment (timestamp + chevron on top line)',
        '- Full-window horizontal layout, centered headers, dark mode, streaming Markdown/code',
        '- Free chat via Free.ai and Puter.js (ChatGPT/Claude/Gemini/Grok); optional server-side OpenRouter key',
        '',
        'Unsigned build: Windows SmartScreen may ask for *More info → Run anyway*.',
      ].join('\n'),
      draft: false,
      prerelease: false,
    }),
  })
  console.log('Created release:', release.html_url)
} catch (err) {
  if (String(err.message).includes('422')) {
    release = await api(`https://api.github.com/repos/${OWNER}/${REPO}/releases/tags/v${VERSION}`, { headers: ghHeaders })
    console.log('Release exists:', release.html_url)
  } else throw err
}

// 5. Upload the two .exe assets (GitHub release assets are separate from git, so >100 MB is fine)
const assets = [
  path.join(root, 'release', 'AiMessagesbyAshes.Setup.1.0.0.exe'),
  path.join(root, 'release', 'AiMessagesbyAshes-Portable-1.0.0.zip'),
]
const keepNames = new Set(assets.map((f) => path.basename(f).replaceAll(' ', '.')))
for (const stale of release.assets || []) {
  if (!keepNames.has(stale.name)) {
    await api(`https://api.github.com/repos/${OWNER}/${REPO}/releases/assets/${stale.id}`, {
      method: 'DELETE', headers: ghHeaders,
    })
    console.log('Removed stale asset:', stale.name)
  }
}
for (const file of assets) {
  const name = path.basename(file).replaceAll(' ', '.')
  const current = await api(`https://api.github.com/repos/${OWNER}/${REPO}/releases/${release.id}`, { headers: ghHeaders })
  const existing = current.assets?.find((a) => a.name === name)
  if (existing) {
    await api(`https://api.github.com/repos/${OWNER}/${REPO}/releases/assets/${existing.id}`, {
      method: 'DELETE', headers: ghHeaders,
    })
  }
  const buf = fs.readFileSync(file)
  const url = `https://uploads.github.com/repos/${OWNER}/${REPO}/releases/${release.id}/assets?name=${encodeURIComponent(name)}`
  const asset = await api(url, {
    method: 'POST',
    headers: { ...ghHeaders, 'Content-Type': 'application/octet-stream', 'Content-Length': String(buf.length) },
    body: buf,
  })
  console.log('Uploaded asset:', asset.name, asset.size, asset.browser_download_url)
}

// 6. Deploy the download site to Vercel (static files from site/, with config in site config)
const siteFiles = ['index.html', 'styles.css', 'site.js', 'README.md']
const deployment = siteFiles.slice(0, 3).map((f) => ({
  file: f,
  data: fs.readFileSync(path.join(root, 'site', f)).toString('base64'),
  encoding: 'base64',
}))
for (const project of ['aimessagesbyashes', 'aimessages-download']) {
  const vercelRes = await api('https://api.vercel.com/v13/deployments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${VC}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: project,
      files: deployment,
      projectSettings: { framework: null },
      target: 'production',
    }),
  })
  console.log('Vercel deployment:', project, vercelRes.url, 'state:', vercelRes.readyState)
}
console.log('REPO_URL=' + repo.html_url)
console.log('RELEASE_URL=' + release.html_url)
console.log('SITE_URL=https://aimessagesbyashes.vercel.app/')

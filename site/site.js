// Keep download links pointed at the latest published GitHub release.
// Set SITE_CONFIG.repo (owner/name) and optional SITE_CONFIG.version to override.
const config = window.SITE_CONFIG || {}
const repo = config.repo || '1ashes/AiMessages'
const base = `https://github.com/${repo}/releases`
let version = config.version || '1.0.0'

function applyVersion(v) {
  version = v
  const installer = `${base}/latest/download/AiMessagesbyAshes.Setup.${version}.exe`
  const portable = `${base}/latest/download/AiMessagesbyAshes-Portable-${version}.zip`

  for (const [id, url] of [
    ['download-installer', installer],
    ['download-portable', portable],
  ]) {
    const el = document.getElementById(id)
    if (el) el.href = url
  }
  for (const el of document.querySelectorAll('.cta-inline .btn')) el.href = installer
  const versionEl = document.getElementById('app-version')
  if (versionEl) versionEl.textContent = version

  for (const el of document.querySelectorAll('a[href^="__"]')) {
    const key = el.getAttribute('href').slice(2, -2)
    if (key === 'GITHUB_REPO') el.href = `https://github.com/${repo}`
    else if (key === 'RELEASES_URL') el.href = base
    else if (key === 'INSTALLER_URL') el.href = installer
    else if (key === 'PORTABLE_URL') el.href = portable
  }
}

applyVersion(version)

if (!config.version) {
  fetch(`https://api.github.com/repos/${repo}/releases/latest`)
    .then((res) => (res.ok ? res.json() : null))
    .then((rel) => {
      const tag = rel && typeof rel.tag_name === 'string' ? rel.tag_name : ''
      if (/^v?\d+\.\d+\.\d+/.test(tag)) applyVersion(tag.replace(/^v/, ''))
    })
    .catch(() => {})
}

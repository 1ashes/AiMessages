// Keep download links pointed at the latest published GitHub release.
// Set SITE_CONFIG.repo (owner/name) when deploying; default uses the current repo.
const config = window.SITE_CONFIG || {}
const repo = config.repo || '__GITHUB_OWNER__/AiMessages'
const base = `https://github.com/${repo}/releases`
const version = config.version || '1.0.0'

const installer = `${base}/latest/download/Messages%20AI%20Setup%20${version}.exe`
const portable = `${base}/latest/download/MessagesAI-Portable-${version}.exe`

for (const [id, url] of [
  ['download-installer', installer],
  ['download-portable', portable],
]) {
  const el = document.getElementById(id)
  if (el) el.href = url
}
for (const el of document.querySelectorAll('.cta-inline .btn')) el.href = installer
document.getElementById('app-version').textContent = version

// Replace all placeholders in markup with live URLs
for (const el of document.querySelectorAll('a[href^="__"]')) {
  const key = el.getAttribute('href').slice(2, -2)
  if (key === 'GITHUB_REPO') el.href = `https://github.com/${repo}`
  else if (key === 'RELEASES_URL') el.href = base
  else if (key === 'INSTALLER_URL') el.href = installer
  else if (key === 'PORTABLE_URL') el.href = portable
}

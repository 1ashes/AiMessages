const gh = { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'User-Agent': 'verify', Accept: 'application/vnd.github+json' }

const repo = await (await fetch('https://api.github.com/repos/1ashes/AiMessages', { headers: gh })).json()
console.log('REPO', repo.html_url, 'public:', !repo.private, 'default_branch:', repo.default_branch)

const rel = await (await fetch('https://api.github.com/repos/1ashes/AiMessages/releases/latest', { headers: gh })).json()
console.log('RELEASE', rel.tag_name, rel.html_url)
for (const a of rel.assets) console.log('  ASSET', a.name, a.size, a.browser_download_url)

const site = 'https://aimessagesbyashes.vercel.app/'
for (let i = 0; i < 10; i++) {
  const r = await fetch(site)
  const t = await r.text()
  if (t.includes('Windows 10 &amp; 11') && !t.includes('__GITHUB_OWNER__')) {
    console.log('SITE', site, 'title:', /<title>(.*?)<\/title>/.exec(t)?.[1])
    console.log('  Windows 10 & 11:', t.includes('Windows 10 &amp; 11'))
    const js = await (await fetch(site + 'site.js')).text()
    console.log('  site.js installer:', /const installer = (.*)/.exec(js)?.[1])
    console.log('  site.js portable:', /const portable = (.*)/.exec(js)?.[1])
    for (const asset of rel.assets) {
      const dl = await fetch(`https://github.com/1ashes/AiMessages/releases/latest/download/${encodeURIComponent(asset.name)}`, { method: 'HEAD', redirect: 'follow' })
      console.log('  DOWNLOAD', asset.name, dl.status, dl.headers.get('content-length'))
    }
    const siteHtml = t
    console.log('  portable label:', /\<strong\>(Portable[^\<]*)\<\/strong\>/.exec(siteHtml)?.[1])
    console.log('  site brand:', siteHtml.includes('AiMessagesbyAshes'))
    process.exit(0)
  }
  await new Promise((r) => setTimeout(r, 1000))
}
console.log('SITE NOT UPDATED YET')

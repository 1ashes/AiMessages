const url = 'https://aimessages-download-jt8hu6dcr-ashenite.vercel.app'
for (let i = 0; i < 12; i++) {
  try {
    const r = await fetch(url)
    if (r.ok) {
      const t = await r.text()
      console.log('LIVE', r.status, 'title:', /<title>(.*?)<\/title>/.exec(t)?.[1])
      console.log('css:', r.headers.get('content-type'))
      for (const f of ['styles.css', 'site.js']) {
        const rr = await fetch(`${url}/${f}`)
        console.log(f, rr.status, rr.headers.get('content-type'))
      }
      process.exit(0)
    }
  } catch {}
  await new Promise((r) => setTimeout(r, 1000))
}
console.log('NOT READY YET')

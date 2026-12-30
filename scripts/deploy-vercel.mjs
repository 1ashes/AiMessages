// Deploy the static download site to Vercel using a Vercel API token.
import fs from 'node:fs'
import path from 'node:path'

const envPath = process.argv[2]
const env = Object.fromEntries(
  fs.readFileSync(envPath, 'utf8').trim().split(/\r?\n/).map((l) => {
    const i = l.indexOf('=')
    return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
  }),
)
const root = process.cwd()
const files = ['index.html', 'styles.css', 'site.js'].map((f) => ({
  file: f,
  data: fs.readFileSync(path.join(root, 'site', f)).toString('base64'),
  encoding: 'base64',
}))
const projects = (env.VERCEL_PROJECTS || 'aimessages-download,aimessagesbyashes')
  .split(',').map((s) => s.trim()).filter(Boolean)
for (const project of projects) {
  const res = await fetch('https://api.vercel.com/v13/deployments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.VERCEL_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: project,
      files,
      projectSettings: { framework: null },
      target: 'production',
    }),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(`Vercel ${res.status}: ${JSON.stringify(json).slice(0, 800)}`)
  console.log(`${project}: https://${json.url} state=${json.readyState} id=${json.id}`)
}

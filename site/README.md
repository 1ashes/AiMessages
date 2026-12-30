# Download site

Static download page for the AiMessagesbyAshes Windows app, deployed with Vercel.

## Deploy with Vercel (Git integration)
1. Push this repository to GitHub.
2. Go to https://vercel.com/new and import the repo.
3. Vercel automatically uses `vercel.json` at the repo root (`outputDirectory: site`).
4. Click **Deploy**. Every future push updates the site.

## Deploy from this folder with Vercel CLI
```bash
npm i -g vercel
cd site
vercel --prod
```
Set `window.SITE_CONFIG = { repo: "<owner>/AiMessages", version: "1.0.0" }` in `index.html` (or edit `__GITHUB_OWNER__` in `site.js`) so download links point at your GitHub Releases.

## Update download links after a new release
Edit `version` in `site/site.js` and `site/index.html` (file names include the version number), then push. If you keep constant filenames in releases, links using `/releases/latest/download/...` always point to the newest release.

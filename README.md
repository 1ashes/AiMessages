# AiMessagesbyAshes

A free AI chat app for **Windows 10 & 11 (64-bit)** that looks and feels like the iOS Messages app, laid out horizontally with the conversation list on the left and the chat on the right. Each AI is its own "contact", so switching between ChatGPT, Claude, Gemini, Grok, and free models is as easy as tapping another conversation.

## Download

👉 **[Download AiMessagesbyAshes](https://aimessagesbyashes.vercel.app/)** — Windows 10 & 11, 64-bit

Or download directly from **[GitHub Releases](https://github.com/1ashes/AiMessages/releases/latest)**:

| File | What it is |
| --- | --- |
| `AiMessagesbyAshes.Setup.1.0.0.exe` | Installer — adds desktop and Start Menu shortcuts |
| `AiMessagesbyAshes-Portable-1.0.0.zip` | Portable — unzip and run `AiMessagesbyAshes.exe`, nothing installed |

> Windows may show a SmartScreen warning because the app is unsigned. Choose **More info → Run anyway**.

## Get started

1. **Install** with the setup `.exe`, or **unzip** the portable archive and double-click `AiMessagesbyAshes.exe`. No Node.js, terminal, or browser setup needed.
2. **Pick a contact** on the left:
   - **Free Assistant** — works right away, no account or key.
   - **ChatGPT / Claude / Gemini / Grok** — tap **Sign in with Puter** (free Google/Microsoft/Apple sign-in, no developer API key or billing).
   - **OpenRouter Free / Flint** — free models through a local server.
3. **Chat** — streaming replies, Markdown and code blocks, Stop/Retry, dark mode, search, and resizable sidebar.

Your conversations, dark mode, sidebar width, and settings are saved on your PC and restored every time you reopen the app.

### Optional: your own OpenRouter key

The app works without an OpenRouter key using Free Assistant and Puter. If you want to use your own key, create this file on your PC:

```
%APPDATA%\AiMessagesbyAshes\server.env
```

```
OPENROUTER_API_KEY=sk-or-v1-your-key
```

Restart the app. The key stays on your computer in the local server process and is never included in the app's page code or public downloads. To rotate a key, replace the value in `server.env` and restart.

## Build from source

```bash
npm install
npm run dist:win
```

This produces the installer and portable `.zip` in `release/`.

For development:

```bash
npm run server   # terminal 1 — local backend (port 8787)
npm run dev      # terminal 2 — frontend (port 5173)
```

`npm run electron` runs the desktop app directly from source; `npm run build` builds the app.

The window fills your screen — no phone bezel, fake status bar, Dynamic Island, or home indicator. Narrow windows collapse to one pane with a Back button.

## Releasing a new version

Pushing to `main` automatically updates the download site. To publish new Windows installers:

1. Bump `version` in `package.json` and commit to `main`.
2. Tag and push the tag: `git tag v1.0.1 && git push origin v1.0.1`

GitHub Actions builds the Windows x64 installer and portable `.zip` and uploads both to the matching GitHub Release.

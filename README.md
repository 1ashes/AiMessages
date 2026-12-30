# Messages AI

A free AI chat client styled after the iOS Messages app, laid out horizontally like Telegram Desktop. Each AI is a separate "contact"/conversation, so switching chatbots feels like switching conversations in Messages.

## Windows 10 (64-bit) app

Build a standalone Windows app (no Node.js, no terminal, no browser required):

```bash
npm install
npm run dist:win
```

Outputs in `release/`:
- **Messages AI Setup 1.0.0 x64.exe** — NSIS installer (desktop + Start Menu shortcuts)
- **MessagesAI-Portable-1.0.0.exe** — portable single-file app, no install needed

The Electron app starts its own local loopback backend (`127.0.0.1`, random port) that holds the OpenRouter key and serves the built UI. Double-click the app and chat normally.

To change the OpenRouter key later without rebuilding, create or edit:
```
%APPDATA%\Messages AI\server.env
OPENROUTER_API_KEY=sk-or-v1-your-new-key
```
That file is read by the local backend only; the key never appears in browser code or the renderer bundle. (If you plan to share the installer with other people, remove `.env` before building and have each person set their own key in `server.env`, since anything bundled in an installer can be extracted.)

## Development / browser mode

```bash
npm install
npm run server     # terminal 1 — backend holding the OpenRouter key (port 8787)
npm run dev        # terminal 2 — frontend (port 5173, proxies /api to the backend)
```
Or `npm run electron` to run the desktop app directly from source. `npm run build` builds the renderer; `npm start` serves both on http://localhost:8787.

The app fills the whole window — no phone bezel, fake status bar, Dynamic Island, or home indicator. Conversation list on the left (drag divider to resize), active chat on the right; narrow windows collapse to one pane with a Back button.

## OpenRouter (server-side key, free models)

The OpenRouter API key lives **only on the server** in `.env` (`OPENROUTER_API_KEY=...`), never in page code or the client bundle. `.env` is gitignored; copy `.env.example` to set your own key.

```
Browser  →  POST /api/chat  (local Node/Electron server)
          →  POST https://openrouter.ai/api/v1/chat/completions
             Authorization: Bearer $OPENROUTER_API_KEY
             Content-Type: application/json
             { "model": "<free model id>", "messages": [...], "stream": true }
          →  SSE stream back to the chat bubble
```

Default OpenRouter contacts use free models (`openrouter/free`, `~recursive/flint-latest:free`), so there are no API charges. Free-model availability and rate limits change often — if one is temporarily limited, try another model in **New Chatbot** (paste any exact model ID from OpenRouter's model list).

**Security note:** since the key was shared in chat, consider rotating it in your OpenRouter Keys section and updating `.env` (or `server.env` for the installed app).

## Other contacts (no key needed)

- **ChatGPT**, **Claude**, **Gemini**, **Grok** via [Puter.js](https://puter.com) — tap **Sign in with Puter** (free account: Google/Microsoft/Apple) and chat normally, no API key or developer billing.
- **Free Assistant** via Free.ai — works immediately with no sign-in or key.

Settings also has optional BYO key fields for OpenAI, Anthropic, Google, Groq, DeepSeek, and custom OpenAI-compatible endpoints, plus dark mode, search, and JSON export/import.

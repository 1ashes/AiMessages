(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  // Select a ready contact and send a real message through the embedded backend
  const row = [...document.querySelectorAll('.conv-row')].find((e) => e.textContent.includes('OpenRouter Free'))
  row?.click()
  await sleep(200)
  const ta = document.querySelector('textarea.composer-input')
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
  setter.call(ta, 'Reply with the single word PERSIST')
  ta.dispatchEvent(new Event('input', { bubbles: true }))
  await sleep(120)
  document.querySelector('[aria-label="Send"]')?.click()
  const start = Date.now()
  while (Date.now() - start < 25000) {
    const b = [...document.querySelectorAll('.bubble')].map((x) => x.textContent.trim())
    if (b.length >= 2 && b[1]) break
    await sleep(150)
  }
  // Toggle dark mode
  document.querySelector('.thread-actions [aria-label="Settings"]')?.click()
  await sleep(180)
  document.querySelector('.ios-switch')?.click()
  await sleep(180)
  document.querySelector('.sheet-nav-left button')?.click()
  await sleep(300)
  const saved = JSON.parse(localStorage.getItem('messages-ai-state-v1'))
  return {
    desktopStoreAvailable: Boolean(window.desktopStore),
    origin: location.origin,
    darkMode: saved.darkMode,
    activeBotId: saved.activeBotId,
    messagesByBot: Object.fromEntries(Object.entries(saved.messages).map(([k, v]) => [k, v.length])),
    lastBubble: [...document.querySelectorAll('.bubble')].map((x) => x.textContent.trim()).slice(-2),
  }
})()

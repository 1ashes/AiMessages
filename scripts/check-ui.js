(async () => {
  const box = (el) => {
    if (!el) return null
    const b = el.getBoundingClientRect()
    return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), cx: Math.round(b.x + b.width / 2) }
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const waitFor = async (fn, timeout = 20000) => {
    const start = Date.now()
    while (Date.now() - start < timeout) {
      if (fn()) return true
      await sleep(150)
    }
    return false
  }

  // Settings sheet alignment
  document.querySelector('.chat-list-screen [aria-label="Settings"]').click()
  await sleep(250)
  const sheet = document.querySelector('.ios-sheet')
  const sheetNav = document.querySelector('.sheet-nav')
  const sheetTitle = document.querySelector('.sheet-title')
  const sheetLeft = document.querySelector('.sheet-nav-left')
  const sheetRight = document.querySelector('.sheet-nav-right')
  const sheetCheck = {
    sheet: box(sheet),
    nav: box(sheetNav),
    title: box(sheetTitle),
    left: box(sheetLeft),
    right: box(sheetRight),
    navCentered: Math.abs(box(sheetTitle).cx - box(sheetNav).cx) <= 1,
    health: document.querySelector('.status-label')?.textContent,
    localStorageHasKey: Object.keys(localStorage).some((k) => JSON.stringify(localStorage[k]).includes('sk-or-v1-')),
  }
  document.querySelector('.sheet-nav-left button').click()
  await sleep(200)

  // Dark mode check
  document.querySelector('.chat-list-screen [aria-label="Settings"]').click()
  await sleep(150)
  const darkToggle = document.querySelector('.ios-switch')
  darkToggle?.click()
  await sleep(200)
  const darkCheck = {
    darkClass: document.querySelector('.app').classList.contains('dark'),
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
    bg: getComputedStyle(document.body).backgroundColor,
  }
  darkToggle?.click()
  await sleep(150)
  document.querySelector('.sheet-nav-left button').click()
  await sleep(200)

  // Live chat through embedded backend: select OpenRouter Free contact
  const openRouterRow = [...document.querySelectorAll('.conv-row')].find((e) => e.textContent.includes('OpenRouter Free'))
  openRouterRow?.click()
  await sleep(250)
  const ta = document.querySelector('textarea.composer-input')
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
  setter.call(ta, 'Reply with the single word OK')
  ta.dispatchEvent(new Event('input', { bubbles: true }))
  await sleep(150)
  document.querySelector('[aria-label="Send"]')?.click()
  const gotReply = await waitFor(() => [...document.querySelectorAll('.bubble')].some((b) => b.textContent.trim() === 'OK'), 25000)
  const bubbles = [...document.querySelectorAll('.bubble')].map((b) => b.textContent.trim())

  return { sheetCheck, darkCheck, gotReply, bubbles }
})()

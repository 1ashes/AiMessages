(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const row = [...document.querySelectorAll('.conv-row')].find((e) => e.textContent.includes('OpenRouter Free'))
  row?.click()
  await sleep(250)
  const ta = document.querySelector('textarea.composer-input')
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
  setter.call(ta, 'Reply with the single word OK')
  ta.dispatchEvent(new Event('input', { bubbles: true }))
  await sleep(150)
  document.querySelector('[aria-label="Send"]')?.click()
  const start = Date.now()
  while (Date.now() - start < 25000) {
    const b = [...document.querySelectorAll('.bubble')].map((x) => x.textContent.trim())
    if (b.length >= 2 && b[1]) return { bubbles: b, ms: Date.now() - start }
    await sleep(150)
  }
  return { bubbles: [...document.querySelectorAll('.bubble')].map((x) => x.textContent.trim()), timeout: true }
})()

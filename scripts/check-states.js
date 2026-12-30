(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  const box = (el) => {
    if (!el) return null
    const b = el.getBoundingClientRect()
    return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }
  }
  const out = {}

  // App drawer alignment
  document.querySelector('[aria-label="Apps"]')?.click()
  await sleep(250)
  out.drawer = {
    composerInner: box(document.querySelector('.composer-inner')),
    drawerInner: box(document.querySelector('.drawer-inner')),
    items: [...document.querySelectorAll('.drawer-item')].map((e) => box(e)),
  }
  document.querySelector('[aria-label="Apps"]')?.click()
  await sleep(200)

  // Conversation list Edit mode alignment
  const editBtn = [...document.querySelectorAll('.nav-text-btn')].find((e) => e.textContent.trim() === 'Edit')
  editBtn?.click()
  await sleep(200)
  out.editMode = {
    minus: box(document.querySelector('.edit-minus')),
    convRow: box(document.querySelector('.conv-row')),
    avatar: box(document.querySelector('.conv-row .avatar')),
  }
  const firstMinus = document.querySelector('.edit-minus')
  firstMinus?.click()
  await sleep(200)
  out.editMode.delete = box(document.querySelector('.edit-delete'))
  const doneBtn = [...document.querySelectorAll('.nav-text-btn')].find((e) => e.textContent.trim() === 'Done')
  doneBtn?.click()
  await sleep(200)

  // Compose sheet alignment
  document.querySelector('[aria-label="New Chatbot"]')?.click()
  await sleep(250)
  const groups = [...document.querySelectorAll('.ios-sheet .group-header')].map((e) => e.textContent)
  out.compose = {
    title: box(document.querySelector('.sheet-title')),
    titleCentered: Math.abs((() => { const a = box(document.querySelector('.sheet-title')); const n = box(document.querySelector('.sheet-nav')); return (a.x + a.w / 2) - (n.x + n.w / 2) })()) <= 1,
    groups,
    fields: [...document.querySelectorAll('.ios-sheet .group-box')].map(box),
  }
  document.querySelector('.sheet-nav-left button')?.click()
  await sleep(200)

  return out
})()

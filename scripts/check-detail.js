(() => {
  const box = (el) => {
    if (!el) return null
    const b = el.getBoundingClientRect()
    return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom), cx: Math.round(b.x + b.width / 2) }
  }
  const q = (s) => document.querySelector(s)
  const rows = [...document.querySelectorAll('.conv-row')]
  const rowIssue = rows.filter((r) => {
    const name = r.querySelector('.conv-name'), time = r.querySelector('.conv-time'), prev = r.querySelector('.conv-preview')
    if (!name || !time || !prev) return false
    return name.getBoundingClientRect().right > time.getBoundingClientRect().left - 2
      || prev.getBoundingClientRect().bottom > r.getBoundingClientRect().bottom + 1
  }).map((r) => r.textContent.slice(0, 40))
  const threadNav = q('.thread-nav')
  const contact = q('.thread-contact')
  const title = q('.thread-empty-name') || q('.thread-contact-name')
  const composer = q('.composer-inner')
  const send = q('[aria-label="Send"], .mic-btn')
  return {
    rowIssue,
    navCentered: contact && threadNav ? Math.abs(box(contact).cx - box(threadNav).cx) <= 2 : null,
    titleCenteredInMain: title && q('.main-pane') ? Math.abs(box(title).cx - box(q('.main-pane')).cx) <= 2 : null,
    composerInsideMain: composer && send ? send.getBoundingClientRect().right <= composer.getBoundingClientRect().right + 1 : null,
    composer: box(composer),
    send: box(send),
    navTitle: box(title),
  }
})()

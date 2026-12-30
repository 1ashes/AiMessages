(() => {
  const q = (s, root = document) => root.querySelector(s)
  const box = (el) => {
    if (!el) return null
    const b = el.getBoundingClientRect()
    return {
      x: Math.round(b.x), y: Math.round(b.y),
      w: Math.round(b.width), h: Math.round(b.height),
      right: Math.round(b.right), bottom: Math.round(b.bottom),
      cx: Math.round(b.x + b.width / 2),
    }
  }
  const overflow = (el) => el ? { scrollW: el.scrollWidth, clientW: el.clientWidth, scrollH: el.scrollHeight, clientH: el.clientHeight } : null
  return {
    viewport: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, zoom: getComputedStyle(document.body).zoom },
    font: getComputedStyle(document.body).fontFamily,
    colorScheme: getComputedStyle(document.documentElement).colorScheme,
    app: box(q('.app')),
    sidebar: box(q('.sidebar')),
    resizeHandle: box(q('.resize-handle')),
    main: box(q('.main-pane')),
    sidebarNav: box(q('.chat-list-screen .ios-nav')),
    sidebarNavLeft: box(q('.nav-left')),
    sidebarNavRight: box(q('.nav-right')),
    sidebarNavTitle: box(q('.nav-title')),
    largeTitle: box(q('.large-title-row h1')),
    search: box(q('.ios-search')),
    convRow: box(q('.conv-row')),
    convAvatar: box(q('.conv-row .avatar')),
    convName: box(q('.conv-name')),
    convTime: box(q('.conv-time')),
    threadNav: box(q('.thread-nav')),
    navBack: box(q('.nav-back')),
    threadContact: box(q('.thread-contact')),
    threadActions: box(q('.thread-actions')),
    messagesScroll: box(q('.messages-scroll')),
    threadInner: box(q('.thread-inner')),
    threadEmptyName: box(q('.thread-empty-name')),
    composerBar: box(q('.composer-bar')),
    composerInner: box(q('.composer-inner')),
    plusBtn: box(q('.plus-btn')),
    inputWrap: box(q('.composer-input-wrap')),
    sendBtn: box(q('.send-btn, .mic-btn')),
    overflow: {
      body: overflow(document.body),
      app: overflow(q('.app')),
      chatListScroll: overflow(q('.chat-list-scroll')),
      messagesScroll: overflow(q('.messages-scroll')),
    },
  }
})()

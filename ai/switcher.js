(() => {
  const picker = document.querySelector('.reader-picker')
  const brand = picker.querySelector('summary')
  const other = picker.querySelector('a[data-reader]')
  const current = picker.dataset.book
  const key = id => 'ai:position:' + id

  // Remember only the chapter and section when switching within this tab.
  // Never use a stored string as a URL, and keep both books usable without storage.
  function remember() {
    if (location.protocol === 'file:') return
    const section = current === 'chongming'
      ? document.querySelector('#toc .toc-sections a[aria-current]')?.hash.slice(1)
      : document.querySelector('main').dataset.section
    const chapter = location.pathname.split('/').pop()
    try { sessionStorage.setItem(key(current), JSON.stringify({ chapter, section })) } catch {}
  }
  function destination() {
    const id = other.dataset.reader
    let path = '/' + id + '/'
    try {
      const { chapter, section } = JSON.parse(sessionStorage.getItem(key(id)) || '{}')
      if (chapter && chapter === other.dataset.retired) {
        other.href = path
        return
      }
      if (id === 'chongming' && /^[a-z-]+\.html$/.test(chapter)) path += chapter
      if (/^[\w-]+$/.test(section || '')) path += '#' + section
    } catch {}
    other.href = path
  }
  if (location.protocol === 'file:') {
    for (const a of picker.querySelectorAll('[href^="/"]')) a.href = 'https://yweng.dev' + a.getAttribute('href')
  } else {
    destination()
    window.addEventListener('pageshow', destination)
  }
  function closeOutside(event) {
    if (picker.open && !picker.contains(event.target)) picker.open = false
  }
  document.addEventListener('click', closeOutside)
  document.addEventListener('focusin', closeOutside)
  picker.addEventListener('click', e => {
    const link = e.target.closest('a')
    if (!link) return
    if (!link.hasAttribute('aria-current')) remember()
    picker.open = false
  })
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !picker.open) return
    event.preventDefault()
    event.stopImmediatePropagation()
    picker.open = false
    brand.focus({ preventScroll: true })
  }, true)
})()

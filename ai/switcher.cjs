// Both readers are standalone documents, including their navigation.
const fs = require('node:fs')
const path = require('node:path')
const source = name => fs.readFileSync(path.join(__dirname, name), 'utf8').trim()

module.exports = function readerSwitcher(html, current, phoenix, ox) {
  const books = {
    chongming: { name: '重明', logo: phoenix.trim(), topic: '视觉与语言', start: '#first', back: '回到本章开头' },
    shenji: { name: '神机', logo: ox.trim(), topic: '具身智能', start: '#grasp', back: '回到第一章' }
  }
  const rows = Object.entries(books).map(([id, book]) => {
    const active = id === current
    const props = active ? `aria-current="true" href="${book.start}"` : `data-reader="${id}" href="/${id}/"`
    const retired = !active && id === 'chongming' ? ' data-retired="ct-validation.html"' : ''
    return `<a ${props}${retired}>${book.logo}<b>${book.name}</b><span>${active ? book.back : book.topic}</span></a>`
  }).join('\n    ')
  const { name, logo } = books[current]
  const title = current === 'shenji' ? '切换读物 · 神机取意于黄月英的机巧传说' : '切换读物'
  const picker = `<details class="reader-picker" data-book="${current}">
   <summary class="brand" aria-label="${name}，切换读物" title="${title}">${logo}<b>${name}</b></summary>
   <div class="reader-list" role="group" aria-label="AI 科普">
    ${rows}
    <a class="reader-home" href="/ai/">AI 科普首页</a>
   </div>
  </details>`
  if (!html.includes('<!--reader-switch-->')) throw Error('Missing reader switcher')
  return html.replace('<!--reader-switch-->', () => picker)
    .replace('</head>', () => `<style>\n${source('switcher.css')}\n</style>\n</head>`)
    .replace('</body>', () => `<script>\n${source('switcher.js')}\n</script>\n</body>`)
}

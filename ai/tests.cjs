// node ai/tests.cjs uses the built files. Set SITE_ORIGIN to check the deployed site.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '..')
const origin = process.env.SITE_ORIGIN || 'https://reader.test'

async function check(browser, width, blocked = false) {
  const phone = width < 600
  const page = await browser.newPage({
    viewport: { width, height: phone ? 812 : 900 },
    isMobile: phone, hasTouch: phone, locale: 'zh-CN',
    reducedMotion: 'reduce', colorScheme: phone ? 'dark' : 'light'
  })
  const errors = []
  const click = selector => phone ? page.tap(selector) : page.click(selector)
  const visit = url => page.goto(origin + url, { waitUntil: 'domcontentloaded' })
  const expectLocation = path => page.waitForURL(origin + path, { waitUntil: 'domcontentloaded' })
  const layout = async () => {
    const issues = await page.evaluate(() => {
      const boxes = document.querySelectorAll('header, .bar, .brand, .reader-list, .shelf, .ai-readers')
      return [...boxes].filter(el => {
        if (!el.clientWidth) return false
        const box = el.getBoundingClientRect()
        return box.left < -1 || box.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2
      }).map(el => el.className || el.tagName)
    })
    assert.deepEqual(issues, [])
  }
  const openSwitcher = async (book, child) => {
    await click('.brand ' + child)
    await page.waitForSelector('.reader-picker[open] .reader-list')
    assert.equal((await page.textContent('.reader-list [aria-current] b')).trim(), book)
    await layout()
  }
  page.on('pageerror', err => errors.push(err.message))
  page.setDefaultTimeout(process.env.SITE_ORIGIN ? 20000 : 6500)
  try {
    if (!process.env.SITE_ORIGIN) await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      const file = path.join(root, url.pathname.replace(/\/$/, '/index.html'))
      return file.startsWith(root + path.sep) && fs.existsSync(file) ? route.fulfill({path:file}) : route.abort()
    })
    if (blocked) await page.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {get() { throw new Error('blocked') }})
    })
    await visit('/')
    assert.equal(await page.locator('.project-card[href="./chongming/"],.project-card[href="./shenji/"]').count(), 0)
    assert.equal(await page.locator('.project-card[href="./ai/"]').count(), 1)
    await layout()
    await click('.project-card[href="./ai/"]')
    await expectLocation('/ai/')
    await page.waitForFunction(() => [...document.querySelectorAll('.book img')].filter(i => i.naturalWidth).length === 2)
    await layout()
    await click('.book[href="/chongming/"]')
    await expectLocation('/chongming/')
    await page.waitForSelector('body[data-ready="1"]')
    await click('#contents')
    await openSwitcher('重明', 'svg')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.reader-picker[open]').count(), 0)
    assert(await page.locator('.brand').evaluate(el => document.activeElement === el))
    assert.equal(await page.isVisible('#toc'), !phone)
    await visit('/chongming/training-data.html#learn')
    await page.waitForSelector('body[data-ready="1"]')
    await page.waitForSelector('#toc a[aria-current][href="#learn"]', {state:'attached'})
    await openSwitcher('重明', 'b')
    await click('.reader-list a[data-reader="shenji"]')
    await expectLocation('/shenji/')
    await page.waitForSelector('#demo')
    await click('#operators')
    await page.fill('#drawer input[type="search"]','轨迹叠画')
    await click('.opitem .opLesson')
    await expectLocation('/shenji/#overlay')
    await openSwitcher('神机', 'svg')
    await click('.reader-list a[data-reader="chongming"]')
    await expectLocation(blocked ? '/chongming/' : '/chongming/training-data.html#learn')
    await page.waitForSelector('body[data-ready="1"]')
    if (!blocked) await page.waitForSelector('#toc a[aria-current][href="#learn"]', {state:'attached'})
    await page.focus('.brand')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.reader-list')
    await click('.reader-list a[data-reader="shenji"]')
    await expectLocation(blocked ? '/shenji/' : '/shenji/#overlay')
    await page.waitForSelector(blocked ? '#demo' : '#overlay')
    await openSwitcher('神机', 'b')
    await click('header #theme')
    assert.equal(await page.locator('.reader-picker[open]').count(), 0)
    await openSwitcher('神机', 'svg')
    await click('.reader-home')
    await expectLocation('/ai/')
    await click('.book[href="/shenji/"]')
    await expectLocation('/shenji/')
    await page.waitForFunction(() => document.querySelector('#grasp img')?.naturalWidth)
    await click('#contents')
    await click('.tocEntry a[href="#practice"]')
    await expectLocation('/shenji/#practice')
    await page.waitForFunction(() => document.querySelector('#practice img')?.naturalWidth === 640)
    assert.equal(await page.locator('#auditList li').count(), 5)
    const detection = new URL(await page.getAttribute('#case-success .labAside a','href'))
    assert.equal(detection.href, 'https://yweng.dev/chongming/detection.html#hide')
    await visit(detection.pathname + detection.hash)
    await page.waitForSelector('body[data-ready="1"]')
    const evidence = new URL(await page.getAttribute('#hide a[href*="case-success"]','href'))
    assert.equal(evidence.href, 'https://yweng.dev/shenji/#case-success')
    await visit(evidence.pathname + evidence.hash)
    await page.waitForSelector('#case-success [data-k="view"]')
    await click('#case-success [data-k="choice"][data-v="2"]')
    assert.match(await page.innerText('#case-success .judgement'), /判断正确/)
    if (!blocked) {
      await page.evaluate(() => sessionStorage.setItem('ai:position:chongming', JSON.stringify({chapter:'ct-validation.html', section:'counts'})))
      await page.reload()
      await openSwitcher('神机', 'b')
      await click('.reader-list a[data-reader="chongming"]')
      await expectLocation('/chongming/')
      await page.waitForSelector('body[data-ready="1"]')
    }
    assert.deepEqual(errors, [])
    console.log('PASS', origin, width, blocked ? 'without session storage' : 'both reading positions')
  } catch (err) {
    console.error('At', width, page.url(), await page.locator('.reader-list a').evaluateAll(links => links.map(a => a.href)), errors)
    throw err
  } finally {
    await page.close()
  }
}

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' })
  try {
    await check(browser, 1280)
    await check(browser, 390)
    await check(browser, 320, true)
  } finally {
    await browser.close()
  }
})().catch(err => { console.error(err); process.exitCode = 1 })

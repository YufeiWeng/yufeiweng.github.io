// node tests/navigation.cjs  (Playwright and Chromium)
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const base=path.resolve(__dirname,'..'),site='https://reader.test/chongming/'
const pages=fs.readdirSync(base).filter(name=>name.endsWith('.html'))
const ready=p=>p.waitForSelector('body[data-ready="1"]')
const frame=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
async function check(p,open){
 const toggle=p.locator('#contents')
 assert.equal(await toggle.getAttribute('aria-expanded'),String(open))
 assert.equal(await toggle.getAttribute('aria-label'),open?'收起目录':'展开目录')
 assert.equal(await p.isVisible('#toc'),open)
 assert.equal(await p.locator('#toc [aria-current="location"]').count(),1)
 const issues=await p.evaluate(open=>{
  const box=sel=>document.querySelector(sel).getBoundingClientRect()
  const problems=[...document.querySelectorAll('header,.bar,#contents,.brand,.series,#location,#book,#toc,.menu-title,.book-heading,.chapter-link,#toc a,main,section,footer')]
   .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.tagName)
  if(document.documentElement.scrollWidth>innerWidth)problems.push('viewport')
  if(box('#contents').right>box('.brand').left)problems.push('switch')
  const docked=innerWidth>=1200
  if(document.querySelector('main').inert!==(open&&!docked))problems.push('inert')
  if(open){
   const toc=box('#toc')
   if(toc.left!==0||toc.top!==box('header').bottom||toc.bottom!==innerHeight)problems.push('panel')
   if(docked&&toc.right>=box('main').left)problems.push('overlap')
   if(!docked&&toc.right>innerWidth-44)problems.push('backdrop')
  }
  return problems
 },open)
 assert.deepEqual(issues,[],p.url()+' at '+p.viewportSize().width)
}
async function bookOrder(p,name){
 const slug=['plate.html','average.html'].includes(name)?'index.html':name
 const expected=['index','edges','convolution','features','cnn','detection','segmentation',
  'language','embedding','attention','pretraining','instruction','clip','multimodal','grounding',
  'training-data','overfitting','evaluation','generalization','augmentation','transfer','deployment','confidence','abstention','ood','gradcam','adversarial','bias','ocr','vlm','ct','ct-doctor','ct-reference','ct-split']
 assert.equal(await p.textContent('#book'),'全书 28 章')
 assert.deepEqual(await p.locator('.group-caption').allTextContents(),['视觉入门','语言入门','图文入门','视觉实验','可信 AI','专题选读','医学影像'])
 assert.deepEqual(await p.locator('.book-group').evaluateAll(groups=>groups.map(g=>g.querySelectorAll('.chapter-link').length)),[7,5,3,8,5,2,4])
 assert.deepEqual(await p.locator('.chapter-link').evaluateAll(rows=>rows.map(r=>r.getAttribute('href'))),
  expected.map(s=>s+'.html'===slug?null:s+'.html'),name)
 assert.deepEqual(await p.locator('.chapter-link span').allTextContents(),Array.from({length:28},(_,i)=>String(i+1).padStart(2,'0')))
 assert.equal(await p.textContent('.current-chapter small'),'在读')
}
async function checkPosition(p){
 const {top,bottom,first,last,start,end}=await p.evaluate(()=>{
  const list=document.querySelector('#toc')
  const {top,bottom}=list.querySelector('.current-chapter').getBoundingClientRect()
  return {top,bottom,first:list.querySelector('.book-heading').getBoundingClientRect().bottom,
   last:list.getBoundingClientRect().bottom,start:list.scrollTop<=1,
   end:list.scrollHeight-list.clientHeight-list.scrollTop<=1}
 })
 assert(top>=first-1&&bottom<=last+1,'current chapter clipped on '+p.url())
 const delta=(top+bottom-first-last)/2
 assert(Math.abs(delta)<=1||(delta<0&&start)||(delta>0&&end),'current chapter off center on '+p.url())
}
async function bookControls(p,mobile){
 const size=p.viewportSize()
 const tap=s=>mobile?p.tap(s):p.click(s)
 if(mobile){
  await p.setViewportSize({width:390,height:844})
  for(const name of ['index','multimodal','overfitting','ct-doctor','ct-reference','ct-split']){
   await p.goto(site+name+'.html')
   await ready(p)
   await tap('#book')
   await checkPosition(p)
   await p.locator('#toc').evaluate(el=>el.scrollTop=0)
   await tap('#book');await tap('#book')
   await checkPosition(p)
  }
 }
 await p.goto(site+'attention.html')
 await ready(p)
 await p.evaluate(()=>localStorage.removeItem('chongming:reading'))
 await tap('#book')
 assert(await p.isHidden('#resume'))
 for(const width of mobile?[320,375,390,451,661,781,1199,1200,1440,320]:[1200,1366,1200]){
  await p.setViewportSize({width,height:760});await frame(p)
  await check(p,true)
  await checkPosition(p)
  assert.equal(await p.getAttribute('#book','aria-expanded'),'true')
  assert(await p.isHidden('.toc-sections'))
  assert((await p.locator('.current-chapter').boundingBox()).height<=45,'wrapped title at '+width)
 }
 await tap('#to-section')
 assert.equal(await p.getAttribute('#book','aria-expanded'),'false')
 assert.equal(await p.evaluate(()=>document.activeElement.hash),'#first')
 await tap('#book')
 await p.keyboard.press('Tab')
 assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('href')),'index.html')
 await p.keyboard.press('Escape')
 await check(p,false)
 assert.equal(await p.evaluate(()=>document.activeElement.id),'book')
 await tap('#book');await tap('#book')
 await check(p,false)
 await tap('#book');await tap('#toc [href="ocr.html"]')
 await ready(p)
 assert.equal(p.url(),site+'ocr.html')
 await p.setViewportSize(size)
}
async function readingPosition(p,mobile){
 const tap=s=>mobile?p.tap(s):p.click(s)
 const open=async name=>{await p.goto(site+name);await ready(p);await frame(p)}
 const saved=()=>p.evaluate(()=>localStorage.getItem('chongming:reading'))
 const target='attention.html#heads'
 await open('attention.html?from=wx#heads')
 assert.equal(await saved(),target)
 await open('index.html')
 await p.reload();await ready(p)
 await p.waitForTimeout(850)
 assert.equal(await saved(),target,'opening the home page erased the bookmark')
 await tap('#book')
 await check(p,true);await checkPosition(p)
 assert.equal(await p.getAttribute('#resume','href'),target)
 assert.equal(await p.textContent('#resume strong'),'10 · Transformer 与注意力')
 assert.equal(await p.textContent('#resume small'),'04　同一句话的多组连线')
 await p.keyboard.press('Tab')
 assert.equal(await p.evaluate(()=>document.activeElement.id),'resume')
 if(mobile)await tap('#resume')
 else await p.keyboard.press('Enter')
 await p.waitForURL(site+target);await ready(p);await frame(p)
 assert.equal(await p.getAttribute('#toc [aria-current]','href'),'#heads')
 assert.equal(await p.textContent('#menu-count'),'04 / 05')
 await p.locator('#mixing').evaluate(e=>e.scrollIntoView())
 await p.waitForFunction(()=>localStorage.getItem('chongming:reading')==='attention.html#mixing')
 await open('attention.html')
 await tap('#book');await tap('#resume')
 await p.waitForURL(site+'attention.html#mixing');await frame(p)
 assert.equal(await p.getAttribute('#toc [aria-current]','href'),'#mixing')
 await open('ct-doctor.html#merge')
 assert.equal(await saved(),'ct-doctor.html#merge')
 await open('overfitting.html')
 await tap('#book')
 await checkPosition(p)
 assert.equal(await p.textContent('#resume strong'),'选读 · AI 怎么找肺结节')
 assert.equal(await p.textContent('#resume small'),'04　候选框怎样去重')
 await tap('#resume')
 await p.waitForURL(site+'ct-doctor.html#merge');await ready(p);await frame(p)
 assert.equal(await p.getAttribute('#toc [aria-current]','href'),'#merge')
 await open('index.html')
 for(const invalid of ['ct-validation.html#counts','attention.html#missing','//outside.test/attention.html#heads','index.html#first#extra','__proto__']){
  await p.evaluate(v=>localStorage.setItem('chongming:reading',v),invalid)
  await tap('#book');await checkPosition(p)
  assert(await p.isHidden('#resume'))
  await tap('#book')
 }
 await p.evaluate(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}}))
 await tap('#book');await checkPosition(p)
 assert(await p.isHidden('#resume'))
 await tap('#to-section');await tap('#toc a[href="#second"]');await frame(p)
 assert.equal(await p.getAttribute('#toc [aria-current]','href'),'#second')
}
async function pixelAnchor(p,mobile){
 const size=p.viewportSize()
 const tap=s=>mobile?p.tap(s):p.click(s)
 for(const viewport of mobile?[{width:390,height:844}]:[size,{width:1600,height:1100}]){
  await p.setViewportSize(viewport)
  await p.goto(site+'index.html')
  await ready(p)
  for(const [hash,count] of [['#second','02'],['#first','01'],['#second','02'],['#color','03']]){
   await tap('#contents')
   await tap('#toc [href="'+hash+'"]')
   await p.waitForURL(site+'index.html'+hash)
   await frame(p)
   assert.equal(await p.getAttribute('#toc [aria-current]','href'),hash)
   assert.equal(await p.textContent('#menu-count'),count+' / 08')
   if(hash==='#second'){
    assert((await p.locator('#zoom').boundingBox()).y<viewport.height)
    // Use the sticky button in place. Locator actions can auto-scroll back to the top.
    const {x,y}=await p.locator('#contents').boundingBox()
    const reopen=()=>mobile?p.touchscreen.tap(x+15,y+16):p.mouse.click(x+15,y+16)
    await reopen();await frame(p)
    assert(await p.isVisible('#toc [href="#second"][aria-current]'))
    assert.equal(await p.textContent('#menu-count'),'02 / 08')
    await reopen()
   }
  }
  await p.goto(site+'index.html?from=wx#second')
  await ready(p);await frame(p)
  assert.equal(await p.getAttribute('#toc [aria-current]','href'),'#second')
  await p.evaluate(()=>document.querySelector('#gray').scrollIntoView())
  await frame(p)
  assert.equal(await p.getAttribute('#toc [aria-current]','href'),'#gray')
 }
 await p.setViewportSize(size)
}
async function themes(p){
 const open=async file=>{await p.goto(site+file+'.html');await ready(p)}
 const theme=()=>p.getAttribute('html','data-theme')
 await p.emulateMedia({colorScheme:'dark'})
 await open('index')
 assert.equal(await theme(),'dark')
 await p.click('#theme')
 await p.click('#contents');await p.click('#toc a[href="edges.html"]')
 await ready(p)
 assert.equal(await theme(),'light')
 await p.click('#theme')
 await p.emulateMedia({colorScheme:'light'})
 await open('attention')
 assert.equal(await theme(),'dark')
 await p.reload();await ready(p)
 assert.equal(await theme(),'dark')
 await p.click('#theme')
 await p.goBack();await ready(p)
 assert.equal(await theme(),'light')
 await p.evaluate(()=>localStorage.removeItem('chongming:theme'))
 // A restricted WebView can deny all storage access. Switching still works on this page.
 await p.evaluate(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}}))
 await p.click('#theme')
 assert.equal(await theme(),'dark')
}
async function desktop(p){
 const directory=await p.locator('#reading-map').evaluate(e=>JSON.parse(e.textContent))
 assert.equal(Object.keys(directory).length,34)
 assert.equal(Object.values(directory).reduce((n,[,sections])=>n+sections.length,0),179)
 for(const name of pages){
  await p.goto(site+name)
  await ready(p)
  await check(p,false)
  await p.click('#contents')
  await check(p,true)
  await bookOrder(p,name)
  assert.equal(await p.locator('a[href*="ct-validation.html"]').count(),0,name)
  const file=['average.html','plate.html'].includes(name)?'index.html':name
  assert.equal(await p.getAttribute('#reading-map','data-page'),file)
  assert.deepEqual(await p.locator('#reading-map').evaluate(e=>JSON.parse(e.textContent)),directory)
  assert.deepEqual(await p.locator('.toc-sections a').evaluateAll(links=>links.map(a=>[a.hash.slice(1),a.textContent])),directory[file][1])
  const missing=await p.locator('#toc a').evaluateAll((links,pages)=>links.map(a=>a.getAttribute('href'))
   .filter(h=>h.startsWith('#')?!document.getElementById(h.slice(1)):!pages.includes(h.split('#')[0])),pages)
  assert.deepEqual(missing,[],name)
  await p.keyboard.press('Escape')
  await check(p,false)
  assert.equal(await p.evaluate(()=>document.activeElement.id),'contents')
  await p.click('#book')
  await checkPosition(p)
  await p.keyboard.press('Escape')
 }
 await p.goto(site+'cnn.html')
 await ready(p)
 await p.keyboard.press('Tab')
 await p.keyboard.press('Enter')
 await check(p,true)
 await p.keyboard.press('Tab')
 assert.equal(await p.evaluate(()=>document.activeElement.hash),'#first')
 await p.click('[data-ink=free]')
 await check(p,true)
 assert(await p.isVisible('#ink-tools'))
 await p.click('#theme')
 await check(p,true)
 assert.equal(await p.getAttribute('html','data-theme'),'dark')
 await p.click('#contents')
 await p.locator('#cover').evaluate(e=>e.scrollIntoView())
 await frame(p)
 const y=async()=>Math.round((await p.locator('#cover').boundingBox()).y)
 const before=await y()
 for(const open of [true,false]){
  // Click the sticky button in place, without Playwright scrolling the page first.
  const {x,y:top}=await p.locator('#contents').boundingBox()
  await p.mouse.click(x+15,top+16)
  await frame(p)
  await check(p,open)
  assert(Math.abs(await y()-before)<=1,'lost the reading position')
  assert.equal(await p.getAttribute('#toc [aria-current]','href'),'#cover')
 }
}
async function phone(p){
 await p.goto(site+'cnn.html?from=wx#cover')
 await ready(p)
 await p.waitForSelector('#toc [href="#cover"][aria-current]',{state:'attached'})
 await p.touchscreen.tap(36,25)
 await check(p,true)
 const active=await p.locator('#toc [aria-current]').boundingBox()
 assert(active.y+active.height<=p.viewportSize().height)
 const before=await p.evaluate(()=>scrollY)
 await p.mouse.move(310,200)
 await p.mouse.wheel(0,500)
 await frame(p)
 assert.equal(await p.evaluate(()=>scrollY),before)
 await p.touchscreen.tap(310,200)
 await check(p,false)
 assert.equal(await p.evaluate(()=>scrollY),before)
 await p.touchscreen.tap(36,25)
 await p.tap('#toc a[href="#mnist"]')
 await p.waitForSelector('#toc [href="#mnist"][aria-current]',{state:'attached'})
 await check(p,false)
 assert.equal(new URL(p.url()).hash,'#mnist')
 await p.touchscreen.tap(36,25)
 for(const width of [390,768,1199,1200,1280,1440,390]){
  await p.setViewportSize({width,height:760})
  await frame(p)
  await check(p,true)
 }
 await p.tap('#toc a[href="attention.html"]')
 await ready(p)
 assert.equal(p.url(),site+'attention.html')
 await p.tap('#contents')
 await check(p,true)
 await p.tap('#contents')
 await check(p,false)
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']})
 try{
  for(const mobile of [false,true]){
   const p=await b.newPage({isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',viewport:mobile?{width:320,height:480}:{width:1200,height:800}})
   const errors=[]
   p.setDefaultTimeout(7500)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/*',r=>{
    const file=path.basename(new URL(r.request().url()).pathname)
    return pages.includes(file)?r.fulfill({path:path.join(base,file),contentType:'text/html;charset=utf-8'}):r.abort()
   })
   await pixelAnchor(p,mobile)
   await themes(p)
   await bookControls(p,mobile)
   await (mobile?phone:desktop)(p)
   await readingPosition(p,mobile)
   await p.close()
   assert.deepEqual(errors,[])
  }
  console.log('PASS left navigation on '+pages.length+' pages, keyboard, touch, independent scrolling, resizing, anchors and cross-chapter links')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

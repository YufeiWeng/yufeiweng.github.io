// node tests/trust.cjs [chapter slugs]. All inference and images must work offline.
const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require('playwright')
const tests={
 async abstention({p,click,get,range,layout}){
  const totals=require('../media/confidence.json').second
  await click('[data-gate="99"]')
  assert.match(await get('gate-note'),/95.3%.*请人/)
  await click('[data-gate="90"]')
  assert.match(await get('gate-note'),/7 号口/)
  for(const [i,n] of [0,70,90,99].entries()){
   await click('[data-cut="'+n+'"]')
   const g=totals[0].slice(i),ok=g.reduce((s,b)=>s+b.correct,0),auto=g.reduce((s,b)=>s+b.n,0)
   assert.deepEqual(await p.locator('#amounts b').evaluateAll(els=>els.map(e=>+e.textContent.replace(/,/g,''))),[ok,5000-auto,auto-ok])
   assert((await get('cover')).includes(auto.toLocaleString('en-US')))
  }
  for(const [n,re] of [[99,/587/],[90,/404/]]){
   assert(await p.isHidden('#limit-take'));await click('#limit-ask [value="'+n+'"]')
   assert.match(await get('limit-note'),re);await layout()
   await click('#limit-retry')
  }
  for(const i of [2,3,4,1,0]){
   await range('offset',i)
   const {n,correct}=totals[i][3]
   assert.deepEqual(await p.locator('#station-bars b').evaluateAll(els=>els.map(el=>parseInt(el.textContent.replace(',','')))),[5000-n,n-correct])
  }
  await click('[data-offset="3"]')
  assert.match(await get('offset-note'),/405 件/);assert(await p.isVisible('#station-take'))
 },
}
const site='https://reader.test/chongming/'
async function run(b,slug,width){
 const touch=width<=780,errors=[]
 const p=await b.newPage({viewport:{width,height:width<360?595:876},hasTouch:touch,isMobile:touch,
  locale:'zh-CN',reducedMotion:width===390?'no-preference':'reduce',colorScheme:width===320?'dark':'light'})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(8000)
 await p.route('**/*',r=>{
  if(!r.request().isNavigationRequest()||!r.request().url().startsWith(site)){errors.push(r.request().url());return r.abort()}
  return r.fulfill({path:path.resolve(__dirname,'..',path.basename(new URL(r.request().url()).pathname)),contentType:'text/html; charset=utf-8'})
 })
 const get=id=>p.locator('#'+id).textContent()
 const click=sel=>touch?p.tap(sel):p.click(sel)
 const range=(id,value)=>p.fill('#'+id,String(value))
 const layout=async()=>{
  const issues=await p.evaluate(()=>Array.from(document.querySelectorAll('html,main,.spread,.lead,.lab,.lab div,.caption,button,.slider,.chapter-end,.take,footer'))
   .filter(el=>el.clientWidth&&(el.scrollWidth>el.clientWidth+2||el.getBoundingClientRect().right>innerWidth+1||
   (el.closest('main')&&el.matches('button')&&el.getBoundingClientRect().height<44)))
   .map(el=>el.id||el.className||el.tagName))
  assert.deepEqual(issues,[],slug+' at '+width)
  assert.deepEqual(errors,[])
 }
 try{
  await p.goto(site+slug+'.html?from=wx#first')
  await p.waitForSelector('body[data-ready="1"]')
  assert.equal(await p.locator('main section').count(),4)
  await layout()
  if(process.env.SHOTS&&[390,1280].includes(width))await p.screenshot({path:process.env.SHOTS+'/'+slug+'-'+width+'.png',fullPage:true})
  await tests[slug]({p,click,get,range,layout,touch,width})
  await layout()
  await click('.credit a[href="#sources"]')
  assert(await p.isVisible('#sources[open]'))
  await click('#theme');await layout()
  if([390,1280].includes(width)){
   const hashes=await p.locator('.toc-sections a').evaluateAll(a=>a.map(x=>x.hash))
   assert.equal(hashes.length,4)
   for(const hash of hashes){
    await p.goto(site+slug+'.html'+hash)
    await p.waitForSelector('#toc [aria-current][href="'+hash+'"]',{state:'attached'})
   }
  }
  console.log('PASS',slug,width)
 }catch(e){console.error(slug,width,errors);throw e}
 finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']})
 const only=process.argv.slice(2)
 try{for(const name of only.length?only:Object.keys(tests)){
  for(const w of [320,390,1280,781,375,768,820,1440])await run(b,name,w)
 }}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

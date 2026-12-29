// Run from the built, stand-alone lessons. A URL may point to a local preview.
const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require('playwright')
const site=process.env.STUDIES_URL||'https://reader.test/chongming/'
async function reference({p,tap,txt,set,layout}){
 for(const [id,n] of [[1,3],[2,2],[3,2],[4,2],['all',3]]){
  await tap('[data-observer="'+id+'"]')
  assert.equal(await p.locator('#markers rect').count(),2)
  assert.equal(await p.locator('#markers .ring').count(),n)
  assert.deepEqual(await p.locator('#markers g').evaluateAll(rows=>rows.map(r=>!!r.querySelector('.ring'))),
   [true,id!==3,![2,4].includes(id)])
 }
 assert.deepEqual(await p.locator('#markers text:nth-last-child(1)').allTextContents(),['4 人','3 人','2 人'])
 assert(await p.isHidden('#rules'))
 assert(await p.isHidden('#rule-take'))
 assert.match(await txt('detection-rate'),/2 \/ 2 ＝ 100%/)
 for(const guess of ['same','lower']){
  await tap('[data-guess="'+guess+'"]')
  assert.equal(await p.isHidden('#predict'),true)
  assert.match(await txt('score-note'),guess==='same'?/降低/:/猜对/)
  for(const [n,ratio,verdict] of [[2,'2 / 3 ≈ 66.7%','漏检'],[4,'1 / 1 ＝ 100%','不计'],[2,'2 / 3 ≈ 66.7%','漏检'],[3,'2 / 2 ＝ 100%','不计']]){
   if(!await p.isVisible('[data-min="'+n+'"][aria-pressed=true]'))await tap('[data-min="'+n+'"]')
   assert((await txt('detection-rate')).endsWith(ratio))
   assert.deepEqual(await p.locator('#vote-table tr td:last-child').allTextContents(),['检出',n===4?'不计':'检出',verdict])
   if(n===2)assert.match(await txt('score-note'),/找到了甲和乙，漏掉了丙/)
   await layout()
  }
  await tap('#retry')
  assert(await p.isHidden('#rule-take'))
 }
 const counts=['2,290','1,602','1,186','777']
 for(const n of [1,2,4,3]){
  await set('quorum',n)
  assert.equal(await p.textContent('.meter.hot b'),counts[n-1]+' 处')
  assert((await txt('paper-note')).includes(counts[n-1]))
 }
 await tap('#luna summary')
 assert(await p.locator('#luna details[open]').isVisible())
}
async function split({p,tap,txt,layout}){
 assert(await p.isHidden('#origins'))
 assert(await p.isHidden('#leak-take'))
 await tap('[data-answer=yes]')
 assert.match(await txt('pair-note'),/不够/)
 await tap('#again')
 assert(await p.isHidden('#origins'))
 await tap('[data-answer=no]')
 assert.match(await txt('pair-note'),/正确/)
 const training=await p.innerHTML('#train-film'),seen=new Set([training])
 for(const source of ['near','later','other']){
  await tap('[data-source='+source+']')
  assert((await txt('test-tag')).startsWith(source==='other'?'乙':'甲'))
  assert.equal(await p.innerHTML('#train-film'),training)
  seen.add(await p.innerHTML('#test-film'))
 }
 assert.equal(seen.size,4)
 for(const [unit,n,names] of [['slice',6,'甲乙丙丁戊己'],['scan',3,'乙丁'],['person',2,''],['slice',6,'甲乙丙丁戊己']]){
  await tap('[data-unit='+unit+']')
  const rows=await p.locator('#assignments tr').evaluateAll(rs=>rs.map(r=>Array.from(r.cells,x=>x.textContent)))
  assert.equal(rows.length,6)
  const data=rows.map(r=>r.slice(1))
  assert.equal(data.filter(r=>r.includes('测试')).length,n)
  assert.deepEqual(['训练','调参','测试'].map(g=>data.flat().filter(x=>x===g).length),[8,8,8])
  const overlap=data.flatMap((r,i)=>r.includes('测试')&&new Set(r).size>1?[rows[i][0]]:[]).join('')
  assert.equal(overlap,names)
  assert.equal((await p.locator('.shared th').allTextContents()).join(''),names)
  assert.deepEqual((await txt('overlap-count')).match(/\d+/g).map(Number),[n,names.length])
  if(unit!=='slice')assert(data.every(([a,b,c,d])=>a===b&&c===d))
  if(unit==='person')assert(data.every(r=>new Set(r).size===1))
  await layout()
 }
 for(const [i,dest] of [2,0,1].entries()){
  for(const g of [0,1,2].filter(j=>j!==dest)){
   await tap('[data-bin="'+g+'"]')
   assert((await txt('sort-progress')).includes(i+' / 3'))
   assert.match(await txt('sort-note'),/跨组/)
  }
  await tap('[data-bin="'+dest+'"]')
  assert.equal(await p.locator('.bucket.done').count(),i+1)
  await layout()
 }
 assert(await p.isVisible('#sorted'))
 assert.match(await txt('sorted'),/戊和己的影像只用于测试/)
 assert.deepEqual(await p.locator('.chapter-end a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['ct-reference.html','#first'])
 assert(await p.isHidden('#choices'))
 await tap('#restart')
 assert(await p.isHidden('#sorted'))
 assert.equal(await p.locator('.bucket.done').count(),0)
 assert((await txt('sort-progress')).includes('0 / 3'))
}
const labs={reference,split}
async function run(b,width){
 const mobile=width<=780,errors=[]
 const p=await b.newPage({viewport:{width,height:width===320?568:844},isMobile:mobile,hasTouch:mobile,locale:'zh-CN',
  colorScheme:width===320?'dark':'light',reducedMotion:width===390?'no-preference':'reduce'})
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>{
  const u=r.request().url()
  if(!u.startsWith(site)||!r.request().isNavigationRequest()){errors.push(u);return r.abort()}
  if(process.env.STUDIES_URL)return r.continue()
  return r.fulfill({path:path.resolve(__dirname,'..',path.basename(new URL(u).pathname)),contentType:'text/html; charset=utf-8'})
 })
 const tap=sel=>mobile?p.tap(sel):p.click(sel)
 const txt=id=>p.textContent('#'+id)
 const set=(id,value)=>p.fill('#'+id,String(value))
 const ready=()=>p.waitForSelector('body[data-ready="1"]')
 const layout=async()=>{
  const issues=await p.evaluate(()=>[...document.querySelectorAll('html,header,.bar,main,section,.lab,.study-heading,.actions,.slider,button,.related-lab,.chapter-end,footer')]
   .filter(el=>el.clientWidth&&(el.scrollWidth>el.clientWidth+2||el.getBoundingClientRect().right>innerWidth+1||
    (el.closest('main')&&el.matches('button,.related-lab')&&el.getBoundingClientRect().height<44)))
   .map(el=>el.id||el.className||el.tagName))
  assert.deepEqual(await p.locator('section').evaluateAll(sections=>sections.filter(s=>getComputedStyle(s).backgroundColor!=='rgba(0, 0, 0, 0)').map(s=>s.id)),[])
  assert.deepEqual(issues,[],p.url()+' width '+width)
 }
 try{
  for(const [name,test] of Object.entries(labs)){
   const address=site+'ct-'+name+'.html'
   await p.goto(address+'?from=wx#first');await ready();await layout()
   await test({p,tap,txt,set,layout})
   await tap('.credit a[href="#sources"]')
   assert.equal(await p.locator('#sources').evaluate(s=>s.open),true)
   await layout()
   await tap('#theme');await layout()
   if([320,390,1280].includes(width)){
    const links=await p.locator('a.related-lab,.chapter-end a').evaluateAll(els=>els.map(e=>e.getAttribute('href')))
    for(const to of links){
     await p.goto(address);await ready()
     await tap('a[href="'+to+'"]:is(.related-lab,.chapter-end a)')
     await p.waitForURL(new URL(to,address).href);await ready()
     await p.waitForSelector('#toc [aria-current][href="'+(new URL(to,address).hash||'#first')+'"]',{state:'attached'})
    }
   }
   assert.deepEqual(errors,[])
   console.log('PASS',name,width)
  }
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']})
 try{for(const width of [320,390,781,1280,375,768,820,1440])await run(b,width)}
 finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

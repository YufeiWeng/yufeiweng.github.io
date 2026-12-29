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
 async ood({p,click,get,layout,touch,width}){
  assert(await p.isHidden('#guess-answer'))
  for(const pick of ['stop','digit']){
   await click('#guess-ask [value='+pick+']')
   assert.match(await get('guess-note'),/读成了 8.*99.9%/)
   await click('#guess-retry')
  }
  for(const [key,digit] of [['arrow',3],['plus',1],['heart',5],['star',8]]){
   await click('[data-shape='+key+']')
   assert.equal(await p.textContent('#top b'),String(digit))
   assert.equal(await p.textContent('#roster .hot'),String(digit))
  }
  for(const [cut,stop,pass] of [[70,0,3],[90,1,2],[99,1,1]]){
   await click('[data-cut="'+cut+'"]')
   assert.deepEqual((await get('miss-note')).match(/\d+/g).map(Number),[stop,pass])
   assert.equal(await p.locator('#cards .stop').count(),stop+4-pass)
  }
  await click('[data-pen=triangle]');assert(await p.isVisible('#draw-result b'))
  await click('[data-pen=undo]');assert.match(await get('draw-result'),/等你/)
  await click('[data-pen=cross]');await click('[data-pen=clear]')
  await p.locator('#pad').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  const r=await p.locator('#pad').boundingBox(),x=r.x+r.width/2
  if(touch){
   const cd=await p.context().newCDPSession(p)
   for(const [type,t] of [['touchStart',.2],['touchMove',.5],['touchMove',.7],['touchEnd',0]]){
    await cd.send('Input.dispatchTouchEvent',{type,touchPoints:t?[{x,y:r.y+t*r.height}]:[]})
   }
   await cd.detach()
  }else{
   await p.mouse.move(x,r.y+r.height*.2);await p.mouse.down()
   await p.mouse.move(x,r.y+r.height*.7,{steps:5});await p.mouse.up()
  }
  await p.waitForSelector('#draw-result b')
  await layout();await click('[data-pen=clear]')
  assert(await p.isHidden('#draw-result b'))
  if(width===1280){
   const pts=[[24,50],[160,198],[18,190]].map(([x,y])=>[r.x+x*r.width/224,r.y+y*r.height/224])
   await p.mouse.move(...pts[0]);await p.mouse.down()
   await p.mouse.move(...pts[1]);await p.mouse.move(...pts[2]);await p.mouse.up()
   assert.match(await get('draw-result'),/＜90%/)
   assert.match(await get('pad-note'),/拦下/)
  }
 },
 async gradcam({p,click,get,range,layout,width,touch}){
  assert.equal(await p.locator('#first .lead a').getAttribute('href'),'cnn.html#layers')
  const data=require('../media/gradcam.json')
  assert.deepEqual(data.maps.map(m=>m.peak),[165,166,165])
  assert.equal(data.scores.length,49)
  assert.equal(data.original,32.212)
  for(const opt of [0,1,2]){
   await click('#spot-ask [value="'+opt+'"]')
   assert.match(await get('spot-note'),opt===2?/猜中/:/靠下/)
   for(const v of [0,100]){
    await range('mix',v);assert.equal(await get('mix-val'),v+'%')
   }
   await click('#spot-retry');assert(await p.isHidden('#spot-answer'))
  }
  await click('[data-smooth=on]')
  assert.match(await get('grid-note'),/169/)
  await click('[data-smooth=off]')
  const values=new Set()
  for(const m of [2,0,1]){
   await click('[data-category="'+m+'"]')
   assert.deepEqual(await p.locator('#units div').allTextContents(),data.maps[m].channels.map(c=>'第 '+c.number+' 张'))
   values.add(await p.locator('#combined').evaluate(c=>c.toDataURL()))
   await layout()
  }
  assert.equal(values.size,3)
  assert(await p.isHidden('#mask-take'))
  for(const index of [47,37,8]){
   await click('[data-patch="'+index+'"]')
   assert.equal(await p.locator('#impact b').nth(1).textContent(),data.scores[index].toFixed(3))
  }
  assert(await p.isVisible('#mask-take'))
  const box=p.locator('#occlude')
  await box.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
  const r=await box.boundingBox()
  if(width===1280){
   for(let i=0;i<49;i++){
    await p.mouse.click(r.x+(data.starts[i%7]+24)*r.width/224,r.y+(data.starts[Math.floor(i/7)]+24)*r.height/224)
    assert.equal(await p.locator('#impact b').nth(1).textContent(),data.scores[i].toFixed(3))
   }
  }else{
   const pt={x:r.width*.9,y:r.height*.9}
   if(touch)await box.tap({position:pt});else await box.click({position:pt})
  }
  await box.press('ArrowLeft')
  assert.match(await get('mask-note'),/第 7 行 · 第 6 列/)
  assert.equal(await p.locator('#impact b').last().textContent(),'-1.603')
 },
 async adversarial({p,click,get,range,layout,width}){
  const {maximum,samples}=require('../media/adversarial.json')
  const {runs}=samples[0]
  if(width===1280){
   const observed=await p.evaluate(()=>{
    const model=digitModel(records.shift.weights),{samples,maximum}=records.adversarial
    return samples.map(s=>s.runs.map(r=>{
     const img=atob(s.pixels),delta=atob(r.changes)
     return r.top.map((_,i)=>{
      const result=model(Float32Array.from(img,(ch,j)=>(ch.charCodeAt(0)+(delta.charCodeAt(j)-maximum)*i/maximum)/255))
      return [result.rank[0],result.scores[s.label]]
     })
    }))
   })
   for(const [i,s] of samples.entries()){
    const ordered=s.runs.map(r=>Buffer.from(r.changes,'base64').sort())
    assert.deepEqual(ordered[0],ordered[1])
    for(const [k,r] of s.runs.entries())for(const [j,index] of r.top.entries()){
     assert.equal(observed[i][k][j][0],index)
     assert(Math.abs(observed[i][k][j][1]-r.scores[j])<.001)
    }
   }
  }
  for(const v of ['no','yes']){
   assert(await p.isHidden('#equal-answer'))
   await click('#equal-ask [value="'+v+'"]')
   assert.deepEqual(await p.locator('#answers b').allTextContents(),['7','1'])
   await layout();await click('#equal-retry')
  }
  const diff=[...Buffer.from(runs[0].changes,'base64')].map(v=>v-maximum)
  for(const v of [0,5,6,8,16]){
   await range('strength',v)
   const expected=v?[diff.filter(n=>n>0).length,diff.filter(n=>n<0).length,diff.filter(n=>!n).length]:[0,0,784]
   assert.deepEqual((await p.locator('#counts b').allTextContents()).map(Number),expected)
   assert((await get('delta-note')).includes(String(runs[0].top[v])))
   await range('amount',v)
   assert.deepEqual(await p.locator('#shuffle .digits b').allTextContents(),runs.map(r=>'读成 '+r.top[v]))
   assert.deepEqual(await p.locator('#probabilities b').allTextContents(),runs.map(r=>r.scores[v].toFixed(1)+'%'))
  }
  await click('#crossing')
  assert.equal(await p.inputValue('#amount'),'6')
  await click('#clear')
  assert.equal(await p.inputValue('#amount'),'0')
  for(const [i,s] of samples.entries()){
   await click('[data-sample="'+i+'"]')
   assert.deepEqual(await p.locator('.steps span').allTextContents(),s.runs.flatMap(r=>r.top.map(String)))
   assert.equal(await p.locator('#random-trail .miss').count(),i===3?4:0)
  }
  assert.match(await get('repeat-note'),/13 级/)
 },
 async bias({p,click,get,layout}){
  const {sample,metrics}=require('../media/bias.json')
  assert.equal(sample.label,7)
  assert.equal(sample.data,require('../media/shift.json').samples[0].data)
  const faint=Buffer.from(sample.faded,'base64')
  for(const [i,n] of Buffer.from(sample.data,'base64').entries()){
   assert(Math.abs(faint[i]-n*.35)<.50001)
  }
  for(const value of ['both','one','none']){
   assert(await p.isHidden('#route-answer'))
   await click('#route-ask [value="'+value+'"]')
   assert.deepEqual(await p.locator('#destinations div').allTextContents(),['99.8%自动分拣','86.6%交给人看'])
   assert.equal((await get('route-note')).includes('猜中了'),value==='one')
   await layout();await click('#route-retry')
  }
  for(const [key,counts] of [[0,[9614,9584]],[1,[1189,7516]],[0,[9614,9584]]]){
   await click('[data-metric="'+key+'"]')
   assert.equal(await p.isVisible('#group-take'),key===1)
   assert.deepEqual(await p.locator('#breakdown .track i').evaluateAll(els=>els.map(e=>parseFloat(e.style.width))),counts.map(n=>n/100))
  }
  for(const [i,groups] of metrics.entries()){
   await click('[data-lesson="'+i+'"]')
   assert.equal(await p.locator('#exercise i.light').count(),i*10)
   assert.deepEqual(await p.locator('#workload .track i').evaluateAll(els=>els.map(e=>parseFloat(e.style.width))),groups.map(g=>g.totals[2][0]/100))
   assert.match(await get('practice-note'),i?/2,325.*4,002/:/6,327/)
   await click('[data-training="'+i+'"]')
   for(const cut of [3,2,1,0]){
    await click('[data-threshold="'+cut+'"]')
    const td=await p.locator('#balance td').allTextContents()
    assert.deepEqual(td.map(v=>Number(v.replace(/,/g,''))),groups.flatMap(g=>g.totals[cut]))
    const note=await get('trade-note')
    if(cut===0)assert.match(note,/都不用复核/)
    else if(i===0){
     const [count,mistakes]=groups[1].totals[cut]
     assert(note.includes(count.toLocaleString('en-US'))&&note.includes((10000-count).toLocaleString('en-US')))
     assert(note.includes(mistakes?'分错了 '+mistakes+' 张':'全读对了'))
    }else{
     const [before,errors]=metrics[0][1].totals[cut]
     const [after,changed]=groups[1].totals[cut]
     assert(note.includes('少复核 '+(before-after).toLocaleString('en-US')))
     assert(note.includes('从 '+errors+' 张增加到 '+changed+' 张'))
    }
    await layout()
   }
  }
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

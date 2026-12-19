// node tests/ct-doctor.cjs  (Playwright and Chromium)
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {chromium}=require('playwright')
const file=name=>path.resolve(__dirname,'..',name)
const read=name=>fs.readFileSync(file(name))
const widths=[320,360,375,390,414,430,451,480,525,768,781,820,990,1280,1440]
const data=read('media/ct-doctor.dat'),trace=JSON.parse(read('media/ct-doctor.json'))
const site='https://reader.test/chongming/'
const ready=p=>p.waitForSelector('body[data-ready="1"]')
const input=(p,id,v)=>p.locator(id).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},v)

function audit(){
 assert.equal(data.length,3*(400*320+23*80*80*2))
 assert.equal(createHash('sha256').update(data).digest('hex'),'adfd9c083741bae2fc43479597c5e4ce2aa232da1d3cd8b865210a951a965580')
 const html=read('ct-doctor.html').toString()
 assert(html.includes(data.toString('base64'))&&html.includes('const trace='+read('media/ct-doctor.json').toString().trim()+'\n'))
 assert(!/LIDC-IDRI-\d|1\.3\.6\.1\.|\/workspace|\.mhd\b|\.dcm\b|\.npy\b/i.test(html))
 assert.deepEqual(trace.kept,[0,10,24])
 assert.equal(trace.candidates.length,38)
 assert.deepEqual(trace.grids,[[112,92,32],[56,46,16],[28,23,8]])
 for(const [i,[x,y,z0,z]] of trace.views.entries()){
  const start=i*(128000+23*12800)
  for(let j=0;j<6400;j++){
   const hu=data.readInt16LE(start+128000+(z-z0)*12800+j*2)
   const pixel=Math.max(0,Math.min(255,Math.round(255*(hu+1350)/1499)))
   assert.equal(data[start+(y+Math.floor(j/80))*400+x+j%80],pixel)
  }
 }
}

async function layout(p){
 const broken=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,
  ...[...document.querySelectorAll('main,button,section,article,details,summary,p,h1,h2,h3,figcaption,a,figure,.bar,.editions,.tally,.kicker,.lead,.slider,#toc,footer')]
    .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.outerHTML.slice(0,66))])
 assert.deepEqual(broken,[0])
}
async function checkRound(p,n){
 const groups=await p.locator('#clusters .box-count').evaluateAll(grids=>grids.map(grid=>[
  grid.querySelectorAll('i').length,
  grid.querySelectorAll('.saved').length,
  grid.querySelectorAll('.crossed').length
 ]))
 assert.deepEqual(groups,[18,12,8].map((size,i)=>i<n?[size,1,size-1]:[size,0,0]))
 assert.equal(await p.isDisabled('#prev-round'),n===0)
 assert.equal(await p.isDisabled('#step'),n===3)
 if(n)assert((await p.textContent('#nms-note')).includes(trace.candidates[trace.kept[n-1]].score.toFixed(3)))
}
async function chapter(browser){
 const p=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(5500)
 try{
  await p.setContent(read('ct-doctor.html').toString());await ready(p)
  const txt=s=>p.textContent(s)
  assert.equal(await p.locator('[aria-current="page"]').getAttribute('href'),'ct-doctor.html')
  assert.equal(await p.locator('#toc a[href^="#"]').count(),6)
  assert.equal(await txt('#anchors'),'1,128,288')
  assert.match(await txt('#distance'),/0.59、47.24、47.71/)
  for(const [i,[,,z0,z]] of trace.views.entries()){
   await p.tap('[data-site="'+i+'"]')
   assert.equal(await p.inputValue('#layer'),String(z+1))
   assert.match(await txt('#fixed-layer'),new RegExp('第 '+(z+1)+' 层'))
   await p.tap('[data-overlay="box"]')
   await p.tap('[data-overlay="check"]')
   assert.equal(await p.inputValue('#layer'),String(i?z+1:41))
   assert.match(await txt('#finding'),i?/没有匹配/:/青点/)
   await p.press('#layer','Home');assert(await p.isDisabled('#previous'))
   await p.tap('#next');assert.equal(await p.inputValue('#layer'),String(z0+2))
   await p.tap('#previous');assert.equal(await p.inputValue('#layer'),String(z0+1))
   await p.press('#layer','End');assert(await p.isDisabled('#next'))
   // Inspect rendered colors in all 69 patch frames, including the 3-D box ends.
   const layers=await p.evaluate(()=>{
    const result=[]
    for(let j=+$('layer').min;j<=+$('layer').max;j++){
     $('layer').value=j;$('layer').dispatchEvent(new Event('input'))
     const d=ctx('patch').getImageData(0,0,480,480).data
     let dot=false,box=false
     for(let k=0;k<d.length;k+=4){
      if(d[k+1]>d[k]+50&&d[k+2]>d[k]+50)dot=true
      if(d[k]>d[k+2]+55&&d[k+1]>d[k+2]+55)box=true
     }
     result.push([j,box,dot])
    }
    return result
   })
   const b=trace.candidates[trace.kept[i]].box
   assert.deepEqual(layers,Array.from({length:23},(_,n)=>[z0+n+1,z0+n>=b[2]&&z0+n<=b[5],i===0&&z0+n===40]))
   await p.tap('[data-overlay="none"]')
  }
  for(const [cut,n,count] of [[-650,2742,37],[-500,2451,23],[-300,2261,19],[0,1677,17],[100,216,39]]){
   await input(p,'#cut',cut)
   assert.deepEqual([+(await txt('#pixels-in')),+(await txt('#regions'))],[n,count])
  }
  assert.match(await txt('#learn .guide'),/A 附近/)
  for(const [i,s] of ['0.999','0.952','0.944'].entries()){
   await p.tap('[data-seed="'+i+'"]');await p.tap('#regress')
   assert((await txt('#regression')).includes(s))
   assert(await p.isEnabled('#regress'))
  }
  assert.equal(await txt('#clusters'),'A · 18 框B · 12 框C · 8 框')
  await checkRound(p,0)
  for(const [n,dropped,left] of [[1,17,20],[2,28,8],[3,35,0]]){
   await p.tap('#step')
   assert.deepEqual([+(await txt('#kept')),+(await txt('#removed')),+(await txt('#pending'))],[n,dropped,left])
   await checkRound(p,n)
   assert.equal(await p.locator('#clusters').evaluate(el=>el.getAnimations({subtree:true}).length),0)
  }
  assert(await p.isDisabled('#step'));await p.tap('#restart');assert.equal(await txt('#pending'),'38')
  await checkRound(p,0)
  for(let i=0;i<3;i++)await p.tap('#step')
  for(const n of [2,1,0]){
   await p.tap('#prev-round')
   await checkRound(p,n)
  }
  for(const [v,n] of [[.02,3],[.05,3],[.06,2],[.75,2],[.76,1],[.99,1],[1,0],[.5,2]]){
   await input(p,'#limit',v)
   assert.equal(((await txt('#visible-boxes')).match(/显示/g)||[]).length,n)
  }
  assert.match(await txt('#review-note'),/C 的分数低于当前门槛/)
  await p.tap('[data-min="0.8"]');assert.equal(await txt('#limit-value'),'0.80')
  await p.evaluate(()=>document.querySelectorAll('details').forEach(e=>e.open=true))
  await p.tap('#contents')
  for(const width of widths){
   await p.setViewportSize({width,height:844})
   await layout(p)
  }
  await p.tap('#theme');assert.equal(await p.locator('html').getAttribute('data-theme'),'dark')
  await layout(p)
  assert.deepEqual(errors,[])
  console.log('PASS CT doctor edition offline, 69 layers, 3-D overlays, thresholds, NMS, '+widths.length+' widths')
 }finally{await p.close()}
}
async function checkTopicReturn(p){
 await p.click('.chapter-end a[href="#first"]')
 await p.waitForURL('**#first')
 const [header,topics]=await Promise.all(['header','.editions'].map(s=>p.locator(s).boundingBox()))
 assert(topics.y>=header.y+header.height,'The fixed header obscures the CT topics')
}
async function links(browser){
 const p=await browser.newPage({viewport:{width:1280,height:820},locale:'zh-CN'})
 const errors=[]
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>{
  const req=r.request()
  if(!req.isNavigationRequest()||!req.url().startsWith(site)){errors.push(req.url());return r.abort()}
  return r.fulfill({path:file(path.basename(new URL(req.url()).pathname)),contentType:'text/html; charset=utf-8'})
 })
 try{
  await p.goto(site+'ct.html');await ready(p)
  await checkTopicReturn(p)
  await p.click('.editions a[href="ct-doctor.html"]');await ready(p)
  assert.equal(p.url(),site+'ct-doctor.html')
  await checkTopicReturn(p)
  await p.click('#regress')
  await p.click('[data-seed="2"]')
  await p.click('#regress')
  await p.waitForFunction(()=>$('regression').textContent.includes('0.944'))
  for(const id of ['first','density','learn','merge','review','models','sources']){
   await p.goto(site+'ct-doctor.html?from=wx#'+id);await ready(p)
   const {y}=await p.locator('#'+id).boundingBox()
   assert(y>=0&&y<150,id+' top '+y)
   if(id==='merge'){
    const motion=await p.evaluate(()=>{
     $('step').click()
     const running=$('clusters').getAnimations({subtree:true}).length
     $('prev-round').click()
     return [running,$('clusters').getAnimations({subtree:true}).length]
    })
    assert(motion[0]>0&&motion[1]===0)
    await checkRound(p,0)
   }
  }
  assert(await p.locator('#sources').evaluate(e=>e.open))
  await p.click('#contents');await p.click('#toc a[href="ct.html"]');await ready(p)
  assert.equal(p.url(),site+'ct.html')
  assert.equal(await p.locator('.editions a[aria-current]').getAttribute('href'),'ct.html')
  assert.deepEqual(errors,[])
  console.log('PASS cross-edition links, motion, interruption, desktop deep links and credits')
 }finally{await p.close()}
}
;(async()=>{
 audit()
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{await chapter(b);await links(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

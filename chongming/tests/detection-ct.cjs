// node tests/detection-ct.cjs   (requires Playwright and Chromium)
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const widths=[320,360,375,390,414,430,451,480,525,768,781,820,990,1280,1440]
const site='https://reader.test/chongming/'
const file=name=>path.join(root,name)
const ready=p=>p.waitForSelector('body[data-ready="1"]')
const input=(p,id,value)=>p.locator(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},value)
async function layout(p){
 const bad=await p.evaluate(()=>[
  document.documentElement.scrollWidth-innerWidth,
  ...[...document.querySelectorAll('.bar,#toc,button,.lab,.kicker,.lead,section,figcaption,.slider,summary,footer,.tally,.apart,h1,h2,h3,p')]
   .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2)
   .map(e=>e.id||e.outerHTML.slice(0,70))])
 assert.deepEqual(bad,[0])
}
async function detection(p,click){
 const txt=s=>p.textContent(s)
 for(const [cut,n] of [[85,3],[88,2],[90,1],[94,0]]){
  if(cut===94)await input(p,'#threshold',cut)
  else await click('[data-cut="'+cut+'"]')
  assert((await txt('#found')).startsWith('留下 '+n+' 个框'))
 }
 assert.deepEqual(await p.evaluate(()=>steps.map(s=>[s.kept.length,s.rest.length,s.removed.length])),[[0,30,0],[1,19,10],[2,10,8],[3,0,9]])
 await p.press('#draw-box','ArrowRight');assert.match(await txt('#corner'),/140, 193/)
 await p.press('#draw-box','Shift+ArrowDown');assert.match(await txt('#dimensions'),/422/)
 await click('#compare-box');assert.match(await txt('#drawing-note'),/%/)
 await click('#reset-box');assert.equal(await txt('#corner'),'左上角 (132, 193)')
 const draw=await p.locator('#draw-box').boundingBox()
 const x=draw.x+draw.width*560/1536,y=draw.y+draw.height*607/1024
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+4,y+18,{steps:3});await p.mouse.up()
 assert.notEqual(await txt('#dimensions'),'宽 428 × 高 414 像素')
 for(const [i,n] of [[0,10],[1,11],[2,9]]){
  await click('[data-cat="'+i+'"]')
  assert.equal(await p.inputValue('#proposal-step'),'0')
  await click('#proposal-play');assert.equal(await p.inputValue('#proposal-step'),String(n))
  assert((await txt('#proposal-note')).includes(n+' 个候选框'))
  await click('#proposal-play');assert.equal(await p.inputValue('#proposal-step'),'0')
 }
 for(let i=0;i<=5;i++){
  await input(p,'#offset',i)
  const shared=Math.max(0,4-i)*4
  assert.equal(await txt('#shared'),shared+' 格')
  assert.equal(await txt('#union'),32-shared+' 格')
 }
 for(const n of [11,20,30]){
  await click('#nms-next')
  assert.equal(+(await txt('#dropped')) + +(await txt('#kept')),n)
  assert.equal(+(await txt('#pending')),30-n)
 }
 await click('#nms-back');assert.equal(await txt('#kept'),'2')
 await click('#nms-next');await click('#nms-next');assert.equal(await txt('#pending'),'30')
 await click('[data-hide="22"]');assert.match(await txt('#kitten-score'),/73.8 分/)
 await click('[data-hide="23"]');assert.match(await txt('#kitten-score'),/49.9 分/)
 await click('[data-hide="0"]');assert.match(await txt('#kitten-score'),/89.6 分/)
}
async function ct(p,click){
 const txt=s=>p.textContent(s)
 assert.equal(await txt('#hu'),'-866 HU')
 for(const [key,gray] of [['soft','0'],['bone','0'],['lung','82']]){
  await click('[data-window="'+key+'"]')
  assert.equal(await txt('#luma'),gray);assert.equal(await txt('#hu'),'-866 HU')
 }
 await click('#scan');await p.press('#scan','ArrowRight')
 assert.match(await p.getAttribute('#scan','aria-label'),/第 16[01] 行，第 20[12] 列/)
 await click('#ct-home');assert.equal(await txt('#hu'),'-866 HU')
 assert.deepEqual(await p.locator('#chips b').allTextContents(),['灰度 0','灰度 128','灰度 255'])
 await click('[data-sample="real"]')
 await input(p,'#level',-300);await input(p,'#width',800)
 assert.equal(await txt('#black-edge'),'-700 HU 及以下为黑')
 assert.equal(await txt('#white-edge'),'99 HU 及以上为白')
 await click('[data-preset="lung"]')
 assert(await p.evaluate(()=>$('scan').toDataURL()===$('manual-scan').toDataURL()))
 await click('#to-center');assert.equal(await txt('#slice-number'),'12 / 23 层')
 assert(await p.isVisible('#nodule-mark'))
 // Independent LUNA16 center in the 96 x 96 crop, relative to pixel centers.
 const marker=await p.locator('#nodule-mark').boundingBox()
 const crop=await p.locator('#detail').boundingBox()
 const markX=(marker.x+marker.width/2-crop.x)/crop.width*96-.5
 const markY=(marker.y+marker.height/2-crop.y)/crop.height*96-.5
 assert(Math.abs(markX-47.758)<.03&&Math.abs(markY-48.498)<.03,
  'annotation center in crop '+[markX,markY])
 await click('#next-plane');assert(!await p.isVisible('#nodule-mark'))
 assert.match(await txt('#plane-note'),/白影的大小/)
 await click('#prev-plane');assert(await p.isVisible('#nodule-mark'))
 await click('#to-center');assert(!await p.isVisible('#nodule-mark'))
 assert.equal(await txt('#plane-play'),'到末层')
 await click('#plane-play');assert.equal(await p.inputValue('#plane'),'22')
 assert.equal(await txt('#plane-play'),'回首层')
 assert.match(await txt('#plane-note'),/^距第 12 层 11 毫米。.*出现或消失/)
 await click('#plane-play');assert.equal(await p.inputValue('#plane'),'0')
 assert.match(await txt('#plane-note'),/^距第 12 层 11 毫米。.*出现或消失/)
 assert.match(await txt('#alerts .credit'),/分数不代表恶性概率/)
 await click('#truth')
 for(const [cut,counts] of [[80,[1,0,1]],[60,[1,1,1]],[40,[2,1,0]],[100,[0,0,2]]]){
  await input(p,'#alert-cut',cut)
  if(cut===80)assert.match(await txt('#alerts-note'),/图中左下方.*图中右上方/)
  if(cut===60)assert.match(await txt('#alerts-note'),/图中右上方/)
  assert.deepEqual(await p.locator('#alerts .tally b').allTextContents(),counts.map(String))
 }
 await click('.credit a[href="#sources"]')
 assert(await p.locator('#sources').evaluate(e=>e.open))
}
async function checkSliceView(p){
 // Project the 2D section onto each original CT and check the visible 3D cut.
 const stats=await p.evaluate(()=>{
  const views=[]
  for(let i=0;i<23;i++){
   $('plane').value=i;$('plane').dispatchEvent(new Event('input'))
   const n=$('crosscut').width,data=ctx('crosscut').getImageData(0,0,n,n).data
   let area=0,bright=0
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(data[4*(y*n+x)+3]>=128){
    const sample=v=>Math.round(48+((v+.5)/n-.5)*20/.78125)
    area++
    if(scans.stack[i].crop[sample(y)*96+sample(x)]>=-325)bright++
   }
   const {width,height}=$('volume'),image=ctx('volume').getImageData(0,0,width,height).data
   let face=0,cy=0
   for(let k=0;k<image.length;k+=4){
    if(image[k]>245&&image[k+1]>150&&image[k+2]<125&&image[k+3]>245){
     face++;cy+=Math.floor(k/4/width)
    }
   }
   views.push({area,bright,face,y:cy/face,hit:$('no-cut').hidden,label:$('crosscut').getAttribute('aria-label')})
  }
  return views
 })
 for(const [i,s] of stats.entries()){
  assert(s.label.startsWith('第 '+(i+1)+' 层'))
  assert.equal(s.hit,s.area>0)
  assert.equal(s.hit,i>=4&&i<=20)
  if(!s.hit)continue
  assert(s.bright/s.area>.94,'section matches corresponding bright CT area, layer '+(i+1))
  assert(s.face>100&&Math.abs(s.y-(180-(i-11)*10.8))<27,'moving plane, layer '+(i+1))
 }
 assert(stats[11].area>stats[5].area*2&&stats[11].area>stats[19].area*2)
 await input(p,'#plane',21)
 assert.match(await p.textContent('#plane-note'),/未必在同一层出现或消失/)
 await input(p,'#plane',11)
 const snapshot=()=>p.evaluate(()=>['volume','crosscut','detail'].map(s=>$(s).toDataURL()))
 const initial=await snapshot()
 await p.press('#volume','ArrowRight')
 await p.evaluate(()=>new Promise(requestAnimationFrame))
 const turned=await snapshot()
 assert(turned[0]!==initial[0]&&turned[1]===initial[1]&&turned[2]===initial[2])
 assert.equal(await p.inputValue('#plane'),'11')
}
async function checkPixels(p){
 // Recompute all displayed values independently with the DICOM window endpoints.
 assert.deepEqual(await p.evaluate(()=>{
  let bad=0
  function compare(id,sample,c,w){
   const g=ctx(id),data=g.getImageData(0,0,g.canvas.width,g.canvas.height).data
   const lo=c-w/2,hi=c+w/2-1
   sample.forEach((v,i)=>{
    const value=v<=lo?0:v>=hi?255:Math.round(255*(v-lo)/(hi-lo))
    if(data[4*i]!==value||data[4*i+1]!==value||data[4*i+2]!==value||data[4*i+3]!==255)bad++
   })
  }
  for(let i=0;i<23;i++){
   $('plane').value=i;$('plane').dispatchEvent(new Event('input'))
   compare('overview',scans.stack[i].full,-600,1500)
   compare('detail',scans.stack[i].crop,-600,1500)
  }
  for(const key of ['lung','soft','bone']){
   document.querySelector('[data-window="'+key+'"]').click()
   compare('scan',scans.main,...windows[key])
  }
  const a=scans.stack[11]
  for(let y=0;y<96;y++)for(let x=0;x<96;x++)
   if(a.crop[96*y+x]!==scans.main[(75+y)*400+96+x])bad++
  for(let y=0;y<160;y++)for(let x=0;x<200;x++)
   if(a.full[200*y+x]!==scans.main[800*y+2*x])bad++
  return [bad,a.crop[48*96+48]]
 }),[0,48])
}
async function chapter(b,name){
 const p=await b.newPage({viewport:{width:390,height:844},locale:'zh-CN',hasTouch:true,isMobile:true,reducedMotion:'reduce',offline:true})
 const errors=[]
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(5000)
 try{
  await p.setContent(fs.readFileSync(file(name+'.html'),'utf8'));await ready(p)
  const click=s=>p.tap(s)
  if(name==='ct'){await ct(p,click);await checkPixels(p);await checkSliceView(p)}
  else await detection(p,click)
  await p.evaluate(()=>{document.querySelectorAll('details').forEach(e=>e.open=true)})
  await click('#contents')
  for(const width of widths){
   await p.setViewportSize({width,height:844});await layout(p)
  }
  await click('#theme');await layout(p)
  assert.deepEqual(errors,[])
  console.log('PASS',name,'offline interaction, '+widths.length+' widths')
 }finally{await p.close()}
}
async function navigation(b){
 const p=await b.newPage({viewport:{width:390,height:844},locale:'zh-CN',hasTouch:true,isMobile:true})
 const errors=[]
 p.setDefaultTimeout(6500)
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',r=>{
  const req=r.request()
  if(!req.isNavigationRequest()||!req.url().startsWith(site)){errors.push(req.url());return r.abort()}
  return r.fulfill({path:file(new URL(req.url()).pathname.split('/').pop()),contentType:'text/html; charset=utf-8'})
 })
 try{
  await p.goto(site+'cnn.html#cover');await ready(p)
  await p.tap('.chapter-end [href="detection.html"]');await p.waitForURL(site+'detection.html');await ready(p)
  await p.tap('#proposal-play');await p.waitForFunction(()=>+$('proposal-step').value>0)
  await p.tap('#proposal-play')
  const pos=await p.inputValue('#proposal-step')
  await p.waitForTimeout(780);assert.equal(await p.inputValue('#proposal-step'),pos)
  await p.tap('#cover-play');await p.waitForFunction(()=>$('cover').value==='36')
  await p.tap('.bridge a');await p.waitForURL(site+'ct.html');await ready(p)
  await p.tap('[data-window="soft"]');await p.waitForFunction(()=>$('luma').textContent==='0')
  await p.tap('#to-center')
  assert.equal(await p.textContent('#plane-play'),'播放')
  await p.press('#plane','Home')
  await p.tap('#plane-play');await p.waitForFunction(()=>+$('plane').value>0)
  await p.press('#plane','End');await p.waitForTimeout(430)
  assert.equal(await p.inputValue('#plane'),'22')
  await p.tap('#plane-play');await p.waitForFunction(()=>+$('plane').value<22)
  await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>$('plane-play').textContent!=='暂停')
  assert.equal(await p.textContent('#plane-play'),'到末层')
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.waitForFunction(()=>$('plane-play').textContent==='播放')
  for(const [file,list] of [['ct',['window','slices','alerts','sources']],['detection',['box','candidates','overlap','nms','hide']]]){
   for(const id of list){
    await p.goto(site+file+'.html?from=wx#'+id);await ready(p)
    const {y}=await p.locator('#'+id).boundingBox()
    assert(y>=0&&y<146,id+' at y='+y)
   }
  }
  assert.deepEqual(errors,[]);console.log('PASS chapters, anchors, pause, replay and reduced motion')
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{await chapter(b,'detection');await chapter(b,'ct');await navigation(b)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const base=path.join(__dirname,'..')
const html=fs.readFileSync(path.join(base,'features.html'),'utf8')
const widths=[320,360,375,390,414,430,451,525,768,781,820,990,1280,1440]
const wait=p=>p.waitForSelector('body[data-ready="1"]')
function watch(p,offline=true){
 const errors=[]
 p.setDefaultTimeout(6500)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
 if(offline)p.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(r.url())})
 return errors
}
async function layout(p){
 const report=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,
  ...[...document.querySelectorAll('section,.lead,.actions,button,figcaption,.slider,.panel,h1,h2,h3,.chapter-end,p,nav,.board-tools,#toc,.bar,.brand,.modes')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className||e.outerHTML.slice(0,40))])
 assert.deepEqual(report,[0])
}
async function verifyData(p){
 // Independently read the embedded image. Expand left and right from every
 // qualifying cell rather than reusing the implementation's segment loop.
 const stats=await p.evaluate(()=>{
  const {width:w,height:h}=source
  const pixels=source.getContext('2d').getImageData(0,0,w,h).data
  const gray=(x,y)=>{
   const p=(y*w+x)*4
   return Math.round(.299*pixels[p]+.587*pixels[p+1]+.114*pixels[p+2])
  }
  const on=(x,y)=>x>=0&&x<w&&y>0&&y<h-1&&gray(x,y)-gray(x,y-1)>=15&&gray(x,y)-gray(x,y+1)>=15
  const edge=(x,y)=>Math.abs(4*gray(x,y)-gray(x-1,y)-gray(x+1,y)-gray(x,y-1)-gray(x,y+1))
  let hits=0,wrong=0
  const counts=Array(12).fill(0)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let length=0
   if(on(x,y)){
    hits++
    let lo=x,hi=x
    while(on(lo-1,y))lo--
    while(on(hi+1,y))hi++
    length=hi-lo+1
    if(lo===x)for(let n=0;n<Math.min(12,length);n++)counts[n]++
   }
   if(length!==lines.lengths[y*w+x])wrong++
  }
  return {edges:[edge(134,169),edge(102,227)],hits,counts,wrong}
 })
 assert.deepEqual(stats,{edges:[81,81],hits:1183,counts:[786,230,81,23,14,10,8,7,4,2,2,2],wrong:0})
 const check=await p.evaluate(()=>{
  // Include diagonal coordinates and a row-break that a 1-D scan would bridge.
  const w=13,h=11,points=[[1,1],[0,1],[1,0],[1,-1]]
  return points.map(([dx,dy])=>{
   const data=new Uint8Array(w*h)
   for(let i=-3;i<=3;i++)data[(5+i*dy)*w+6+i*dx]=15
   const found=runsOf({data,w,h},dx,dy)
   data[5*w+6]=14
   const separate=runsOf({data,w,h},dx,dy)
   return [found.runs.map(r=>r.size),separate.runs.map(r=>r.size)]
  }).concat([runsOf({w:3,h:4,data:Uint8Array.from([0,0,0,0,0,30,30,0,0,0,0,0])},1,0).runs.map(r=>r.size)])
 })
 assert.deepEqual(check,[...Array(4).fill([[7],[3,3]]),[1,1]])
}
async function exercise(browser,width){
 const phone=width<=780
 const p=await browser.newPage({viewport:{width,height:width===320?640:850},reducedMotion:'reduce',isMobile:phone,hasTouch:phone,offline:true,colorScheme:[360,781,1440].includes(width)?'dark':'light',locale:'zh-CN'})
 const errors=watch(p),press=id=>phone?p.tap(id):p.click(id)
 const same=async(id,s)=>assert.equal(await p.textContent('#'+id),s,id)
 const range=(id,n)=>p.locator('#'+id).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},n)
 try{
  await p.setContent(html);await wait(p);await p.evaluate(()=>document.fonts.ready)
  await layout(p)
  assert.equal(await p.locator('#toc a[href^="#"]').count(),7)
  assert.equal(await p.locator('.kicker small').count(),7)
  await press('#contents');await layout(p);await press('[href="#first"]')
  await same('edge-a','81');await same('edge-b','81')
  await same('width-out','73 格')
  await same('count','14')
  if(![320,390,768,781,1280,1440].includes(width))return
  if(width===390||width===1280)await verifyData(p)
  const current=await p.getAttribute('html','data-theme')
  await press('#theme');assert.notEqual(await p.getAttribute('html','data-theme'),current)
  await range('width',0);await same('width-out','1 格')
  await press('#zoom-play');await same('width-out','73 格')
  await same('gap-top','163 − 119 = 44 ✓');await same('gap-bottom','163 − 124 = 39 ✓')
  await press('[data-pick=cheek]');await same('gap-bottom','138 − 107 = 31 ✓')
  await press('[data-pick=near]');await same('gap-bottom','119 − 163 = −44 ×')
  await press('#trace-step');await same('length-a','2 格');await same('length-b','3 格')
  await press('#trace-play');await same('length-a','2 格');await same('length-b','9 格')
  await p.press('#row-a','ArrowLeft')
  assert.match(await p.textContent('#trace-note'),/上 134，中 122，下 107/)
  await p.press('#row-b','Enter')
  assert.match(await p.textContent('#trace-note'),/中 163/)
  await press('#trace-step');await same('length-a','1 格')
  await press('[data-map=marks]')
  await press('[data-spot=brow]');assert.match(await p.textContent('#map-note'),/额头的毛也连了 5 格/)
  await press('[data-spot=faint]');assert.match(await p.textContent('#map-note'),/只比下面亮 6/)
  await press('[data-spot=hair]')
  await press('[data-map=source]')
  await range('minimum',10);await same('count','2')
  assert.equal(await p.getAttribute('[data-map=mix]','aria-pressed'),'true')
  assert.match(await p.textContent('#map-note'),/连了 9 格，没到 10 格/)
  await p.press('#map-image','ArrowRight')
  assert.match(await p.getAttribute('#map-image','aria-label'),/第 228 行第 104 列/)
  await range('minimum',1);await same('count','786')
  await same('draw-count','3 段')
  await press('#rotate');assert.match(await p.textContent('#turn-note'),/横着找到 0 格/)
  await press('[data-axis=v]');assert.match(await p.textContent('#turn-note'),/竖着找到 9 格/)
  await press('#rotate');assert.match(await p.textContent('#turn-note'),/竖着找到 0 格/)
  await press('[data-axis=h]');assert.match(await p.textContent('#turn-note'),/横着找到 9 格/)
  await press('#blank');await same('draw-count','0 段')
  await p.locator('#paper').scrollIntoViewIfNeeded()
  const r=await p.locator('#paper').boundingBox()
  const xy=(x,y)=>({x:r.x+r.width*(x+.5)/31,y:r.y+r.height*(y+.5)/17})
  const a=xy(2,4),b=xy(10,4)
  if(phone){
   const touch=await p.context().newCDPSession(p)
   const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints})
   await send('touchStart',[a])
   // Slow to a stop so Chrome doesn't treat this as a fling and suppress the next tap.
   for(const x of [5,8,9.5,10]){
    await p.waitForTimeout(45)
    await send('touchMove',[xy(x,4)])
   }
   await p.waitForTimeout(85)
   await send('touchEnd',[])
  }else{
   await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y);await p.mouse.up()
  }
  await p.waitForFunction(()=>$('draw-count').textContent==='1 段')
  await range('draw-min',10);await same('draw-count','0 段')
  await range('draw-min',9);await same('draw-count','1 段')
  await press('[data-line=h]');await same('draw-count','0 段')
  await press('[data-line=h]');await same('draw-count','1 段')
  await press('[data-tool=erase]');await p.press('#paper','Space');await same('draw-count','0 段')
  await press('#undo');await same('draw-count','1 段')
  await press('#undo');await same('draw-count','0 段')
  await press('#restart');await same('draw-count','3 段')
  await press('[data-line=v]');await press('[data-line=d]')
  assert.equal(await p.locator('[data-line][aria-pressed=true]').count(),3)
  await layout(p)
  const twins=()=>p.evaluate(()=>$('story-a').toDataURL()===$('story-b').toDataURL())
  assert(await twins())
  await press('#story-play');assert(!await twins())
  await same('story-tag-a','甲 · 猫胡须');await same('story-tag-b','乙 · 晾衣绳')
  await press('#story-play');assert(await twins())
  await press('footer summary');await layout(p)
 }finally{await p.close();assert.deepEqual(errors,[])}
}
async function animations(browser){
 const p=await browser.newPage({viewport:{width:1280,height:850},offline:true})
 const errors=watch(p)
 try{
  await p.setContent(html);await wait(p)
  await p.waitForFunction(()=>$('zoom-play').textContent==='暂停'&&+$('width').value>=2)
  await p.click('#zoom-play')
  const n=await p.inputValue('#width');await p.waitForTimeout(220);assert.equal(n,await p.inputValue('#width'))
  await p.press('#width','End')
  await p.click('#trace-play')
  await p.waitForFunction(()=>+$('trace').value>0)
  await p.click('#trace-play')
  const step=await p.inputValue('#trace')
  await p.waitForTimeout(870);assert.equal(step,await p.inputValue('#trace'))
  await p.click('#trace-play')
  await p.waitForFunction(()=>$('trace-play').textContent==='重播',null,{timeout:8400})
  assert.equal(await p.textContent('#length-b'),'9 格')
  await p.click('#story-play')
  await p.waitForFunction(()=>+$('scene-size').value>2)
  await p.press('#scene-size','Home')
  await p.waitForTimeout(100);assert.equal(await p.inputValue('#scene-size'),'0')
  await p.click('#story-play');await p.waitForFunction(()=>$('scene-size').value==='100')
  await p.click('#story-play');assert.equal(await p.inputValue('#scene-size'),'0')
  await p.click('#story-play');await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>$('story-play').textContent!=='暂停')
 }finally{await p.close();assert.deepEqual(errors,[])}
}
async function routes(browser){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const errors=watch(p,false)
 const root='https://reader.test/chongming/'
 try{
  await p.route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.split('/').pop()
   if(!r.request().url().startsWith(root)||!r.request().isNavigationRequest())return r.abort()
   return r.fulfill({path:path.join(base,name),contentType:'text/html;charset=utf-8'})
  })
  await p.goto(root+'convolution.html#clue');await wait(p)
  await p.tap('.chapter-end [href="features.html"]');await p.waitForURL(root+'features.html');await wait(p)
  for(const name of ['across','along','feature-map','turn','draw','context']){
   const url=root+'features.html?from=wx&chapter=4#'+name
   await p.goto(url);await wait(p);assert.equal(p.url(),url)
   const box=await p.locator('#'+name).boundingBox()
   assert(box.y>=0&&box.y<135,name+' anchor at '+box.y)
  }
  await p.tap('#contents');await p.tap('#toc [href="#draw"]')
  await p.tap('#blank');assert.equal(await p.textContent('#draw-count'),'0 段')
  await p.reload();await wait(p);assert.equal(await p.textContent('#draw-count'),'3 段')
  await p.tap('.chapter-end a:first-child');await p.waitForURL(root+'convolution.html#clue');await wait(p)
  for(const chapter of ['index','edges','convolution']){
   await p.goto(root+chapter+'.html');await wait(p)
   await p.tap('#contents');await p.tap('#toc [href="features.html"]')
   await p.waitForURL(root+'features.html');await wait(p)
  }
 }finally{await p.close();assert.deepEqual(errors,[])}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const w of process.env.WIDTHS?process.env.WIDTHS.split(',').map(Number):widths){
   await exercise(b,w);console.log('PASS features',w)
  }
  await routes(b);console.log('PASS chapter links, sharing, drawing reset')
  await animations(b);console.log('PASS motion, pause, seeking, reduced motion')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

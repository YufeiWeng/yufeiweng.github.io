const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {chromium}=require('playwright')
const base=path.join(__dirname,'..')
const html=fs.readFileSync(path.join(base,'convolution.html'),'utf8')
const fixture={name:'private-only.png',mimeType:'image/png',buffer:fs.readFileSync(path.join(base,'media/cat-input.png'))}
const ready=p=>p.waitForSelector('body[data-ready="1"]')
function observe(p,local=true){
 const errors=[]
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(e.message))
 if(local){
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,100))})
 }
 return errors
}
async function layout(p){
 const overflow=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,
  ...[...document.querySelectorAll('h1,h2,button,p,figcaption,section,.lead,.controls,.bar,.slider,nav,#toc,.panel,.math,.stepper')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.className||el.tagName)])
 assert.deepEqual(overflow,[0])
}
async function routes(browser){
 const p=await browser.newPage({reducedMotion:'reduce',viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=observe(p,false)
 const host='https://reader.test/'
 await p.route('**/*',r=>{
  const url=new URL(r.request().url())
  if(url.origin+'/'!==host||r.request().resourceType()!=='document')return r.abort()
  const file=url.pathname.replace(/^\/chongming$/,'/chongming/').replace(/\/$/,'/index.html')
  return r.fulfill({path:path.join(base,'..',file),contentType:'text/html; charset=utf-8'})
 })
 try{
  for(const [suffix,anchor] of [['?from=wx&v=7#gray','#gray'],['#shirts','#shirts'],['index.html#proof','#shirts'],['index.html#plate','#shirts'],['edges.html?from=test#threshold','#threshold'],['plate.html','#shirts'],['average.html','#averages']]){
   const url=host+'chongming/'+suffix
   await p.goto(url)
   await ready(p)
   assert.equal(p.url(),url)
   await p.waitForFunction(sel=>{
    const rect=document.querySelector(sel).getBoundingClientRect()
    return rect.top<innerHeight&&rect.bottom>55
   },anchor)
  }
  // The public host serves the folder index at both spellings of its path.
  await p.goto(host+'chongming?from=wx#ending')
  await p.waitForURL(host+'chongming/?from=wx#ending')
  await ready(p)
  await p.waitForFunction(()=>document.getElementById('ending').getBoundingClientRect().top<innerHeight)
  await p.tap('#ending .read-more')
  await p.waitForURL(host+'chongming/edges.html')
  await ready(p)
  await p.goto(host)
  await p.tap('.project-card[href="./ai/"]')
  await p.waitForURL(host+'ai/')
  for(const [sel,suffix] of [['.book[href="/chongming/"]',''],['#ending .read-more','edges.html'],['.chapter-end [href="convolution.html"]','convolution.html'],['.chapter-end a','edges.html']]){
   await p.tap(sel);await p.waitForURL(host+'chongming/'+suffix);await ready(p)
  }
  await p.goto(host+'chongming/convolution.html#sweep');await ready(p)
  await p.waitForFunction(()=>Math.abs(document.querySelector('#sweep').getBoundingClientRect().top-74)<3)
  await p.goto(host+'chongming/convolution.html?from=moment#lab');await ready(p)
  await p.waitForFunction(()=>document.querySelector('#menu-count').textContent==='07 / 08')
  await p.setInputFiles('#pick',fixture);await p.waitForFunction(()=>document.querySelector('#result').width===112)
  assert.equal(p.url(),host+'chongming/convolution.html?from=moment#lab')
  await p.reload();await ready(p)
  assert.equal(await p.locator('#result').evaluate(el=>el.width),448)
  assert.deepEqual(errors,[])
 }finally{await p.close()}
}
async function gestures(browser){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
 const errors=observe(p)
 const touch=await p.context().newCDPSession(p)
 async function swipe(sel){
  const target=p.locator(sel)
  await target.scrollIntoViewIfNeeded()
  const box=await target.boundingBox()
  const send=(type,t)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:t===null?[]:[{x:box.x+t*box.width,y:box.y+box.height/2}]})
  await send('touchStart',.16)
  // Slow down before lifting. Chromium suppresses the next tap after a fling.
  for(const t of [.19,.25,.37,.54,.67,.75,.79,.80]){
   await p.waitForTimeout(45);await send('touchMove',t)
  }
  await p.waitForTimeout(75)
  await send('touchEnd',null)
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
 }
 try{
  await p.setContent(html);await ready(p)
  await p.waitForFunction(()=>Number($('split').value)<90)
  await p.tap('#intro-play')
  const split=await p.inputValue('#split')
  await p.waitForTimeout(150);assert.equal(await p.inputValue('#split'),split)
  await p.tap('#intro-play');await p.waitForFunction(v=>$('split').value!==v,split)
  await swipe('#split');assert(Number(await p.inputValue('#split'))>=75)
  await swipe('#passes');assert(Number(await p.inputValue('#passes'))>=6)
  await p.tap('#add-nine')
  await p.waitForFunction(()=>$('spot-note').textContent.includes('第 2 格'))
  await p.tap('#add-nine');assert.equal(await p.textContent('#add-nine'),'继续')
  await swipe('#locator')
  assert.match(await p.getAttribute('#locator','aria-label'),/第 359 列/)
  await swipe('#crop');assert.match(await p.textContent('#position'),/第 1[23] 列/)
  await p.locator('#scan-panel').scrollIntoViewIfNeeded()
  await p.tap('#run-film');await p.waitForFunction(()=>+$('cursor').value>1)
  await p.tap('#run-film')
  const cursor=await p.inputValue('#cursor')
  await p.waitForTimeout(500);assert.equal(await p.inputValue('#cursor'),cursor)
  await p.tap('#run-film')
  await swipe('#weight-photo')
  assert.match(await p.textContent('#weight-point'),/第 359 列/)
  await p.tap('#weight-home')
  await swipe('#weight')
  const parts=+await p.inputValue('#weight')
  assert(parts>1&&parts<8)
  assert.equal(await p.textContent('#weight-caption'),'中间 '+parts+' 份 · 灰度 '+Math.round((1048+163*parts)/(8+parts)))
  await p.locator('#sweep').scrollIntoViewIfNeeded()
  await p.tap('#sweep-play')
  await p.waitForFunction(()=>+$('sweep-progress').value<448&&+$('sweep-progress').value>5)
  await p.tap('#sweep-play')
  const frozen=await p.inputValue('#sweep-progress')
  await p.waitForTimeout(180)
  assert.equal(await p.inputValue('#sweep-progress'),frozen)
  await p.tap('#sweep-play')
  await p.waitForFunction(v=>+$('sweep-progress').value>v,+frozen)
  await swipe('#sweep-out')
  assert.equal(await p.textContent('#sweep-play'),'继续')
  assert.match(await p.textContent('#sweep-where'),/第 359 列/)
  await swipe('#sweep-progress')
  assert(+await p.inputValue('#sweep-progress')>96000)
  await p.tap('#sweep-play')
  await p.locator('#kernel').scrollIntoViewIfNeeded()
  await p.waitForFunction(()=>$('sweep-play').textContent==='继续')
  await p.waitForFunction(()=>$('run-film').textContent==='继续')
  await swipe('#number');await p.waitForFunction(()=>$('filter-tag').textContent==='自定义')
  await p.tap('#reveal');await p.waitForFunction(()=>$('b-label').textContent.includes('白胡须'))
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForSelector('#intro-play',{state:'hidden'});assert.deepEqual(errors,[])
 }finally{await p.close()}
}
// Compute the expected response from the unfiltered image, including every border.
async function verifyFilter(p,key,id='result',parts=1){
 const result=await p.evaluate(({key,id,parts})=>{
  const canvas=document.getElementById(id),w=canvas.width,h=canvas.height
  const count=id==='sweep-out'?+document.querySelector('#sweep-progress').value:w*h
  const original=document.createElement('canvas');original.width=w;original.height=h
  const c=original.getContext('2d')
  c.drawImage(source,0,0)
  const raw=c.getImageData(0,0,w,h).data
  const out=canvas.getContext('2d').getImageData(0,0,w,h).data
  const sample=(x,y)=>{
   const i=4*(Math.min(h-1,Math.max(0,y))*w+Math.min(w-1,Math.max(0,x)))
   return Math.round(.299*raw[i]+.587*raw[i+1]+.114*raw[i+2])
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(y*w+x>=count){
    if(out[4*(y*w+x)+3]!==0)return {x,y,reason:'unprocessed pixel already visible'}
    continue
   }
   const middle=sample(x,y),t=sample(x,y-1),b=sample(x,y+1),l=sample(x-1,y),r=sample(x+1,y)
   const difference=(middle-t)+(middle-b)+(middle-l)+(middle-r)
   let v=middle
   if(key==='sharpen')v+=difference
   if(key==='edge')v=Math.abs(difference)
   if(key==='emboss')v=128+2*(sample(x+1,y+1)-sample(x-1,y-1))+r-l+b-t
   if(key==='blur')v=(t+b+l+r+parts*middle+sample(x-1,y-1)+sample(x+1,y-1)+sample(x-1,y+1)+sample(x+1,y+1))/(parts+8)
   v=Math.max(0,Math.min(255,Math.round(v)))
   const i=4*(y*w+x)
   if(v!==out[i]||v!==out[i+1]||v!==out[i+2]||out[i+3]!==255)return {key,x,y,v,actual:out[i]}
  }
  return true
 },{key,id,parts})
 assert.equal(result,true,JSON.stringify(result))
}
async function checkWeightPrecision(p){
 const photo=p.locator('#weight-photo'),slider=p.locator('#weight')
 // Use pixel centers in the full 448 × 288 image. The UI counts from one.
 async function select(x,y){
  await photo.scrollIntoViewIfNeeded()
  const r=await photo.boundingBox()
  await p.mouse.click(r.x+(x+.5)*r.width/448,r.y+(y+.5)*r.height/288)
  assert.equal(await p.textContent('#weight-point'),'第 '+(y+1)+' 行 · 第 '+(x+1)+' 列')
 }
 await select(155,96)
 const expected=['≈ 110.667','= 110.7','≈ 110.727','= 110.75','≈ 110.769','≈ 110.786','= 110.8','≈ 110.813']
 for(const [i,value] of expected.entries()){
  await slider.press(i?'ArrowRight':'Home')
  assert.equal(await p.textContent('#weight-eq'),'(885 + 111 × '+(i+1)+') ÷ '+(9+i)+' '+value)
  assert.match(await p.textContent('#weight-effect'),/四舍五入后都是 111/)
  assert.equal(await p.textContent('#weight-caption'),'中间 '+(i+1)+' 份 · 灰度 111')
  assert.equal(await p.evaluate(()=>ctx('weight-photo').getImageData(155,96,1,1).data[0]),111)
 }
 // At this near-uniform point two decimal places would hide the last step.
 await select(53,20)
 assert.equal(await p.textContent('#weight-mean'),'≈ 71.063')
 await slider.press('ArrowLeft')
 assert.equal(await p.textContent('#weight-mean'),'≈ 71.067')
 // Unlike the previous case, the central value equals the neighbors' mean.
 await select(270,20)
 for(const key of ['Home','End']){
  await slider.press(key)
  assert.equal(await p.textContent('#weight-mean'),'= 71')
  assert.match(await p.textContent('#weight-effect'),/平均值和中间一样/)
 }
 await layout(p)
}
async function exercise(browser,width){
 const phone=width<=780
 const p=await browser.newPage({viewport:{width,height:width===320?640:844},offline:true,hasTouch:phone,isMobile:phone,colorScheme:[360,820,1440].includes(width)?'dark':'light',reducedMotion:'reduce'})
 const errors=observe(p)
 const tap=s=>phone?p.tap(s):p.click(s)
 const text=s=>p.textContent(s)
 const range=(s,v)=>p.locator(s).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},v)
 try{
  await p.setContent(html);await ready(p);await p.evaluate(()=>document.fonts.ready)
  await layout(p)
  assert.equal(await p.locator('section .kicker small').count(),8)
  assert.equal(await p.locator('#toc a[href^="#"]').count(),8)
  assert(await p.isHidden('#intro-play'))
  const theme=await p.getAttribute('html','data-theme')
  await tap('#theme');assert.notEqual(await p.getAttribute('html','data-theme'),theme)
  await tap('#contents');await layout(p)
  await tap('#toc [href="#lab"]')
  await p.waitForFunction(()=>$('menu-count').textContent==='07 / 08')
  assert(await p.isHidden('#toc'))
  if(![320,390,768,820,1280,1440].includes(width))return
  await tap('.brand');await tap('.reader-list [aria-current]');await range('#passes',0)
  assert(await p.evaluate(()=>$('grain').toDataURL()===$('smooth').toDataURL()))
  await range('#passes',1)
  assert(await p.evaluate(()=>{
   const original=ctx('grain').getImageData(101,226,3,3).data
   const filtered=ctx('smooth').getImageData(102,227,1,1).data
   return [0,1,2].every(i=>Math.round(original.filter((_,j)=>j%4===i).reduce((s,v)=>s+v,0)/9)===filtered[i])
  }))
  await tap('#detail');assert.equal(await text('#detail'),'看全图')
  assert.equal(await text('#spot-eq'),'(215 + 80 × 8) ÷ 9 = 95')
  await tap('[data-bright="80"]');assert.equal(await text('#spot-out'),'80')
  await tap('[data-bright="215"]')
  if(width===390){
   for(let i=0;i<9;i++)await tap('#add-nine')
   assert.equal(await text('#spot-eq'),'775 + 80 = 855')
   await tap('#add-nine');assert.equal(await text('#spot-eq'),'855 ÷ 9 = 95')
  }
  const nine=()=>p.locator('#real-nine span').evaluateAll(els=>els.map(el=>+el.textContent))
  assert.deepEqual(await nine(),[118,119,117,163,163,165,128,124,114])
  assert.equal(await text('#real-eq'),'1211 ÷ 9 ≈ 135')
  assert.equal(await text('#sample-before'),'原图 · 灰度 163')
  assert.equal(await text('#sample-caption'),'平滑后 · 灰度 135')
  const exhaustive=width===390||width===1280
  if(exhaustive)await verifyFilter(p,'plain','locator')
  await tap('#sample-view .patch:last-child')
  if(exhaustive)await verifyFilter(p,'blur','locator')
  await tap('#sample-view .field-diff')
  assert.equal(await text('#sample-view .field-mode'),'两图差异')
  assert(await p.evaluate(()=>{const c=ctx('locator').getImageData(102,227,1,1).data;return c[0]>c[1]&&c[1]>c[2]}))
  await tap('#sample-view .patch:first-child')
  await tap('[data-step=right]')
  assert.equal((await nine())[4],165)
  await p.focus('#crop');await p.keyboard.press('ArrowLeft')
  assert.equal((await nine())[4],163)
  await tap('[data-target=eye]');assert.notEqual(await text('#real-eq'),'1211 ÷ 9 ≈ 135')
  await tap('[data-target=coat]');await tap('[data-target=hair]')
  await range('#cursor',18)
  assert.equal(await text('#film-eq'),'1211 ÷ 9 ≈ 135')
  await tap('#backstep');assert.equal(await text('#film-count'),'17 / 35')
  await tap('#nextstep');await tap('#run-film')
  assert.equal(await text('#film-count'),'35 / 35')
  assert.equal(await text('#weight-eq'),'(1048 + 163 × 8) ÷ 16 = 147')
  assert.equal(await text('#weight-caption'),'中间 8 份 · 灰度 147')
  if(exhaustive)await verifyFilter(p,'blur','weight-photo',8)
  await tap('#weight-view .patch:first-child')
  if(exhaustive)await verifyFilter(p,'blur','weight-photo')
  await range('#weight',1)
  assert.equal(await text('#weight-eq'),'(1048 + 163 × 1) ÷ 9 ≈ 134.556')
  assert.match(await text('#weight-effect'),/四舍五入后，灰度是 135/)
  assert.equal(await text('#sweep-value'),'135')
  await tap('#weight-view .field-diff');assert.match(await text('#weight-view figcaption'),/完全相同/)
  await range('#weight',8)
  assert.match(await text('#weight-view figcaption'),/金色/)
  await tap('#weight-view .field-diff')
  await p.focus('#weight-photo');await p.keyboard.press('ArrowRight')
  assert.equal(await text('#weight-point'),'第 228 行 · 第 104 列')
  if(exhaustive)await checkWeightPrecision(p)
  await tap('#weight-home')
  assert.equal(await text('#weight-eq'),'(1048 + 163 × 8) ÷ 16 = 147')
  assert.equal(await text('#sweep-value'),'147')
  if(exhaustive)await verifyFilter(p,'blur','sweep-out',8)
  await tap('#sweep-next')
  assert.equal(await p.inputValue('#sweep-progress'),'101800')
  await tap('#sweep-back')
  assert.equal(await text('#sweep-eq'),'2352 ÷ 16 = 147')
  await tap('[data-sweep=edge]')
  assert.equal(await text('#sweep-value'),'81')
  await tap('#sweep-end');assert.equal(await text('#sweep-percent'),'100%')
  if(exhaustive)await verifyFilter(p,'edge','sweep-out')
  assert.equal(await text('#sweep-value'),'2')
  assert.match(await text('#sweep-note'),/−2 记作 2/)
  await tap('#sweep-play')
  assert.equal(await p.inputValue('#sweep-progress'),'1')
  await tap('#sweep-play')
  assert.equal(await p.inputValue('#sweep-progress'),'449')
  await p.focus('#sweep-in');await p.keyboard.press('ArrowRight')
  assert.equal(await p.inputValue('#sweep-progress'),'450')
  await range('#sweep-progress',448)
  if(exhaustive)await verifyFilter(p,'edge','sweep-out')
  assert.equal(await text('#sweep-value'),'4')
  assert.equal(await text('#sweep-where'),'第 1 行 · 第 448 列')
  await tap('[data-sweep=smooth]')
  await tap('#sweep-end')
  if(exhaustive)await verifyFilter(p,'blur','sweep-out',8)
  await tap('#sweep-hair')
  assert.equal(await text('#sweep-value'),'147')
  await layout(p)
  for(const [key,value] of [['plain',163],['edge',81],['sharpen',244]]){
   await tap('[data-sharp='+key+']')
   assert((await text('#sharp-tag')).endsWith(String(value)))
  }
  for(const key of ['blur','edge','emboss','sharpen']){
   await tap('[data-preset='+key+']')
   if(width===390||width===1280)await verifyFilter(p,key)
  }
  await tap('#minus');await p.waitForFunction(()=>$('filter-tag').textContent==='自定义')
  assert.equal(await text('#selected-value'),'4')
  await tap('#plus');await p.waitForFunction(()=>$('filter-tag').textContent==='锐化')
  await tap('#kernel button:first-child');await range('#number',-9)
  assert(await p.isDisabled('#minus'));assert.equal(await text('#selected-value'),'-9')
  await tap('.fine summary');await range('#offset',255);await range('#divisor',81);await tap('#abs')
  await p.waitForFunction(()=>$('scale-note').textContent.includes('再加 255'))
  await layout(p)
  await tap('#reset-kernel');await tap('#peek')
  assert(await p.isDisabled('#save'));assert.equal(await text('#filter-tag'),'原图')
  if(width===390)await verifyFilter(p,'plain')
  await tap('#peek')
  await p.setInputFiles('#pick',fixture)
  await p.waitForFunction(()=>$('result').width===112&&$('result').height===72)
  assert(await p.evaluate(()=>!document.body.innerText.includes('private-only.png')&&!location.href.includes('private-only.png')))
  const [download]=await Promise.all([p.waitForEvent('download'),tap('#save')])
  assert.equal(download.suggestedFilename(),'chongming-filter.png')
  const png=fs.readFileSync(await download.path())
  assert.equal(png.readUInt32BE(16),112);assert.equal(png.readUInt32BE(20),72)
  assert.equal(await p.getAttribute('#export-image','src'),'data:image/png;base64,'+png.toString('base64'))
  await tap('#clear')
  assert.equal(await p.getAttribute('#export-image','src'),null)
  assert.equal(await p.locator('#result').evaluate(el=>el.width),448)
  await tap('#reveal')
  assert.equal(await text('#a-label'),'甲 · 脸颊的毛发 · 81')
  assert.equal(await text('#b-label'),'乙 · 白胡须 · 81')
  await layout(p)
 }finally{
  await p.close();assert.deepEqual(errors,[])
 }
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const width of [320,360,375,390,414,430,451,525,768,781,820,990,1280,1440]){
   await exercise(b,width);console.log('PASS convolution',width)
  }
  await routes(b);console.log('PASS chapter bookmarks, homepage and chapter navigation, shared links, private reset')
  await gestures(b);console.log('PASS touch, animation and pause')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const fs=require('node:fs')
const file=name=>path.join(__dirname,'../',name)
const html=fs.readFileSync(file('edges.html'),'utf8')
const widths=[320,360,375,390,414,430,451,525,768,781,820,990,1280,1440]
const fixture={name:'local-only.png',mimeType:'image/png',buffer:fs.readFileSync(path.join(__dirname,'../media/cat-input.png'))}
const wait=async p=>{
 await p.waitForSelector('body[data-ready="1"]')
 await p.evaluate(()=>document.fonts.ready)
}
function monitor(p,except=()=>false){
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!except(r))errors.push(r.url())})
 p.setDefaultTimeout(4500)
 return errors
}
const layout=async p=>{
 const result=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,
  ...[...document.querySelectorAll('h1,h2,button,small,p,figcaption,section,.edge-checks div,.lead,output,nav,.bar,.kicker,.values,#toc,#location')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.className||el.tagName)])
 assert.deepEqual(result,[0])
}
async function exercise(b,width){
 const phone=width<780,full=[320,390,768,820,1280,1440].includes(width)
 const p=await b.newPage({viewport:{width,height:width===320?640:width===820?1180:844},isMobile:phone,hasTouch:phone,offline:true,reducedMotion:'reduce',colorScheme:[375,820,1440].includes(width)?'dark':'light'})
 const errors=monitor(p)
 const press=sel=>phone?p.tap(sel):p.click(sel)
 const text=sel=>p.textContent(sel)
 const values=sel=>p.locator(sel).evaluateAll(nodes=>nodes.map(el=>Number(el.textContent)))
 const range=(sel,v)=>p.locator(sel).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},v)
 const colors=(id,points)=>p.locator(id).evaluate((el,points)=>{
  const c=el.getContext('2d')
  return points.map(([x,y])=>c.getImageData(x,y,1,1).data[0])
 },points)
 const eye=()=>p.locator('#hidden-eye').evaluate(el=>{
  const a=el.getContext('2d').getImageData(0,0,el.width,el.height).data
  const cs=new Set()
  for(let i=0;i<a.length;i+=4)cs.add((a[i]<<16)+(a[i+1]<<8)+a[i+2])
  return [...cs].sort((a,b)=>a-b)
 })
 try{
  await p.setContent(html);await wait(p)
  await layout(p)
  assert.equal(await p.locator('section .kicker small').count(),8)
  assert.equal(await p.locator('#toc a[href^="#"]').count(),8)
  assert.equal(await text('#first .kicker small'),'明暗或颜色突然变化的地方。')
  assert(await p.isHidden('#sweep'))
  const theme=await p.getAttribute('html','data-theme')
  await press('#theme')
  assert.notEqual(await p.getAttribute('html','data-theme'),theme)
  await press('#contents');await layout(p)
  await press('[href="#whiskers"]')
  assert(await p.isHidden('#toc'))
  await p.waitForFunction(()=>document.querySelector('#menu-count').textContent==='03 / 08')
  assert.deepEqual(await values('#column span'),[81,90,119,163,124,102,104])
  assert.deepEqual(await values('#changes button'),[9,29,44,39,22,2])
  assert(await p.evaluate(()=>{
   const s=document.querySelector('#slice'),c=s.getContext('2d')
   const check=[...document.querySelectorAll('#column span')].every((el,i)=>{
    const [r,g,b]=c.getImageData(s.width/2,64*i+32,1,1).data
    return Math.round(.299*r+.587*g+.114*b)===+el.textContent
   })
   return check && Math.abs(s.width-s.clientWidth*448/s.clientHeight)<1.01
  }))
  if(!full)return
  await press('.brand')
  await press('.reader-list [aria-current]')
  const rect=await p.locator('#wipe-frame').boundingBox()
  const y=rect.y+rect.height*.5
  if(phone)await p.touchscreen.tap(rect.x+rect.width*.22,y)
  else{
   await p.mouse.move(rect.x+rect.width*.8,y);await p.mouse.down()
   await p.mouse.move(rect.x+rect.width*.22,y,{steps:5});await p.mouse.up()
  }
  assert.equal(await p.inputValue('#wipe'),'22')
  await p.focus('#wipe');await p.keyboard.press('ArrowRight')
  assert.equal(await p.inputValue('#wipe'),'23')
  await press('#show-ink');assert.equal(await p.inputValue('#wipe'),'0')
  await press('#show-ink');assert.equal(await p.inputValue('#wipe'),'49')
  assert.deepEqual(await values('#gaps button'),[3,2,158,4,4,0])
  await press('#paper-bright');assert.equal(await text('#pair-eq'),'219 − 219 = 0')
  await press('#auto-pair');assert.equal(await text('#pair-eq'),'51 − 48 = 3')
  await press('#paper-edge');assert.equal(await text('#pair-eq'),'211 − 53 = 158')
  await press('#lower');assert.equal(await text('#slice-eq'),'163 − 124 = 39')
  assert.match(await text('#slice-tell'),/变暗/)
  await press('#auto-slice');assert.equal(await text('#slice-eq'),'124 − 102 = 22')
  await press('#upper');assert.equal(await text('#slice-eq'),'163 − 119 = 44')
  await p.focus('#changes [aria-pressed=true]');await p.keyboard.press('ArrowDown')
  assert.equal(await text('#slice-eq'),'163 − 124 = 39')
  const sides=[[113,201],[369,201],[241,49],[241,361],[241,201]]
  for(const [dir,out] of [['x',[167,167,246,246,246]],['y',[246,246,167,167,246]],['both',[167,167,167,167,246]]]){
   await press('[data-dir='+dir+']')
   assert.deepEqual(await colors('#paper-result',sides),out)
  }
  // Check the displayed bitmap, independently of the labels and slider.
  for(const cutoff of [8,30,39,40,42,44,45,50]){
   if([8,30,42,50].includes(cutoff))await press('[data-cut="'+cutoff+'"]')
   else await range('#cut',cutoff)
   assert.equal(await text('#cut-value'),String(cutoff))
   const expected=[44,39].map(n=>n>=cutoff?30:248)
   assert.deepEqual(await colors('#binary',[[204,454],[204,456],[762,443],[762,473]]),expected.concat(expected))
   for(const [sel,n] of [['#pass-up',44],['#pass-down',39]])assert.equal(await text(sel),n>=cutoff?'画出来':'略过')
  }
  await press('#toggle-crop');await press('[data-cut="42"]')
  assert.deepEqual(await colors('#binary',[[422,223],[422,295]]),[30,248])
  await press('#toggle-crop')
  assert.deepEqual(await eye(),[0x2080ac,0xc34430])
  await press('[data-eye=gray]');assert.deepEqual(await eye(),[0x686868])
  await press('[data-eye=red]');assert.deepEqual(await eye(),[0x1e3339,0xf8f4e7])
  assert.match(await text('#eye-tell'),/195 − 32 = 163/)
  await layout(p)
  const scan=()=>colors('#desk-lines',[[59,250],[20,205]])
  assert.deepEqual(await scan(),[248,30])
  await press('[data-table=dark]');assert.deepEqual(await scan(),[30,30])
  await press('#shadow');assert.deepEqual(await scan(),[30,248])
  await press('[data-table=light]');assert.deepEqual(await scan(),[248,248])
  await press('#contents');await press('[href="#sketch"]')
  await p.waitForFunction(()=>$('menu-count').textContent==='08 / 08')
  assert(await p.evaluate(()=>$('portrait').toDataURL()===$('art').toDataURL()))
  await p.setInputFiles('#upload',fixture)
  await p.waitForFunction(()=>$('art').width===112&&$('art').height===72)
  await press('[data-ink=blue]');await range('#pen',24)
  await p.waitForFunction(()=>$('pen-value').textContent==='24')
  assert.deepEqual(await colors('#art',[[0,0]]),[23])
  assert.equal(await p.inputValue('#upload'),'')
  const [fileSaved]=await Promise.all([p.waitForEvent('download'),press('#save-art')])
  assert.equal(fileSaved.suggestedFilename(),'chongming-edges.png')
  const png=fs.readFileSync(await fileSaved.path())
  assert.equal(png.readUInt32BE(16),112)
  assert.equal(png.readUInt32BE(20),72)
  assert.equal(png.toString('base64'),await p.evaluate(()=>$('art').toDataURL().split(',')[1]))
  assert(await p.isVisible('#saved-image'));await layout(p)
  await press('[data-ink=black]');assert(await p.isHidden('#saved-image'))
  assert.doesNotMatch(await text('#art-status'),/长按/)
  await press('#clear')
  assert(await p.evaluate(()=>$('portrait').toDataURL()===$('art').toDataURL()&&!$('saved-image').hasAttribute('src')))
  assert(await p.isHidden('#clear'))
  assert.equal(await p.inputValue('#pen'),'7')
  await p.setInputFiles('#upload',{name:'invalid.jpg',mimeType:'image/jpeg',buffer:Buffer.from('bad data')})
  await p.waitForFunction(()=>$('art-status').textContent.includes('没能读出'))
  assert(await p.isHidden('#clear'))
  await layout(p)
 }finally{
  await p.close()
  assert.deepEqual(errors,[])
 }
}
async function chapters(b){
 const p=await b.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1060,height:745}})
 const host='https://reader.test/chongming/'
 const errors=monitor(p,r=>r.url().startsWith(host)&&r.resourceType()==='document')
 await p.route('**/*',r=>{
  const name=r.request().url().slice(host.length).split('#')[0]
  return ['edges.html','index.html'].includes(name)?r.fulfill({path:file(name),contentType:'text/html; charset=utf-8'}):r.abort()
 })
 try{
  await p.goto(host+'index.html#ending');await wait(p)
  const preview=await p.evaluate(()=>$('edge').toDataURL())
  await p.click('#ending a.read-more');await wait(p)
  assert.equal(p.url(),host+'edges.html')
  assert(await p.evaluate(png=>$('portrait').toDataURL()===png,preview))
  await p.click('.chapter-end a:first-child');await wait(p)
  assert.equal(p.url(),host+'index.html#ending')
  assert(await p.locator('#ending').evaluate(el=>el.getBoundingClientRect().top<innerHeight))
  await p.goto(host+'edges.html#sketch');await wait(p)
  await p.setInputFiles('#upload',fixture)
  await p.waitForFunction(()=>$('art').width===112)
  await p.reload();await wait(p)
  assert(await p.isHidden('#clear'));assert.equal(await p.evaluate(()=>$('art').width),448)
  await p.goto(host+'edges.html#whiskers');await wait(p)
  await p.waitForFunction(()=>$('menu-count').textContent==='03 / 08')
  assert.equal(p.url(),host+'edges.html#whiskers')
  assert.deepEqual(errors,[])
 }finally{await p.close()}
}
async function play(b){
 const p=await b.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=monitor(p)
 try{
  await p.setContent(html);await wait(p)
  await p.waitForFunction(()=>+$('wipe').value<99)
  await p.tap('#sweep')
  assert.equal(await p.textContent('#sweep'),'继续')
  const frozen=await p.inputValue('#wipe')
  await p.waitForTimeout(180);assert.equal(await p.inputValue('#wipe'),frozen)
  await p.tap('#sweep')
  await p.waitForFunction(()=>$('sweep').textContent==='重播',null,{timeout:8500})
  assert.equal(await p.inputValue('#wipe'),'49')
  await p.tap('#sweep')
  await p.waitForFunction(()=>+$('wipe').value>90)
  const touch=await p.context().newCDPSession(p)
  async function swipe(selector){
   const target=p.locator(selector)
   await target.scrollIntoViewIfNeeded()
   const box=await target.boundingBox()
   const send=(type,t)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:t===null?[]:[{x:box.x+t*box.width,y:box.y+box.height/2}]})
   await send('touchStart',.23)
   for(const t of [.32,.46,.55,.66,.78])await send('touchMove',t)
   await send('touchEnd',null)
  }
  await swipe('#wipe-frame');assert.equal(await p.inputValue('#wipe'),'78')
  await p.tap('#show-ink')
  await p.tap('#auto-pair')
  await p.waitForFunction(()=>$('pair-eq').textContent==='53 − 51 = 2')
  await p.tap('#auto-pair')
  assert.equal(await p.textContent('#auto-pair'),'扫一遍')
  await p.tap('#auto-slice')
  await p.waitForFunction(()=>$('slice-eq').textContent==='119 − 90 = 29')
  await p.tap('#lower')
  assert.equal(await p.textContent('#auto-slice'),'扫一遍')
  await p.tap('[data-dir=y]')
  await p.waitForFunction(()=>!timers.has('direction'))
  await p.tap('[data-dir=x]')
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForSelector('#sweep',{state:'hidden'})
  await p.waitForFunction(()=>$('auto-slice').textContent==='下一对')
  await swipe('#cut');assert(Number(await p.inputValue('#cut'))>45)
  await swipe('#pen');assert(Number(await p.inputValue('#pen'))>42)
  const large=await p.evaluate(()=>{
   const canvas=document.createElement('canvas')
   canvas.width=1200;canvas.height=2400
   const c=canvas.getContext('2d')
   c.fillRect(600,0,600,2400)
   return canvas.toDataURL().split(',')[1]
  })
  await p.setInputFiles('#upload',{name:'private-portrait.png',mimeType:'image/png',buffer:Buffer.from(large,'base64')})
  await p.waitForFunction(()=>$('art').width===800&&$('art').height===1600)
  await layout(p)
  assert(await p.evaluate(()=>!document.body.textContent.includes('private-portrait.png')&&!location.href.includes('private-portrait.png')))
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  assert(await p.isHidden('#clear'))
  assert.equal(await p.evaluate(()=>$('art').width),448)
  assert.deepEqual(errors,[])
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const width of widths){await exercise(b,width);console.log('PASS edges',width)}
  await chapters(b);console.log('PASS chapter links, opening sketch match, private reset, anchors')
  await play(b);console.log('PASS edges motion and interruption')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

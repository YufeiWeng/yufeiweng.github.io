const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const fs=require('node:fs')
const build=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
const mark=fs.readFileSync(path.join(__dirname,'../src/phoenix-eye.svg'),'utf8')
const url=process.env.PIXELS_TEST_ORIGIN
const sizes=[320,360,375,390,414,430,451,525,768,781,820,990,1280,1440]
async function read(browser,width,full=false,normal=false){
 const phone=width<780,errors=[]
 const page=await browser.newPage({viewport:{width,height:width===320?640:865},isMobile:phone,hasTouch:phone,offline:!url,reducedMotion:normal?'no-preference':'reduce',colorScheme:[360,768,990].includes(width)?'dark':'light'})
 try{
 page.setDefaultTimeout(3500)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('request',r=>{if(/^https?:/.test(r.url())&&(!url||!(r.url().startsWith(url)&&r.resourceType()==='document')))errors.push(r.url())})
 const entry=width===375?'jpeg':width===990?'ai':null
 if(url)await page.goto(url)
 else{
   if(entry)await page.evaluate(hash=>{location.hash=hash},entry)
   await page.setContent(build)
 }
 await page.waitForSelector('body[data-ready="1"]')
 await page.evaluate(()=>document.fonts.ready)
 if(entry&&!url){
   const start=await page.locator('#'+entry).boundingBox()
   assert(start.y>=50&&start.y<110,'deep link to '+entry+' landed at y='+start.y)
 }
 const press=sel=>phone?page.tap(sel):page.click(sel)
 const range=(key,value)=>page.evaluate(([sel,v])=>{const input=document.querySelector(sel);input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}))},[key,value])
 const check=async()=>{
  const bad=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,...[...document.querySelectorAll('header .bar,nav #contents,header .brand,header .series,#location,h1,h2,h3,button,p,small,figcaption')].filter(el=>el.clientWidth>0&&(el.scrollWidth>el.clientWidth+2 || ((el.matches('#location,.brand,.series')&&el.clientHeight>34)))).map(e=>e.id||e.className)])
  assert.deepEqual(bad,[width,width])
 }
 const text=sel=>page.locator(sel).textContent()
 const same=async(sel,value)=>assert.equal(await text(sel),value)
 const coord=async(sel)=>{const el=page.locator(sel);await el.scrollIntoViewIfNeeded();return el.boundingBox()}
 await check()
 const glosses=page.locator('.kicker small')
 assert.equal(await glosses.count(),9)
 assert(await glosses.evaluateAll(items=>items.every(el=>el.textContent.trim()&&el.clientHeight>0&&el.getBoundingClientRect().right<=innerWidth)))
 await same('#gray .kicker small','用一个数表示明暗，0 是黑，255 是白。')
 const logo=page.locator('header .brand .logo')
 assert(await logo.evaluate((el,svg)=>el.isEqualNode(new DOMParser().parseFromString(svg,'text/html').querySelector('svg')),mark))
 const icon=await page.locator('link[rel="icon"]').getAttribute('href')
 assert.equal(icon,'data:image/svg+xml;base64,'+Buffer.from(mark).toString('base64'))
 await same('#triplet','RGB 191 · 154 · 136')
 if(!full){
   await press('#skip');await press('#contents');await check()
   await press('[href="#ai"]');assert(await page.isHidden('#toc'))
   await press('#compare-plates')
   assert(await page.isVisible('#case-other'))
   await check();assert.deepEqual(errors,[])
   return
 }
 if(normal){
  await press('#play');await same('#play','继续')
  const frozen=await text('#mag')
  await page.waitForTimeout(180);await same('#mag',frozen)
  await press('#play')
  await page.waitForFunction(()=>document.querySelector('#play').textContent==='重播',null,{timeout:15500})
  await same('#mag','12')
  assert(await page.isHidden('#navigator'))
  await press('#play');await same('#play','暂停')
 }else{
  await press('#play');await same('#mag','16')
  await press('#play');await same('#mag','512')
  const mono=await page.evaluate(()=>new Set(new Uint32Array(ctx('zoom').getImageData(0,0,1344,864).data.buffer)).size)
  assert.equal(mono,1)
  await press('#play');await same('#mag','12')
  await press('#play');await same('#play','重播')
  await press('#play');await same('#play','下一步')
 }
 await press('#skip')
 await same('#mag','12')
 await press('#plus');await same('#mag','24')
 assert(await page.isVisible('#navigator'))
 const box=await coord('#map')
 const x=box.x+.38*box.width,y=box.y+.38*box.height
 if(phone)await page.touchscreen.tap(x,y)
 else{await page.mouse.move(box.x+10,box.y+12);await page.mouse.down();await page.mouse.move(x,y,{steps:5});await page.mouse.up()}
 const outcome=await page.evaluate(()=>[selection.x,selection.y])
 assert(Math.abs(outcome[0]-170)<=3&&Math.abs(outcome[1]-109)<=3,'navigator '+outcome)
 await same('#mag','24')
 await press('#home');await same('#triplet','RGB 191 · 154 · 136')
 await page.focus('#zoom');await page.keyboard.press('ArrowLeft');assert.equal(await page.evaluate(()=>selection.x),101)
 await press('#home');await press('#yellow')
 const mixed=()=>page.evaluate(()=>$('mix').style.backgroundColor)
 assert.equal(await mixed(),'rgb(255, 255, 0)')
 await press('#white');assert.equal(await mixed(),'rgb(255, 255, 255)')
 await press('#backcolor');assert.equal(await mixed(),'rgb(191, 154, 136)')
 await press('#fullgray')
 await page.waitForFunction(()=>document.querySelector('#fade').value==='100')
 assert.deepEqual(await page.evaluate(()=>[...ctx('desat').getImageData(102,227,1,1).data]),[163,163,163,255])
 await range('#fade',0)
 assert.deepEqual(await page.evaluate(()=>[...ctx('desat').getImageData(102,227,1,1).data]),[191,154,136,255])
 // Check each swatch against its own image, including the new colors from interpolation.
 assert.deepEqual(await page.evaluate(()=>{
  const c=document.createElement('canvas').getContext('2d')
  return ['start','tiny','up'].map((step,i)=>{
   const patch=$('patch-'+step).querySelector('canvas')
   const pixels=patch.getContext('2d')
   const n=i===1?1:4,scale=patch.width/n
   c.drawImage(pics[['cat-reference','cat-input','cat-linear'][i]],25*n,56*n,n,n,0,0,n,n)
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const color=pixels.getImageData((x+.5)*scale,(y+.5)*scale,1,1).data
    if(!c.getImageData(x,y,1,1).data.every((v,k)=>v===color[k]))return false
   }
   return true
  })
 }),[true,true,true])
 const current=()=>page.locator('.resize-flow .current').evaluateAll(list=>list.map(el=>el.id))
 assert.deepEqual(await current(),['patch-start'])
 await same('#size-label','原图 · 448 × 288 像素')
 await press('[data-res=tiny]')
 await page.waitForFunction(()=>document.querySelector('#smallcat').naturalWidth===112)
 assert.deepEqual(await current(),['patch-tiny'])
 await same('#size-label','小图 · 112 × 72 像素')
 assert(await page.evaluate(()=>$('smallcat').src===$('modelinput').src))
 await press('[data-res=up]')
 await page.waitForFunction(()=>document.querySelector('#smallcat').naturalWidth===448)
 assert.deepEqual(await current(),['patch-up'])
 assert(await page.evaluate(()=>$('smallcat').src===media['cat-linear']))
 await press('[data-res=check]')
 assert.deepEqual(await current(),['patch-start','patch-up'])
 await same('#res-compare .bare','看整张照片')
 async function drag(host){
  const slider=host+' input'
  const r=await coord(slider)
  if(phone)await page.touchscreen.tap(r.x+.77*r.width,r.y+.43*r.height)
  else{await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+.77*r.width,r.y+r.height/2,{steps:5});await page.mouse.up()}
  assert(Number(await page.inputValue(slider))>70,'drag '+host)
  await page.focus(slider);await page.keyboard.press('Home');assert.equal(await page.inputValue(slider),'0')
  await page.keyboard.press('End');assert.equal(await page.inputValue(slider),'100')
  await press(host+' button')
 }
 await drag('#res-compare')
 await press('[data-res=start]')
 assert(await page.isHidden('#res-compare input'))
 assert(await page.evaluate(()=>$('smallcat').src===media['cat-reference']))
 await check()
 const tiles=page.locator('#blockstage .tile')
 assert.deepEqual(await page.locator('.quad i').allTextContents(),['0','255','0','255','0','0','255','255'])
 assert.deepEqual(await tiles.allTextContents(),['?','?'])
 await press('#merge');await page.waitForSelector('#take5')
 assert.deepEqual(await page.locator('.block-math strong').allTextContents(),['127.5','127.5'])
 assert.deepEqual(await tiles.allTextContents(),['128','128'])
 await press('#merge');assert(await page.isHidden('#take5'))
 assert.deepEqual(await tiles.allTextContents(),['?','?'])
 // Measure each actual JPEG independently. The bars describe bytes, not pixel dimensions.
 async function jpegBytes(){
  const file=await page.locator('#compressed').evaluate(async img=>{
   await img.decode()
   const [type,data]=img.src.split(',')
   return [type,img.naturalWidth,img.naturalHeight,atob(data).length]
  })
  assert.deepEqual(file.slice(0,3),['data:image/jpeg;base64',448,288])
  return file[3]
 }
 const kb=bytes=>(bytes/1000).toFixed(1)+' KB'
 await same('#afterbytes',kb(await jpegBytes()))
 await range('#quality',9)
 const low=await jpegBytes()
 await same('#afterbytes',kb(low));await same('#jlevel','当前 · 质量 9')
 await press('#jdetail');await press('#jref')
 await same('#jtag','参照 · 质量 95')
 const high=await jpegBytes()
 assert(high>low)
 await same('#beforebytes',kb(high))
 await same('#jsaving','像素数没变，当前文件比参照小约 '+Math.round(100*(1-low/high))+'%。')
 assert(await page.locator('#ratio').evaluate((bar,ratio)=>Math.abs(parseFloat(bar.style.transform.slice(7))-ratio)<1e-5,low/high))
 await press('#jnow');await same('#jtag','当前 · 质量 9')
 assert.equal(await jpegBytes(),low)
 await press('#jdetail');await same('#jdetail','看胡须特写')
 await page.focus('#quality');await page.keyboard.press('End')
 await same('#afterbytes',kb(high));await same('#jsaving','两份文件一样大。')
 await check()
 await same('#ai-compare .lefttag','普通放大')
 await same('#ai-compare .righttag','AI 超分')
 await same('#ai-compare .bare','看胡须特写')
 await drag('#ai-compare')
 await press('#ai-compare .bare')
 await press('[data-ai=verify]')
 await same('#ai-compare .bare','看整张照片')
 await same('#ai-compare .lefttag','AI 超分')
 await same('#ai-compare .righttag','原图')
 assert.equal(await page.inputValue('#ai-compare input'),'50')
 await check()
 await press('[data-ai=enhance]')
 await same('#ai-compare .bare','看胡须特写')
 assert(await page.isHidden('#proof'))
 assert(await page.isHidden('#case-other'))
 assert.match(await page.innerText('#case-note'),/缩小时/)
 await press('#compare-plates')
 assert.match(await page.innerText('#case-note'),/每一格都一样/)
 assert(await page.isVisible('#case-other'))
 assert(await page.isHidden('#proof'))
 await check()
 const diagram=async(id,diff)=>{
  await range('#sample-time',Number(await page.getAttribute('#sample-time','max')))
  await page.evaluate(()=>Promise.all([...document.querySelectorAll('#proof img')].map(img=>img.decode())))
  const actual=await page.evaluate(()=>{
   const colors=canvas=>[...canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data]
   function input(id){
     const canvas=document.createElement('canvas')
     canvas.width=72;canvas.height=24
     canvas.getContext('2d').drawImage($(id),0,0)
     return new Uint32Array(new Uint8ClampedArray(colors(canvas)).buffer)
   }
   const a=input('lr3'),b=input('lr8')
   const mode=$('sampling').dataset.method
   const film=$('sample-film'),c=film.getContext('2d')
   const color=(x,y)=>[...c.getImageData(3*x,3*y,1,1).data]
   const kept=[...color(182,163),...color(298,163)]
   const src=document.createElement('canvas').getContext('2d')
   src.drawImage($('plate8'),0,0)
   const patch=src.getImageData(216,Number(film.dataset.row)*4,8,4).data
   const expected=[]
   for(let block=0;block<2;block++) for(let c=0;c<4;c++){
    const values=Array.from({length:16},(_,i)=>patch[4*(block*4+Math.floor(i/4)*8+i%4)+c])
    expected.push(mode==='area'?Math.round(values.reduce((n,x)=>n+x,0)/16):values[mode==='shift'?11:10])
   }
   const end=new Uint32Array(1),bytes=new Uint8ClampedArray(end.buffer)
   for(let y=0;y<18;y++)for(let x=0;x<12;x++){
    end[0]=b[(y+3)*72+x+53]
    const px=color(384+8*x+4,20+8*y+4)
    if(!px.every((v,i)=>v===bytes[i]))throw Error('Unexpected digit at '+x+','+y)
   }
   return [mode,a.filter((x,i)=>x!==b[i]).length,kept.every((v,i)=>v===expected[i]),$('out3').src===$('out8').src]
  })
  assert.deepEqual(actual,[id,diff,true,diff===0])
  await check()
 }
 await press('#reveal')
 assert(await page.isVisible('#proof'))
 assert(await page.isHidden('#shift'))
 await press('#more-methods summary')
 await diagram('point',0)
 await press('#shift');await diagram('shift',12)
 assert.match(await text('#picked-color'),/白色/)
 await press('#area');assert.match(await text('#evidence'),/28/)
 await diagram('area',28)
 assert(await page.evaluate(()=>$('lr3').src!==$('lr8').src && $('out3').src!==$('out8').src))
 await press('#point')
 assert(await page.evaluate(()=>$('lr3').src===$('lr8').src && $('out3').src===$('out8').src))
 await press('#retry');assert(await page.isHidden('#proof'))
 assert(await page.isVisible('#case-other'))
 await press('#compare-plates')
 assert(await page.isHidden('#case-other'))
 assert.match(await page.innerText('#case-note'),/缩小时/)
 await press('[data-goal=draw]');await press('[data-send=full]')
 assert.match(await text('#recommend'),/值得要原图/)
 await press('#trace');await press('#trace')
 await press('footer summary');await check()
 const theme=await page.evaluate(()=>document.documentElement.dataset.theme)
 const color=await logo.evaluate(el=>getComputedStyle(el).fill)
 await press('#theme');assert.notEqual(theme,await page.evaluate(()=>document.documentElement.dataset.theme))
 assert.notEqual(color,await logo.evaluate(el=>getComputedStyle(el).fill))
 await press('#contents');await press('[href="#resolution"]')
 assert(await page.isHidden('#toc'))
 await check();assert.deepEqual(errors,[])
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const width of (process.env.WIDTHS?process.env.WIDTHS.split(',').map(Number):sizes)){
   const full=[320,390,768,820,1280,1440].includes(width)
   await read(browser,width,full,width===1280)
   console.log('PASS',width,full?'interactive':'layout')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

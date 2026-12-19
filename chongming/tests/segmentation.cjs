// Run with node tests/segmentation.cjs and the site's Playwright/Chromium setup.
const fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f))
const widths=[320,360,375,390,414,430,451,476,525,768,781,820,990,1280,1440]
const site=process.env.SEGMENT_URL||'https://reader.test/chongming/'
const ready=p=>p.waitForSelector('body[data-ready="1"]')
const sha=buffer=>createHash('sha256').update(buffer).digest('hex')
const page=read('segmentation.html').toString()
const records=JSON.parse(read('media/segmentation.json'))
function audit(){
 assert(page.includes('const prediction='+JSON.stringify(records)))
 assert(page.includes(read('media/courtyard.webp').toString('base64')))
 assert.equal(records.heat.length,28*28)
 assert(records.heat.every(n=>Number.isInteger(n)&&n>=0&&n<=100))
 // Digests of the three uncompressed and quantized full-frame TorchVision outputs.
 const expected=['170a8c58119ef6ef46b5e2ac148f187f58bd764a25ac0dd46167b9726dd4f957',
  '617ce227f21c8e68293621e14d2c4b3bf7c88f154ce3a31ec4eff7672900b1fa',
  '551c751358c157fcf036eaa8af4adc026dfa7b607103e48a13847b27512cea91']
 assert.equal(records.cats.length,3)
 for(const [index,{rect:[x,y,w,h],runs}] of records.cats.entries()){
  const data=Buffer.from(runs,'base64'),flat=Buffer.alloc(1536*1024)
  let n=0
  for(let i=0;i<data.length;i+=2){
   assert(data[i]>0&&data[i+1]<=100)
   for(let j=0;j<data[i];j++,n++)flat[(y+Math.floor(n/w))*1536+x+n%w]=data[i+1]
  }
  assert.equal(n,w*h)
  assert.equal(sha(flat),expected[index])
 }
}
async function layout(p){
 const glitches=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,
  ...[...document.querySelectorAll('main,button,section,details,summary,p,h1,h2,figcaption,a,figure,.bar,.lead,.kicker,.slider,.mask-board,.lab,#toc,footer')]
   .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.outerHTML.slice(0,60))])
 assert.deepEqual(glitches,[0])
}
async function checkPNG(p,id,index){
 const [d]=await Promise.all([p.waitForEvent('download'),p.tap(id)])
 assert.equal(await d.failure(),null)
 const postcard=id==='#save-card'
 assert(d.suggestedFilename().endsWith(postcard?'postcard.png':'sticker.png'))
 const bytes=read(await d.path())
 assert.equal(bytes.subarray(1,4).toString(),'PNG')
 assert.deepEqual(bytes,Buffer.from((await p.getAttribute('#output','src')).split(',')[1],'base64'))
 const [width,height,kept,diff]=await p.evaluate(async ({index,postcard})=>{
  const img=$('output');await img.decode()
  const {naturalWidth:w,naturalHeight:h}=img,canvas=surface(w,h),c=canvas.getContext('2d')
  c.drawImage(img,0,0)
  const a=c.getImageData(0,0,w,h).data
  const {rect:[x,y],runs}=prediction.cats[index]
  c.drawImage(postcard?$('card'):garden,postcard?0:-x,postcard?0:-y)
  const b=c.getImageData(0,0,w,h).data
  const r=atob(runs)
  let diff=0,kept=0,left=0,hit=false,k=0
  for(let i=0;i<a.length;i+=4){
   if(!postcard&&!left){left=r.charCodeAt(k++);hit=r.charCodeAt(k++)>=50}
   left--
   const on=hit||postcard
   if(on)kept++
   if(a[i+3]!==Number(on)*255||on&&(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]))diff++
  }
  return [w,h,kept,diff]
 },{index,postcard})
 assert.deepEqual([width,height],postcard?[1200,800]:records.cats[index].rect.slice(2))
 assert.equal(kept,postcard?1200*800:[131023,83051,29553][index])
 assert.equal(diff,0)
 await p.tap('#close-export');assert(await p.isHidden('#export'))
}
async function offline(browser){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'zh-CN',offline:true,reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(7000)
 const press=async(k,v)=>{
  const selector='[data-'+k+'="'+v+'"]'
  await p.tap(selector);assert.equal(await p.getAttribute(selector,'aria-pressed'),'true')
 }
 const canvas=id=>p.locator(id).evaluate(e=>e.toDataURL())
 const input=(id,n)=>p.locator(id).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},n)
 try{
  await p.setContent(page);await ready(p)
  const first=await canvas('#cover')
  for(const v of ['source','box','mask']){
   await press('cut',v)
   assert((await canvas('#cover')===first)===(v==='mask'))
  }
  assert.equal(await p.locator('#bits button').count(),64)
  const wrong=()=>p.locator('#bits button[data-error]').count()
  assert.equal(await wrong(),2)
  const original=await canvas('#sprite')
  await p.tap('#bits button:nth-child(2)');assert.equal(await wrong(),1)
  await p.press('#bits button:nth-child(2)','ArrowRight')
  await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');await p.keyboard.press('Space')
  assert.equal(await wrong(),0)
  assert.equal(await canvas('#sprite'),original)
  await p.tap('#reset-bits');assert.equal(await wrong(),2)
  await p.tap('#fix-ear');await p.tap('#fix-sky');assert.equal(await wrong(),0)
  for(const [n,num] of [[12,1],[30,2],[60,3]]){
   await press('tol',n)
   assert.equal(await p.locator('#probes .on').count(),num)
  }
  for(const [d,num] of [[16,1],[17,2],[54,2],[55,3]]){
   await input('#tolerance',d)
   assert.equal(await p.locator('#probes .on').count(),num)
  }
  const stages=new Set()
  for(const n of [0,1,2]){
   await press('stage',n);stages.add(await canvas('#pipeline'))
  }
  assert.equal(stages.size,3)
  assert.match(await p.textContent('#stage-note'),/99 分/)
  for(const [v,count] of [[10,2],[17,2],[18,1],[50,1],[60,1],[61,0],[90,0]]){
   if([10,50,90].includes(v))await press('limit',v)
   else await input('#limit',v)
   assert.equal(await p.locator('#points .on').count(),count)
  }
  await press('group','all');const group=await canvas('#groups')
  await press('group','each');assert(group!==await canvas('#groups'))
  await press('group',2);assert.equal(await p.getAttribute('[data-cat="2"]','aria-pressed'),'true')
  await press('cat',1)
  assert.equal(await p.getAttribute('[data-group="2"]','aria-pressed'),'true')
  assert.doesNotMatch(await p.textContent('#group-note'),/已经贴到/)
  await p.tap('#reset-card')
  assert.equal(await p.getAttribute('[data-cat="0"]','aria-pressed'),'true')
  await p.locator('#groups').evaluate(el=>{
   const r=el.getBoundingClientRect()
   el.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width*.57,clientY:r.top+r.height*.45}))
  })
  assert.equal(await p.getAttribute('[data-cat="1"]','aria-pressed'),'true')
  for(const i of [0,1,2]){
   await press('cat',i)
   await checkPNG(p,'#sticker',i)
  }
  const day=await canvas('#card')
  await press('land',1);const night=await canvas('#card')
  assert(day!==night)
  await p.press('#card','ArrowRight');assert(night!==await canvas('#card'))
  await p.press('#card','Home');assert(night===await canvas('#card'))
  await p.locator('#card').scrollIntoViewIfNeeded()
  const rect=await p.locator('#card').boundingBox()
  await p.touchscreen.tap(rect.x+rect.width*.75,rect.y+rect.height*.5)
  assert(night!==await canvas('#card'))
  await checkPNG(p,'#save-card',2)
  await p.tap('#reset-card')
  assert(await canvas('#card')===first)
  await p.tap('#first a[href="#sources"]')
  assert(await p.locator('#sources').evaluate(el=>el.open))
  await p.evaluate(()=>document.querySelectorAll('details').forEach(el=>el.open=true))
  await p.tap('#contents')
  for(const [i,width] of widths.entries()){
   await p.setViewportSize({width,height:844})
   await p.emulateMedia({colorScheme:i%2?'light':'dark'})
   await layout(p)
  }
  assert.deepEqual(errors,[])
  console.log('PASS all 7 sections, 15 widths, offline, score boundaries, transparency and image exports')
 }finally{await p.close()}
}
async function navigation(browser){
 const p=await browser.newPage({viewport:{width:1280,height:840},locale:'zh-CN'})
 const errors=[]
 p.setDefaultTimeout(6500)
 p.on('pageerror',e=>errors.push(e.message))
 if(!process.env.SEGMENT_URL)await p.route('**/*',r=>{
  const req=r.request()
  if(!req.isNavigationRequest()||!req.url().startsWith(site)){errors.push(req.url());return r.abort()}
  return r.fulfill({body:read(path.basename(new URL(req.url()).pathname)),contentType:'text/html;charset=utf-8'})
 })
 try{
  for(const name of ['index','edges','convolution','features','cnn','detection']){
   const link='href="segmentation.html"'
   assert(read(name+'.html').toString().includes('<a class="chapter-link" '+link))
  }
  await p.goto(site+'detection.html');await ready(p)
  await p.click('.chapter-end [href="segmentation.html"]');await p.waitForURL(site+'segmentation.html');await ready(p)
  assert.equal(await p.locator('#toc a[href^="#"]').count(),7)
  const initial=await p.locator('#cover').evaluate(el=>el.toDataURL())
  await p.click('[data-cut="box"]');await p.click('[data-cut="mask"]')
  await p.waitForFunction(()=>!timers.has('reveal'))
  assert(await p.locator('#cover').evaluate(el=>el.toDataURL())===initial)
  await p.click('[data-stage="1"]');await p.click('[data-stage="2"]');await p.click('[data-stage="0"]')
  assert(await p.evaluate(()=>!timers.has('pipeline')))
  for(const id of ['first','mask','color-rule','network','ear','separate','studio','sources']){
   await p.goto(site+'segmentation.html?from=wx#'+id);await ready(p)
   const y=(await p.locator('#'+id).boundingBox()).y
   assert(y>=0&&y<(id==='sources'?800:340),id+' at '+y)
  }
  assert(await p.locator('#sources').evaluate(el=>el.open))
  await p.click('#contents');await p.click('#toc a[href="#mask"]')
  assert(await p.isHidden('#toc'))
  await p.click('.chapter-end a[href="detection.html#hide"]');await ready(p)
  await p.waitForURL(site+'detection.html#hide')
  assert.deepEqual(errors,[])
  console.log('PASS previous chapters, interrupted animations, direct links, source and return')
 }finally{await p.close()}
}
;(async()=>{
 audit()
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']})
 try{if(!process.env.SEGMENT_URL)await offline(b);await navigation(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

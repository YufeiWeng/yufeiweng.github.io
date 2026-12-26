const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const base=path.join(__dirname,'..')
const html=fs.readFileSync(path.join(base,'cnn.html'),'utf8')
const data=JSON.parse(fs.readFileSync(path.join(base,'media','cnn.json'),'utf8'))
const widths=[320,360,375,390,414,430,451,476,525,768,781,820,990,1280,1440]
const ready=p=>p.waitForSelector('body[data-ready="1"]')
const open=async(browser,width,live=false)=>{
 const mobile=width<=780
 const p=await browser.newPage({viewport:{width,height:width===320?685:844},isMobile:mobile,hasTouch:mobile,
  offline:!live,locale:'zh-CN',colorScheme:[375,781,1280].includes(width)?'dark':'light',reducedMotion:'reduce'})
 const errors=[]
 p.setDefaultTimeout(6500)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
 if(!live){
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.setContent(html);await ready(p)
 }
 const press=s=>mobile?p.tap(s):p.click(s)
 const same=async(id,text)=>assert.equal(await p.textContent('#'+id),text,id)
 const close=async()=>{await p.close();assert.deepEqual(errors,[])}
 return {p,press,same,close}
}
async function layout(p){
 const problems=await p.evaluate(()=>[innerWidth-document.documentElement.scrollWidth,
  ...Array.from(document.querySelectorAll('section,.lead,.lab,.slider,.apart,button,.legend,.more,.exercise,.response,.bar,header,figcaption,p,.kicker,h1,h2,h3,#toc,.caption'))
   .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.outerHTML.slice(0,70))])
 assert.deepEqual(problems,[0])
}
async function verify(p){
 assert.deepEqual(await p.evaluate(()=>observations),data)
 const result=await p.evaluate(()=>{
  const checks=[]
  for(const target of ['h','v']){
   const tables=traces[target]
   for(let n=0;n<24;n++){
    const prev=tables[n],next=tables[n+1]
    const errH=(target==='h'?100:0)-prev[3]-prev[4]-prev[5]
    const errV=(target==='v'?100:0)-prev[1]-prev[4]-prev[7]
    const errWhite=-prev.reduce((s,a)=>s+a,0)
    next.forEach((v,j)=>{
     const diff=.1*(errWhite+(j%3===1?errV:0)+(j>=3&&j<6?errH:0))
     if(Math.abs(v-prev[j]-diff)>1e-9)checks.push('bad gradient: '+j)
    })
   }
  }
  // Independent border check with a distinct asymmetric filter.
  const got=filtered([1,2,3,4],2,2,[1,2,3,4,5,6,7,8,9])
  if(got.some((n,i)=>n!==[111,126,141,156][i]))checks.push(Array.from(got))
  for(const entry of [observations.origin,...observations.bands,...observations.squares.flat()]){
   if(!labels[entry[1]]||entry[0]>100||entry[0]<0||entry[2]>100||entry[2]<0)checks.push(entry)
  }
  return checks
 })
 assert.deepEqual(result,[])
 assert.equal(data.bands.length,161)
 assert.equal(data.squares.flat().length,441)
 for(const [i,stage] of data.stages.entries()){
  assert.equal(stage.size,[111,27,13,13][i])
  assert.equal(stage.total,[64,256,512,1000][i])
  for(const ch of stage.channels){
   const buf=Buffer.from(ch.pixels,'base64')
   assert.equal(buf.length,stage.size**2)
   assert.equal(Math.max(...buf),255)
  }
 }
 for(const [i,entry] of [data.origin,data.bands[160],data.bands[52]].entries()){
  assert(Math.abs(entry[0]-data.split[i].reduce((v,w)=>v+w,0))<.001)
 }
}
async function drag(p,selector,mobile,from,to){
 const el=p.locator(selector)
 await el.evaluate(e=>e.scrollIntoView({block:'center'}))
 const box=await el.boundingBox()
 const point=f=>({x:box.x+box.width*(from[0]+f*(to[0]-from[0]))/224,y:box.y+box.height*(from[1]+f*(to[1]-from[1]))/224})
 if(mobile){
  const cdp=await p.context().newCDPSession(p)
  const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  await send('touchStart',[point(0)])
  for(const f of [.2,.45,.7,.95,1]){
   await p.waitForTimeout(38);await send('touchMove',[point(f)])
  }
  await p.waitForTimeout(80);await send('touchEnd',[]);await cdp.detach()
 }else{
  const a=point(0),b=point(1)
  await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:7});await p.mouse.up()
 }
}
// Fixed scores from the PyTorch run. The browser receives only the pixels.
async function verifyDigits(p){
 const file=JSON.parse(fs.readFileSync(path.join(base,'media','mnist.json'),'utf8'))
 assert.deepEqual(await p.evaluate(()=>digitData),file)
 assert.equal(file.testSize,10000)
 assert.deepEqual(file.snapshots.map(s=>[s.seen,s.correct]),[[0,1082],[1024,4299],[480000,9891]])
 assert.deepEqual(file.samples.map(s=>[s.index,s.label]),[[2,1],[0,7],[2018,1],[3808,7]])
 const expected=[
  [[1,10.81643],[1,14.11376],[1,99.79869]],
  [[5,10.91904],[7,13.55848],[7,99.99033]],
  [[9,11.03151],[3,12.54310],[7,50.42764]],
  [[1,11.18134],[1,12.62391],[8,92.90057]]
 ]
 const actual=await p.evaluate(()=>{
  const models=digitData.snapshots.map(s=>digitModel(s.weights))
  return digitData.samples.map(s=>models.map(net=>{
   const x=Float32Array.from(atob(s.pixels),v=>v.charCodeAt(0)/255)
   const {maps,scores,rank}=net(x)
   return [rank[0],scores[rank[0]],scores.reduce((a,b)=>a+b),maps.map(x=>x.length)]
  }))
 })
 actual.forEach((samples,i)=>samples.forEach(([top,score,total,shapes],j)=>{
  assert.equal(top,expected[i][j][0])
  assert(Math.abs(score-expected[i][j][1])<.001)
  assert(Math.abs(total-100)<1e-8)
  assert.deepEqual(shapes,[784,8*784,8*196,16*196,16*49])
 }))
}
async function digitExercise({p,press,same},width){
 const input=()=>p.locator('#digit-input').evaluate(c=>c.toDataURL())
 const map=()=>p.locator('#path-map').evaluate(c=>c.toDataURL())
 const mobile=width<=780
 await same('digit-guess','1')
 const one=await input()
 if([320,390,768,820,1280,1440].includes(width)){
  await drag(p,'#digit-pad',mobile,[135,36],[35,40])
  await same('digit-guess','7')
  assert.equal(await p.getAttribute('[data-ink="demo"]','aria-pressed'),'true')
  await drag(p,'#digit-pad',mobile,[35,40],[135,36])
  await same('digit-guess','1')
 }
 await press('#digit-tie')
 const tie=Number(await p.inputValue('#digit-length'))
 assert(tie>0&&tie<100)
 const [a,b]=await p.locator('#digit-ranks div:visible span').allTextContents()
 assert(Math.abs(parseFloat(a)-parseFloat(b))<10)
 await p.press('#digit-length','End');await same('digit-guess','7')
 await same('path-guess','猜 7')
 assert.equal(await p.inputValue('#path-length'),'100')
 assert.notEqual(await input(),one)
 await press('[data-ink="test"]')
 await press('[data-paper="3"]')
 await same('digit-guess','8')
 assert.match(await p.textContent('#digit-note'),/7.*92\.9%.*8/)
 await layout(p)
 await press('[data-ink="free"]')
 await same('digit-guess','—')
 await layout(p)
 if(![320,390,768,820,1280,1440].includes(width))return
 if(width===390)await verifyDigits(p)
 await drag(p,'#digit-pad',mobile,[135,36],[89,188])
 await same('digit-guess','1')
 const firstStroke=await input()
 await drag(p,'#digit-pad',mobile,[135,36],[35,40])
 await same('digit-guess','7')
 assert.notEqual(await input(),firstStroke)
 await press('#digit-undo')
 assert.equal(await input(),firstStroke)
 await press('[data-ink="demo"]')
 await same('digit-guess','7')
 await press('[data-ink="free"]')
 assert.equal(await input(),firstStroke)
 await press('#digit-clear')
 await same('digit-guess','—')
 assert(await p.isDisabled('#digit-undo'))
 assert.equal(await p.locator('#digit-bars .best').count(),0)
 await press('[data-ink="test"]')
 for(const [i,guess] of ['1','7','7','8'].entries()){
  await press('[data-paper="'+i+'"]')
  await same('digit-guess',guess)
  assert.equal(await input(),await p.locator('#test-image').evaluate(c=>c.toDataURL()))
  assert.equal(await input(),await p.locator('#path-input').evaluate(c=>c.toDataURL()))
 }
 for(const [i,guess] of ['1','1','8'].entries()){
  await press('[data-snapshot="'+i+'"]')
  assert.equal(await p.textContent('#digit-bars .best span'),guess)
  assert.equal(await p.textContent('[data-snapshot="'+i+'"] b'),guess)
  await same('digit-guess','8')
 }
 await press('[data-ink="demo"]')
 await press('[data-snapshot="0"]')
 await press('#see-fourth')
 await same('digit-guess','8')
 assert.equal(await p.getAttribute('[data-paper="3"]','aria-pressed'),'true')
 assert.equal(await p.getAttribute('[data-snapshot="2"]','aria-pressed'),'true')
 await press('[data-ink="demo"]')
 await press('[data-toy="1"]')
 const h=await p.locator('#toy-h').evaluate(c=>c.toDataURL())
 await press('[data-toy="7"]')
 assert.notEqual(await p.locator('#toy-h').evaluate(c=>c.toDataURL()),h)
 await press('[data-toy="mine"]')
 assert.equal(await input(),await p.locator('#toy-ink').evaluate(c=>c.toDataURL()))
 for(const [i,side] of [28,14,14,7].entries()){
  await press('[data-hop="'+i+'"]')
  assert.equal(await p.locator('#path-map').evaluate(c=>c.width),side)
  const before=await map()
  await press('#next-map')
  assert.notEqual(await map(),before)
 }
 await press('[data-hop="4"]')
 assert.equal(await p.textContent('#path-scores .best span'),'7')
 await p.press('#path-length','Home')
 await same('digit-guess','1')
 assert.equal(await input(),one)
 assert.equal(await p.textContent('#path-scores .best span'),'1')
 await press('#path-play')
 assert.equal(await p.inputValue('#path-step'),'0')
 await layout(p)
}
async function fieldSteps({p,press,same}){
 const expected=[9,12,15,18,19,20,23,24,25]
 const lab=p.locator('#receptive'),height=(await lab.boundingBox()).height
 await same('field-count','1 / 9')
 for(const [i,total] of expected.entries()){
  await press('#field-picks button:nth-child('+(i+1)+')')
  await same('field-count',(i+1)+' / 9')
  assert.equal(await p.textContent('#field-picks [aria-pressed=true]'),String(i+1))
  const prev=expected[i-1]||0
  assert.equal(await p.locator('#field-map .seen').count(),prev)
  assert.equal(await p.locator('#field-map .added').count(),total-prev)
  const marked=await p.locator('#field-map span').evaluateAll(cells=>cells.flatMap((e,j)=>e.textContent?[j%5,Math.floor(j/5)]:[]))
  const square=[]
  for(let y=0;y<3;y++)for(let x=0;x<3;x++)square.push(i%3+x,Math.floor(i/3)+y)
  assert.deepEqual(marked,square)
  assert((await p.textContent('#field-total')).endsWith('＝ '+total+' 格'))
  assert.equal(await p.isVisible('#field-jump'),i===8)
  assert(Math.abs((await lab.boundingBox()).height-height)<1,'field layout shifted at step '+(i+1))
 }
 await layout(p)
 await press('#field-jump');await same('field-extent','第 2 层 · 5 × 5')
 assert.equal(await p.evaluate(()=>document.activeElement.id),'field-depth')
 await p.press('#field-step','Home');await p.press('#field-step','ArrowRight')
 await same('field-total','原有 9 格 ＋ 新增 3 格 ＝ 12 格')
 assert.equal(await p.locator('#field-map .seen').filter({hasText:'•'}).count(),6)
 await press('#field-trace');await same('field-count','9 / 9')
 await press('#field-trace');await same('field-count','1 / 9')
}
async function exercise(browser,width){
 const {p,press,same,close}=await open(browser,width)
 try{
  await layout(p)
  await same('cat-value','98.7%')
  assert.deepEqual(await p.locator('#toc a[href^="#"]').evaluateAll(links=>links.map(a=>a.hash)),
   ['#first','#mnist','#train','#apply','#combine','#path','#layers','#scores','#cover'])
  await press('#contents');await layout(p);await press('#contents')
  await digitExercise({p,press,same},width)
  const sliderWidth=async()=>Math.round((await p.locator('#band').boundingBox()).width)
  const baseline=await sliderWidth()
  await press('[data-band="160"]');await same('cat-value','96.9%')
  assert.equal(await sliderWidth(),baseline)
  await press('[data-band="52"]');await same('cat-value','83.2%')
  await press('#step');await same('guess-h','30');await same('guess-v','10');await same('guess-w','30')
  await press('#learn');await same('guess-h','99');await same('guess-v','0');await same('guess-w','0')
  await press('[data-place="min"]');await same('remain','2.6%')
  await layout(p)
  if(![320,390,768,820,1280,1440].includes(width))return
  if(width===390)await verify(p)
  await p.press('#band','Home');await same('cat-value','98.7%')
  await press('[data-band="160"]')
  await drag(p,'#band-view',width<=780,[100,190],[100,82])
  assert(Math.abs(Number(await p.inputValue('#band'))-52)<=1)
  await press('[data-goal=v]');await same('guess-v','0')
  await press('#step');await press('#step');await same('guess-v','41')
  await press('#learn');await same('guess-v','99')
  await press('#clear-weights');await same('epoch-num','0 轮')
  await press('.more summary');await layout(p)
  await same('response','17.2');await same('sent','17.2')
  await press('[data-axis=v]');await same('response','0.6')
  assert.match(await p.textContent('#response-note'),/找横线.*胡须下方/)
  await press('[data-axis=h]');await press('[data-pick=below]')
  await same('response','-4.0');await same('sent','0.0')
  await press('[data-pick=hair]');await press('[data-axis=v]')
  await press('[data-pick=brow]');await same('sent','17.2')
  await press('[data-axis=h]');await same('sent','0.0')
  await press('[data-pick=below]');await same('response','-4.0');await same('sent','0.0')
  await p.press('#scan-photo','ArrowUp');await same('sent','17.2')
  await press('#scan-photo');assert.match(await p.getAttribute('#scan-photo','aria-label'),/第 14[2-7] 行/)
  await same('sum-score','166')
  await press('[data-window=gap]');await same('sum-score','116')
  await press('[data-window=lower]');await same('sum-score','166')
  await same('field-extent','第 1 层 · 3 × 3')
  await press('#field-play');await same('field-extent','第 8 层 · 17 × 17')
  await p.press('#field-depth','Home');await same('field-extent','原图 · 1 × 1')
  await fieldSteps({p,press,same})
  await press('#walk');await same('stage-title','分类前 · 13 × 13')
  await same('channels','共 1,000 张')
  const captures=new Set()
  for(let i=0;i<4;i++){
   await press('[data-stage="'+i+'"]')
   for(let j=0;j<3;j++){
    await press('[data-channel="'+j+'"]')
    const label=await p.getAttribute('#activation','aria-label')
    assert(label.includes('第 '+(1+data.stages[i].channels[j].index)+' 个通道'))
    captures.add(await p.evaluate(()=>$('activation').toDataURL()))
   }
  }
  assert.equal(captures.size,12)
  await same('total','98.72%')
  await press('[data-split="1"]');await same('total','96.92%')
  await press('[data-split="2"]');await same('total','83.17%')
  await press('[data-place=low]');await same('remain','98.3%')
  await drag(p,'#square-view',width<=780,[88,152],[112,112])
  await same('winner','彭布罗克柯基犬 33.0%')
  await same('remain','11.7%')
  for(let j=0;j<3;j++)await p.press('#square-view','ArrowRight')
  await same('remain','2.6%')
  await press('#theme');await press('footer summary');await layout(p)
 }finally{await close()}
}
async function play(browser){
 const {p,press,same,close}=await open(browser,1280)
 try{
  await p.emulateMedia({reducedMotion:'no-preference'})
  await press('#digit-play');await p.waitForFunction(()=>+$('digit-length').value>=5)
  await press('#digit-play')
  const paused=await p.inputValue('#digit-length')
  await p.waitForTimeout(250);assert.equal(await p.inputValue('#digit-length'),paused)
  await press('#digit-play');await p.press('#digit-length','End');await same('digit-guess','7')
  await press('#path-play');await p.waitForFunction(()=>+$('path-step').value===1)
  await press('[data-hop="2"]')
  await press('#learn');await p.waitForFunction(()=>+$('epoch').value>=1)
  await press('#learn')
  const was=await p.inputValue('#epoch')
  await p.waitForTimeout(520);assert.equal(await p.inputValue('#epoch'),was)
  await press('#learn');await p.press('#epoch','End');await same('guess-h','99')
  await press('#field-trace');await p.waitForFunction(()=>+$('field-step').value===1)
  await press('#field-trace');await p.waitForTimeout(1800);await same('field-count','2 / 9')
  await press('#field-trace');await press('#field-picks button:last-child');await same('field-trace','重播')
  await press('#field-trace');await same('field-count','1 / 9')
  await press('#field-play');await p.waitForFunction(()=>+$('field-depth').value>1)
  await press('#walk');await p.waitForFunction(()=>+$('depth').value===1)
  await press('[data-channel="2"]')
  await p.waitForTimeout(2400);assert.equal(await p.inputValue('#depth'),'1')
  await press('#walk');await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForTimeout(170);await press('#walk');await same('stage-title','分类前 · 13 × 13')
 }finally{await close()}
}
async function routes(browser){
 const {p,press,same,close}=await open(browser,390,true)
 const root=process.env.CNN_URL||'https://reader.test/chongming/'
 try{
  if(!process.env.CNN_URL)await p.route('**/*',r=>{
   const url=r.request().url(),name=new URL(url).pathname.split('/').pop()
   if(!url.startsWith(root)||!r.request().isNavigationRequest())return r.abort()
   return r.fulfill({path:path.join(base,name),contentType:'text/html;charset=utf-8'})
  })
  await p.goto(root+'features.html#context');await ready(p)
  await press('.chapter-end [href="cnn.html"]');await p.waitForURL(root+'cnn.html');await ready(p)
  for(const anchor of ['mnist','train','apply','combine','receptive','path','layers','scores','cover']){
   const url=root+'cnn.html?from=wx#'+anchor
   await p.goto(url);await ready(p)
   assert.equal(p.url(),url)
   const r=await p.locator('#'+anchor).boundingBox()
   assert(r.y>0&&r.y<140,anchor+' y='+r.y)
  }
  await press('[data-place=middle]');await same('remain','11.7%')
  await press('[data-ink="free"]')
  await drag(p,'#digit-pad',true,[135,36],[89,188])
  await same('digit-guess','1')
  await press('#checkpoints a[href="#digit-sources"]')
  await p.waitForURL(root+'cnn.html?from=wx#digit-sources')
  assert(await p.locator('#digit-sources').evaluate(e=>e.open))
  await p.reload();await ready(p);await same('remain','98.3%')
  await press('[data-ink="free"]');await same('digit-guess','—')
  await press('.chapter-end [href="features.html#context"]')
  await p.waitForURL(root+'features.html#context');await ready(p)
  for(const name of ['index','edges','convolution','features']){
   await p.goto(root+name+'.html');await ready(p)
   await press('#contents');await press('#toc [href="cnn.html"]')
   await p.waitForURL(root+'cnn.html');await ready(p);await same('cat-value','98.7%')
  }
 }finally{await close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']})
 try{
  if(!process.env.CNN_URL){
   for(const width of process.env.WIDTHS?process.env.WIDTHS.split(',').map(Number):widths){
    await exercise(browser,width);console.log('PASS cnn',width)
   }
   await play(browser);console.log('PASS motion, pause, seek, reduced motion')
  }
  await routes(browser);console.log('PASS menu links, sharing and reset')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

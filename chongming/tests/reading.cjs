// Standalone/offline, no remote services. Optional argument selects one chapter.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const widths=[320,360,375,390,414,430,451,476,525,768,781,820,990,1280,1440]
const route='https://reader.test/chongming/'
const chapters={
 async grounding({p,select,tap,value,data}){
  const {qwen,dino,yolo,cut}=data
  const photo=fs.readFileSync(path.join(__dirname,'..','media','courtyard.webp'))
  assert.equal(require('node:crypto').createHash('sha256').update(photo).digest('hex'),data.imageSha256)
  const detection=JSON.parse(read('media/detection.json'))
  assert.deepEqual(yolo,[0,2,detection.candidates.findIndex(row=>row.box[2]<500)].map(i=>detection.candidates[i].box))
  assert.equal(cut,.35)
  for(const v of Object.values(dino))assert(v.hits.every(hit=>hit.score>cut))
  const answer=k=>k==='cats'?JSON.parse(qwen[k].a.split('\n').slice(1,-1).join('\n')).map(row=>row.bbox_2d):JSON.parse(qwen[k].a)
  const normalized=a=>a.map(v=>v/1000)
  const pixels=a=>a.map((v,i)=>v/(i%2?detection.height:detection.width))
  // Verify all four borders at the expected image positions, independent of labels.
  const checkFrame=async(id,box)=>{
   const ok=await p.evaluate(({id,box})=>{
    const c=document.getElementById(id).getContext('2d'),{width:w,height:h}=c.canvas
    const [l,t,r,b]=box.map((v,i)=>v*(i%2?h:w)),x=(l+r)/2,y=(t+b)/2
    return [[l,y],[r,y],[x,t],[x,b]].every(([u,v])=>{
     const [red,green,blue]=c.getImageData(Math.min(w-1,u),Math.min(h-1,v),1,1).data
     return red===255&&green===223&&blue===99
    })
   },{id,box})
   assert(ok,id+' '+JSON.stringify(box))
  }
  for(const [k,n] of [['behind',2],['orange',0],['middle',1]]){
   assert((await value('clue')).includes(qwen[k].q.slice(5).split('。')[0]))
   await select('cat',(n+1)%3)
   assert.match(await value('match-note'),/黄框外/)
   await select('cat',n)
   assert.match(await value('match-note'),/黄框内/)
   await checkFrame('hunt',normalized(answer(k)))
   await tap('#another')
   assert.equal(await p.locator('[data-cat][aria-pressed=true]').count(),0)
  }
  await tap('#hunt')
  assert.match(await value('match-note'),/黄框外/)
  await p.locator('[data-cat="2"]').press('Enter')
  assert.match(await value('match-note'),/黄框内/)
  assert.deepEqual(await p.locator('[data-side] b').allTextContents(),answer('behind').map(String))
  for(const i of [0,1,2,3]){
   await select('side',i)
   assert.equal(Number(await value('scale-x')),answer('behind')[i>=2?2:0])
   if(i)assert.equal(Number(await value('scale-y')),answer('behind')[i===3?3:1])
  }
  await checkFrame('plot',normalized(answer('behind')))
  await select('side',0);await tap('#trace')
  if(await p.evaluate(()=>reduced.matches)){
   for(const n of [1,2,3,0]){
    assert.equal(await p.locator('[data-side][aria-pressed=true]').getAttribute('data-side'),String(n))
    assert.equal(await value('trace'),n===3?'回到第一步':'下一步')
    if(n===3)await checkFrame('plot',normalized(answer('behind')))
    if(n)await tap('#trace')
   }
   await tap('#finish')
  }else{
   await p.waitForTimeout(100)
   assert(await p.evaluate(()=>{
    const canvas=document.getElementById('plot'),before=canvas.toDataURL()
    document.getElementById('trace').click()
    return before===canvas.toDataURL()
   }))
   const paused=await value('draw-note')
   await p.waitForTimeout(1600)
   assert.equal(await value('draw-note'),paused)
   await tap('#trace');await tap('#finish')
  }
  await checkFrame('plot',normalized(answer('behind')))
  for(const k of ['black','behind','pot']){
   await select('phrase',k)
   assert.equal(await value('reply-box'),qwen[k].a)
   await checkFrame('relation',normalized(answer(k)))
  }
  assert.deepEqual(answer('black').map((v,i)=>v-answer('behind')[i]),[0,1,0,0])
  for(const [k,n] of [['cats',3],['door',1],['behind',1]]){
   await select('aim',k)
   for(const model of ['yolo','dino','qwen']){
    await select('engine',model)
    const boxes=model==='yolo'?(k==='door'?[]:yolo.map(pixels)):model==='dino'?dino[k].hits.map(x=>pixels(x.box)):(k==='cats'?answer(k):[answer(k)]).map(normalized)
    assert.equal(boxes.length,model==='yolo'?k==='door'?0:3:n)
    for(const b of boxes)await checkFrame('comparison',b)
    if(k==='door'&&model==='yolo')assert.match(await value('model-note'),/类别表里没有/)
    if(model==='dino')assert((await value('model-input')).includes(dino[k].q))
   }
  }
  assert.equal(qwen.behind.q.replace('后面','里面'),qwen.inside.q)
  assert.equal(qwen.inside.a,qwen.behind.a)
  assert.equal(await value('out-in'),qwen.inside.a)
  assert.equal(await value('out-back'),qwen.behind.a)
  assert.equal(await value('dog-answer'),qwen.dog.a)
  await checkFrame('check-photo',normalized(answer('behind')))
  for(const k of ['both','back']){
   await select('check',k)
   assert.match(await value('check-note'),/石板/)
   assert.equal(await p.locator('#zoom').getAttribute('aria-pressed'),'true')
   await tap('#zoom')
  }
  const log=await value('observations')
  for(const row of Object.values(qwen))assert(log.includes(row.a))
 },
 async multimodal({p,select,tap,range,value,data}){
  const {runs,samples}=data,original=JSON.parse(read('media/vlm.json'))
  for(const [i,j] of [[0,0],[3,1],[4,3]]){
   assert.equal(runs[i].a,original.answers[j].a)
   assert.equal(runs[i].q,original.answers[j].q)
  }
  assert.equal(samples.length,216)
  assert(samples.every(v=>v.length===8&&v.every(Number.isFinite)))
  for(const r of runs){
   assert.equal(r.tokens.join(''),r.q)
   assert.equal(r.steps.at(-1)[0],'<|im_end|>')
   assert.equal(r.steps.slice(0,-1).map(t=>t[0]).join(''),r.a)
   assert.equal(r.grid[0]*r.grid[1],r.image*4)
   assert.equal(r.length,r.tokens.length+10+r.image)
  }
  for(const s of [1,2,0]){
   await select('shot',s)
   await p.waitForFunction(a=>document.getElementById('shot-answer').textContent.endsWith(a),runs[s].a)
   assert.equal(await value('fixed-query'),runs[s].q)
  }
  for(const g of [0,1,2])await select('grid',g)
  assert.match(await value('patch-count'),/216/)
  await tap('#patch-map')
  const old=await value('samples')
  await p.locator('#patch-map').press('ArrowRight')
  assert.notEqual(await value('samples'),old)
  const [row,col]=(await value('vector-pos')).match(/\d+/g).map(Number)
  assert.deepEqual(await p.locator('#samples span').allTextContents(),samples[(row-1)*18+col-1].map(n=>n.toFixed(3)))
  for(const k of [3,0]){
   await select('task',k)
   assert.equal(await value('question-list'),runs[k].q)
   assert.equal(await value('full-q'),runs[k].q)
   await tap('#forward');assert.equal(await value('spoken'),runs[k].steps[0][0])
   await range('seek',k===3?7:4)
   assert.match(await value('token-note'),k===3?/黑白/:/三/)
   await tap('#rewind');await tap('#play-sequence')
   if(await p.evaluate(()=>reduced.matches)){
    assert.equal(await value('spoken'),runs[k].a)
    assert(await p.locator('#forward').isDisabled())
   }else{
    await tap('#play-sequence')
    const paused=await value('spoken')
    await p.waitForTimeout(810)
    assert.equal(await value('spoken'),paused)
   }
  }
  await select('replay',3)
  assert.equal(await value('question-list'),runs[3].q)
  assert.match(await value('family-prob'),/91.7%/)
  for(const i of [0,1]){
   await select('proof',i)
   assert.equal(await value('family-text'),runs[4].a)
   assert(await p.locator('#family-full').isVisible())
  }
 },
 async clip({p,select,tap,range,value,data}){
  const {visual,text}=data
  assert.equal(visual.length,4);assert.equal(text.length,7)
  for(const vector of [...text,...visual]){
   assert.equal(vector.length,512)
   assert(Math.abs(Math.hypot(...vector)-1)<1e-5)
  }
  for(const j of [0,1,2]){
   await select('query',j)
   assert.equal(await value('search-text'),data.labels[j])
   assert(await p.evaluate(i=>document.querySelectorAll('#album img')[i].src===document.getElementById('match').src,j))
  }
  const board=p.locator('#board button')
  await tap('#board-reset');await board.first().tap();assert.match(await value('board-note'),/再看/)
  for(const i of [1,5,6])await board.nth(i).tap()
  assert.match(await value('board-note'),/三张/)
  await tap('#board-reset');await tap('#show-pairs')
  assert.equal(await p.locator('#board [aria-pressed=true]').count(),3)
  for(const n of [0,90,180]){
   await select('angle',n)
   assert((await value('cosine')).endsWith((1-n/90).toFixed(2)))
  }
  await range('turn-text',60);assert.match(await value('cosine'),/0.50/)
  const tiger=()=>p.locator('#ranks .rank').nth(1).locator('span').last().textContent()
  await select('set',0)
  assert.equal(await tiger(),'0.4109')
  assert.match(await value('choice-note'),/8[01]\.\d+%/)
  await select('set',1);assert.equal(await tiger(),'0.4109')
  assert.match(await value('choice-note'),/0.30%/)
  for(const j of [5,6]){
   await select('stripe',j)
   assert.match(await p.locator('.garment.selected').textContent(),/横纹/)
   for(const [i,v] of [visual[1],visual[3]].entries()){
    const n=text[j].reduce((s,x,k)=>s+v[k]*x,0)
    assert((await p.locator('.garment').nth(i).textContent()).includes(n.toFixed(4)))
   }
  }
 },
 async attention({p,select,tap,range,value,data}){
  const {tokens,rows,top}=data
  assert.equal(tokens.join(''),'小猫趴在窗台上，它在晒太阳。')
  assert.equal(rows.length,24)
  for(const layer of rows){
   assert.equal(layer.length,14)
   for(const matrix of layer){
    assert.equal(matrix.length,tokens.length)
    matrix.forEach((row,i)=>{
     assert.equal(row.length,i+1)
     assert(row.every(x=>x>=0&&x<=100))
     assert(Math.abs(100-row.reduce((x,y)=>x+y))<.5)
    })
   }
  }
  await select('refer',0);await tap('#show-wires')
  assert(await p.locator('#threads').isVisible())
  assert.deepEqual(await p.locator('#thread-view .high').allTextContents(),['猫81.3%'])
  await tap('#show-wires')
  for(const n of [1,7,9,11]){
   await range('cursor',n)
   assert.equal(await p.locator('.blocked').count(),11-n)
   assert.equal(await p.locator('#past .active').textContent(),tokens[n-1])
  }
  for(let n=0;n<=100;n+=5){
   await range('fraction',n)
   assert.equal(await p.locator('#blend-lines .dest').textContent(),String((20*(100-n)+80*n)/100))
  }
  await select('head',14)
  assert.deepEqual(await p.locator('#heads-view .high').allTextContents(),['台上35.4%','，35.4%'])
  await range('layer',24);await range('head',13)
  assert.match(await value('head-note'),/第 24 层第 13 个头/)
  await select('head',6)
  await tap('#run-layers');await tap('#jump')
  assert.equal(await p.locator('#layers .lit').count(),24)
  assert.equal(await value('next-word'),top[0][0])
  assert.equal(await p.locator('#result .meter').count(),4)
 },
 async language({p,select,tap,data,value}){
  for(const i of [1,0]){
   await select('pet',i);await tap('#reveal')
   const {top}=data.prompts[i]
   assert.equal(await value('ending'),top[0][1])
   await select('odds',i)
   assert.deepEqual(await p.locator('.meter>span').allTextContents(),[...top.map(t=>t[1]),'其余合计'])
   const sum=await p.locator('.meter i').evaluateAll(b=>b.reduce((a,i)=>a+parseFloat(i.style.width),0))
   assert(Math.abs(sum-100)<.001)
  }
  for(const i of [1,2,0]){
   await select('split',i)
   assert.equal(await value('chunks'),await value('whole'))
   await select('piece',2)
   assert((await value('piece-id')).includes(String(data.pieces[i][2][0])))
  }
  for(const i of [1,0]){
   await select('branch',i)
   const path=data.branches[i],sentence=n=>data.start+path.slice(0,n).map(t=>t[1]).join('')
   assert.equal(await value('sentence'),sentence(1))
   await tap('#one');assert.equal(await value('sentence'),sentence(2))
   await tap('#play')
   if(await p.evaluate(()=>reduced.matches)){
    assert.equal(await value('sentence'),sentence(path.length))
    assert(await p.locator('#play').isDisabled())
   }else{
    await tap('#play');assert.equal(await value('play'),'连续写')
    assert.equal(await value('sentence'),sentence(3))
   }
   await tap('#again');assert.equal(await value('sentence'),sentence(1))
  }
  assert((await value('blind')).endsWith('黑色'))
  assert(await p.locator('#proof').isHidden())
  await tap('#turn');assert(await p.locator('#proof').isVisible());await tap('#turn')
 },
 async vlm({p,select,value,data}){
  assert.equal(data.parameters,2127532032)
  for(const k of [1,3,0]){
   await select('ask',k)
   assert.equal(await value('question'),data.answers[k].q)
   assert.equal(await value('answer'),data.answers[k].a)
  }
  await select('claim',2);assert.match(await value('why'),/推测/)
  await select('prompt',4);assert.equal(await value('prompt-answer'),data.answers[4].a)
  await select('job',1)
  assert(await p.evaluate(()=>ctx('tools-view').getImageData(940,393,1,1).data[1]>155))
  await select('job',2);assert((await value('job-note')).includes(data.answers[1].a))
  for(const i of [1,2,1,0]){
   await select('verse',i)
   assert.equal(await value('verse'),i?data.answers[5].a:'')
   assert.equal(await p.locator('#verse mark').count(),+(i===2))
  }
 },
}
async function check(browser,slug){
 const file=read(slug+'.html'),data=JSON.parse(read('media/'+slug+'.json'))
 assert(file.includes(JSON.stringify(data).replace(/</g,'\\u003c')))
 assert(!file.includes('{{')&&!file.includes('<!--reading-links-->'))
 const issues=[]
 const p=await browser.newPage({hasTouch:true,viewport:{width:390,height:860},reducedMotion:'reduce'})
 p.setDefaultTimeout(4500)
 p.on('pageerror',e=>issues.push(e.message))
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,100))})
 await p.route('**/*',r=>{
  if(r.request().url()===route+slug+'.html')return r.fulfill({body:file,contentType:'text/html'})
  issues.push(r.request().url().slice(0,100));return r.abort()
 })
 await p.goto(route+slug+'.html')
 await p.waitForSelector('body[data-ready="1"]')
 const value=id=>p.locator('#'+id).textContent()
 const tap=s=>p.locator(s).tap()
 const select=async (k,v)=>{
  const s='[data-'+k+'="'+v+'"]'
  await tap(s)
  assert.equal(await p.locator(s).getAttribute('aria-pressed'),'true')
 }
 const range=async(id,v)=>p.locator('#'+id).evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},v)
 const run=()=>chapters[slug]({p,value,tap,select,range,data})
 assert.equal(await p.locator('section').count(),5)
 assert.equal(await p.locator('#toc a[href^="#"]').count(),5)
 await tap('#contents');await p.keyboard.press('Escape');assert(await p.locator('#toc').isHidden())
 await run()
 await p.evaluate(()=>document.querySelectorAll('details').forEach(x=>x.open=true))
 for(const width of widths){
  await p.setViewportSize({width,height:812})
  const overflow=await p.evaluate(()=>{
   const els=[document.documentElement,...document.querySelectorAll('header,main,section,.lab,button,.lead,.tokens,.meter,.actions,.chapter-end')]
   return els.filter(e=>e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>innerWidth+1).map(e=>[e.id||e.className||e.textContent.slice(0,10),e.clientWidth,e.scrollWidth])
  })
  assert.deepEqual(overflow,[],slug+' '+width+' '+JSON.stringify(overflow))
 }
 await tap('#theme');assert.equal(await p.locator('html').getAttribute('data-theme'),'dark')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await run()
 const links=await p.locator('a').evaluateAll(as=>as.map(a=>a.getAttribute('href')))
 for(const link of links){
  if(link.startsWith('#'))assert.equal(await p.locator(link).count(),1)
  if(/^[a-z-]+\.html/.test(link))assert(fs.existsSync(path.join(__dirname,'..',link.split('#')[0])))
 }
 assert.deepEqual(issues,[])
 await p.close()
 console.log(slug,'OK',widths.length,'widths, light/dark, touch, offline, sources, lesson-specific interactions')
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']})
 try{for(const slug of process.argv[2]?[process.argv[2]]:Object.keys(chapters))await check(browser,slug)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict')
const body=require('node:fs').readFileSync(path.resolve(__dirname,'..','training-data.html'))
const url='https://reader.test/training-data.html'
const widths=[320,360,375,390,414,430,451,476,525,768,781,820,990,1280,1440]
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  const errors=[]
  const open=async(width,animated=false)=>{
   const p=await browser.newPage({viewport:{width,height:844},hasTouch:true,locale:'zh-CN',reducedMotion:animated?'no-preference':'reduce'})
   p.setDefaultTimeout(5000)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',req=>{if(req.url()!==url&&!req.url().startsWith('data:'))errors.push(req.url())})
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body}):r.abort())
   await p.goto(url);await p.waitForSelector('body[data-ready="1"]')
   return p
  }
  const p=await open(390)
  assert.equal(await p.locator('#toc a[href^="#"]').count(),5)
  assert.equal(await p.locator('.chapter-end a').first().getAttribute('href'),'grounding.html')
  assert.equal(await p.locator('#toc a[href="training-data.html"]').count(),0)
  const txt=selector=>p.textContent(selector)
  assert.equal(await txt('#reply'),'猫')
  assert.equal(await p.getAttribute('[data-scene="0"]','aria-pressed'),'true')
  await p.tap('[data-scene="1"]')
  assert.equal(await txt('#reply'),'兔子')
  assert.equal(await p.getAttribute('[data-probe="1"]','aria-pressed'),'true')
  const a=await txt('#original-means')
  await p.tap('[data-probe="0"]');assert.notEqual(await txt('#original-means'),a)
  await p.tap('[data-scene="0"]');assert.equal(await txt('#reply'),'猫')
  const hash=()=>p.evaluate(()=>document.querySelector('#cat-train canvas').toDataURL())
  const old=await hash()
  await p.tap('#cover');assert.notEqual(await hash(),old)
  await p.tap('#cover');assert.equal(await hash(),old)
  assert.equal(await txt('#old-score'),'答对 4 / 4')
  await p.tap('#exchange');assert.equal(await p.isVisible('#second-row'),true)
  assert.equal(await txt('#swap-score'),'答对 0 / 4')
  await p.tap('#answers summary')
  await p.tap('#reveal')
  assert.equal(await p.locator('#before .correct').count(),1)
  await p.tap('details.sets summary')
  await p.tap('#sources summary')
  // Independently compute the class means and all distances from the unlabelled RGB buffers.
  const modelCheck=await p.evaluate(()=>{
   const check=(b,message)=>{if(!b)throw Error(message)}
   const held=[...exams.flat(),...general].map(t=>t.frame.pixels)
   for(let k=0;k<16;k++){
    const data=dataset(k),means=train(data)
    check(data.every(g=>g.length===4),'class balance')
    for(const f of data.flat())check(!held.some(a=>a.every((v,i)=>f.pixels[i]===v)),'overlap')
    for(const pixels of held){
     const rms=data.map(group=>{
      let total=0
      for(let i=0;i<4*72*48;i+=4)for(let channel=0;channel<3;channel++){
       const j=i+channel
       const m=group.reduce((acc,f)=>acc+f.pixels[j],0)/4
       total+=Math.pow(pixels[j]-m,2)
      }
      return Math.sqrt(total/(3*72*48))
     })
     const out=predict(means,{pixels})
     check(rms.every((v,i)=>Math.abs(v-out.distances[i])<1e-8),'rms')
     check(out.choice===rms.indexOf(Math.min(...rms)),'choice')
    }
   }
   return held.length*16
  })
  assert.equal(modelCheck,160)
  let prev=0
  for(let i=0;i<16;i++){
   const mask=i^(i>>1),n=mask.toString(2).replaceAll('0','').length
   if(i)await p.tap('[data-pair="'+Math.log2(mask^prev)+'"]')
   prev=mask
   assert.equal(await txt('#swaps'),'已对调 '+n+' / 4 对')
   for(const [key,correct] of [['a',n<=2?4:0],['b',n>=2?4:0]]){
    assert.equal(await txt('#right-'+key),'答对 '+correct+' / 4')
    assert.equal(await p.locator('#current-'+key+' .correct').count(),correct)
   }
   assert.equal(await p.locator('#after .correct').count(),n===2?2:1)
   assert.equal(await p.locator('#training [aria-pressed=true]').count(),n)
  }
  for(const value of [15,0,3]){
   await p.tap('[data-mix="'+value+'"]')
   assert.equal(await p.getAttribute('[data-mix="'+value+'"]','aria-pressed'),'true')
  }
  console.log('16 background combinations, 160 independent predictions, review mode, touch OK')
  for(const width of widths){
   await p.setViewportSize({width,height:844})
   const overflow=await p.evaluate(()=>{
    const bad=[]
    for(const el of document.querySelectorAll('html,main,header,section,.spread,.paper,.lead,.lab,.tiles,.actions,button,details,footer,canvas,.marks,figcaption,.verdict-row,.group-title')){
     const r=el.getBoundingClientRect()
     if(!r.width)continue
     if(r.left< -1||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+1)bad.push([el.tagName,el.id||el.className,r.left,r.right,el.clientWidth,el.scrollWidth])
    }
    return bad
   })
   assert.deepEqual(overflow,[],width+'px overflow '+JSON.stringify(overflow))
   for(const id of ['#before','#after']){
    const offsets=await p.evaluate(id=>Array.from(document.querySelectorAll(id+' b'),(el,i)=>el.getBoundingClientRect().x-document.querySelectorAll('#windows canvas')[i].getBoundingClientRect().x),id)
    assert.deepEqual(offsets,[0,0])
   }
   await p.click('#theme')
  }
  await p.click('#contents');await p.keyboard.press('Escape');assert.equal(await p.isVisible('#toc'),false)
  await p.click('#contents');await p.click('#toc a[href="#lab"]');assert.equal(p.url(),url+'#lab')
  await p.locator('[data-mix="0"]').press('Enter')
  assert.equal(await txt('#right-b'),'答对 0 / 4')
  await p.reload();await p.waitForSelector('body[data-ready="1"]')
  assert.equal(await txt('#swaps'),'已对调 0 / 4 对')
  assert.equal(await p.isVisible('#last-result'),false)
  await p.close()
  const q=await open(1280,true)
  for(const value of [1,0,1])await q.click('[data-scene="'+value+'"]')
  await q.waitForFunction(()=>!timers.has('scene'))
  assert.equal(await q.evaluate(()=>$('hero').toDataURL()===exams[1][0].frame.art.toDataURL()),true)
  await q.click('#first a[href="#sources"]')
  assert.equal(await q.isVisible('#sources p'),true)
  await q.close()
  assert.deepEqual(errors,[])
  console.log(widths.length+' widths from 320 to 1440, themes, navigation, keyboard, reset, motion, disclosure and offline test OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

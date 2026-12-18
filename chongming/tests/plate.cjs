// Exercise the private chapter link without a network, including touch and motion preferences.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const html=fs.readFileSync(path.resolve(__dirname,'../plate.html'),'utf8')
async function check(browser,width){
 const phone=width<780
 const p=await browser.newPage({viewport:{width,height:phone?740:900},hasTouch:phone,isMobile:phone,offline:true,reducedMotion:'no-preference'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(3500)
 const press=id=>phone?p.tap('#'+id):p.click('#'+id)
 const time=async()=>Number(await p.inputValue('#sample-time'))
 const go=ms=>p.evaluate(t=>{
   const bar=document.getElementById('sample-time')
   bar.value=t;bar.dispatchEvent(new Event('input'))
 },ms)
 const advance=ms=>p.waitForFunction(ms=>+document.getElementById('sample-time').value>ms,ms)
 const frozen=async()=>{
   const before=await time()
   await p.waitForTimeout(230)
   assert.equal(await time(),before)
 }
 try{
  await p.setContent(html)
  await p.waitForSelector('body[data-ready]')
  assert(await p.isHidden('#proof'))
  assert(await p.isHidden('#case-other'))
  assert((await p.locator('#plate-question').boundingBox()).y>50)
  assert.equal(await p.locator('.case-path tbody tr:visible').count(),1)
  assert((await p.innerText('#case-note')).includes('每 16 格只留 1 格'))
  await press('compare-plates')
  assert(await p.isVisible('#case-other'))
  assert(await p.isHidden('#proof'))
  assert.equal(await p.getAttribute('#compare-plates','aria-expanded'),'true')
  // Inspect the full image data embedded for each plate, independently of
  // the yellow highlights and the equal-size crops used on the page.
  const differences=await p.evaluate(async()=>{
   const data={}
   for(const stage of ['ref','lr','out'])for(const n of [8,3]){
    const img=document.getElementById('case-'+stage+n)
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=img.naturalWidth;canvas.height=img.naturalHeight
    const ctx=canvas.getContext('2d')
    ctx.drawImage(img,0,0)
    data[stage+n]=new Uint32Array(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer)
   }
   for(const n of [8,3])for(let y=0;y<24;y++)for(let x=0;x<72;x++){
    if(data['lr'+n][y*72+x]!==data['ref'+n][(4*y+2)*288+4*x+2])throw Error('Unexpected sample')
   }
   return ['ref','lr','out'].map(stage=>data[stage+8].filter((v,i)=>v!==data[stage+3][i]).length)
  })
  assert.deepEqual(differences,[150,0,0])
  await press('reveal')
  // Wait for the move from the example down to the film before using its controls.
  await p.waitForFunction(()=>Math.abs(document.getElementById('proof').getBoundingClientRect().top-69)<2)
  await advance(150)
  await press('sample-play');await frozen()
  await press('sample-next')
  assert.equal(await p.getAttribute('#sampling','data-step'),'2')
  await p.focus('#sample-time')
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.getAttribute('#sampling','data-step'),'3')
  await p.keyboard.press('ArrowLeft')
  assert.equal(await p.getAttribute('#sampling','data-step'),'2')
  await p.keyboard.press('Home');assert.equal(await time(),0)
  await p.keyboard.press('End');assert.equal(await time(),11900)
  await press('sample-play');await advance(100)
  await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(140);await frozen()
  const paused=await time()
  await p.evaluate(()=>document.getElementById('proof').scrollIntoView())
  await advance(paused+90)
  const r=await p.locator('#sample-time').boundingBox(),y=r.y+r.height/2
  if(phone)await p.touchscreen.tap(r.x+r.width*.62,y)
  else{
   await p.mouse.move(r.x+10,y);await p.mouse.down()
   await p.mouse.move(r.x+r.width*.62,y,{steps:7});await p.mouse.up()
  }
  assert(Math.abs(await time()/11900-.62)<.05)
  await frozen()
  await press('theme')
  await press('sample-play')
  await advance(7600)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>document.getElementById('sample-play-label').textContent==='上一步')
  assert.equal(await time(),11900)
  await press('sample-next')
  assert.equal(await p.getAttribute('#sampling','data-step'),'1')
  await frozen()
  await p.locator('#more-methods summary').click()
  for(const method of ['point','shift','area']){
   await press(method)
   // One gap on the upper stroke, then the entire upper stroke, then both.
   const capture=async t=>{
    await go(t)
    return p.evaluate(()=>{
     const c=document.getElementById('sample-film').getContext('2d')
     const px=(x,y)=>c.getImageData(x*3,y*3,1,1).data[0]
     // x=399 belongs both to the original line and the first sampled cell.
     return [px(399,56),px(399,72),px(399,112)]
    })
   }
   if(method==='point'){
    assert.deepEqual(await capture(1350),[252,252,252])
    assert.deepEqual(await capture(7000),[32,252,252])
    assert.deepEqual(await capture(9340),[32,32,252])
    assert.deepEqual(await capture(11900),[32,32,32])
   }else{
    const color=method==='shift'?252:87
    assert.deepEqual(await capture(1350),[32,32,32])
    assert.deepEqual(await capture(3300),[color,32,32])
    assert.deepEqual(await capture(5030),[color,color,32])
    assert.deepEqual(await capture(7130),[color,color,color])
   }
   // Recompute the two output chips for all twelve bands from source pixels.
   const results=await p.evaluate(method=>{
    const film=document.getElementById('sample-film'),c=film.getContext('2d')
    const bar=document.getElementById('sample-time')
    const src=document.createElement('canvas').getContext('2d')
    src.drawImage(document.getElementById('plate8'),0,0)
    const rows=[]
    const point=method==='point',span=point?1590:1320
    for(const t of (point?[7540,9660]:[3650,5280]))for(let step=0;step<6;step++){
      bar.value=t+span*(step+.5)/6;bar.dispatchEvent(new Event('input'))
      const row=+film.dataset.row
      rows.push(row)
      for(let i=0;i<2;i++){
       const patch=src.getImageData(216+4*i,row*4,4,4).data
       const kept=c.getImageData(3*(182+116*i),3*163,1,1).data
       for(let ch=0;ch<3;ch++){
        const expected=method==='area'?Math.round(patch.filter((_,j)=>j%4===ch).reduce((v,n)=>v+n,0)/16):patch[4*(point?10:11)+ch]
        if(kept[ch]!==expected)throw Error('wrong sample '+method+' '+row+' '+i)
       }
      }
    }
    return rows
   },method)
   assert.deepEqual(results,[5,6,7,8,9,10,12,13,14,15,16,17])
   await frozen()
  }
  assert(await p.evaluate(()=>$('case-out3').src===$('case-out8').src&&$('out3').src!==$('out8').src))
  await p.locator('#more-methods summary').click()
  await p.waitForFunction(()=>document.getElementById('sampling').dataset.method==='point')
  await p.locator('#more-methods summary').click()
  await p.emulateMedia({reducedMotion:'no-preference'})
  await press('shift');await advance(110)
  await press('area');await press('point');await advance(110)
  assert.equal(await p.getAttribute('#sampling','data-method'),'point')
  await press('retry');await frozen()
  assert(await p.isVisible('#case-other'))
  await press('compare-plates')
  assert(await p.isHidden('#case-other'))
  await press('reveal');await advance(170)
  assert.equal(await p.getAttribute('#sampling','data-step'),'1')
  if(phone){
   await p.waitForFunction(()=>document.getElementById('sample-play-label').textContent==='重播',null,{timeout:17000})
   assert.equal(await time(),11900)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',width,'playback, seeking, one gap, upper and lower strokes, 3 × 12 bands, reduced motion, restart')
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{for(const w of [1280,390])await check(browser,w)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

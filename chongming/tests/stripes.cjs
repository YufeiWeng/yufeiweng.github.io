const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
const audit=require('../media/audit.json').entries
const hash=data=>createHash('sha256').update(Buffer.from(data)).digest('hex')

async function verifyImages(page){
 // Decode the actual embedded images. Recompute every input pixel from both
 // originals, independently of the generator and the displayed example patch.
 const {images,patches,mean}=await page.evaluate(()=>{
  const images={}
  for(const key of ['horizontal','vertical','input','sr']){
   const img=pics['shirt-'+key],c=document.createElement('canvas')
   c.width=img.naturalWidth;c.height=img.naturalHeight
   const g=c.getContext('2d')
   g.drawImage(img,0,0)
   const data=g.getImageData(0,0,c.width,c.height).data
   images[key]={size:[c.width,c.height],rgb:[...data.filter((_,i)=>i%4!==3)]}
  }
  const color=(side,x,y)=>Array.from(ctx('fabric-'+side).getImageData(x,y,1,1).data.slice(0,3))
  const patches=['left','right'].map(side=>Array.from({length:16},(_,i)=>color(side,16+32*(i%4),16+32*Math.floor(i/4))))
  return {images,patches,mean:color('mean',64,64)}
 })
 const {horizontal,vertical,input,sr}=images
 assert.equal(horizontal.rgb.filter((v,i)=>i%3===0&&v!==vertical.rgb[i]).length,1056)
 assert.deepEqual(mean,[144,165,185])
 for(const [i,dir] of ['horizontal','vertical'].entries()){
  const source=images[dir],record=audit[dir]
  assert.deepEqual(source.size,[96,96])
  assert.deepEqual(input.size,[24,24])
  assert.deepEqual(sr.size,source.size)
  assert.equal(hash(source.rgb),record.reference_rgb)
  assert.equal(hash(input.rgb),record.input_rgb)
  assert.equal(hash(sr.rgb),record.output_rgb)
  for(let y=0;y<24;y++)for(let x=0;x<24;x++){
   const sums=[0,0,0]
   for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const p=3*((4*y+row)*96+4*x+col)
    if(x===11&&y===12){
     const color=patches[i][row*4+col],n=i===0?row:col
     assert.deepEqual(color,source.rgb.slice(p,p+3))
     assert.deepEqual(color,n===1||n===2?[35,78,124]:[253,252,246])
    }
    for(let k=0;k<3;k++)sums[k]+=source.rgb[p+k]
   }
   const q=3*(y*24+x)
   assert.deepEqual(sums.map(v=>Math.round(v/16)),input.rgb.slice(q,q+3))
   if(x===11&&y===12)assert.deepEqual(mean,input.rgb.slice(q,q+3))
  }
 }
}
async function test(browser,width){
 const touch=width<=780,reduce=width===320||width===781
 const page=await browser.newPage({viewport:{width,height:width===320?640:844},isMobile:touch,hasTouch:touch,offline:true,
  colorScheme:width===781?'dark':'light',reducedMotion:reduce?'reduce':'no-preference'})
 const errors=[]
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 try{
  await page.evaluate(()=>{location.hash='shirts'})
  await page.setContent(html)
  await page.waitForSelector('body[data-ready="1"]')
  await page.evaluate(()=>document.fonts.ready)
  const box=await page.locator('#shirts').boundingBox()
  assert(box.y>=50&&box.y<100)
  assert.doesNotMatch(await page.innerText('#ai'),/车牌|CM·52/)
  if(width===390)await verifyImages(page)
  const actions=page.locator('#shirts .actions')
  const baseline=(await actions.boundingBox()).y
  for(const step of ['original','small','large','original']){
   const button=page.locator('[data-shirt='+step+']')
   if(step!==await page.locator('#shirts').getAttribute('data-view')){
    if(touch)await button.tap()
    else await button.press('Enter')
   }
   assert.equal(await button.getAttribute('aria-pressed'),'true')
   assert.equal(await actions.locator('[aria-pressed=true]').count(),1)
   const state=await page.evaluate(async()=>{
    const group=$('shirts'),img=$('tee-left')
    const transitions=group.getAnimations({subtree:true})
    await Promise.all(transitions.map(a=>a.finished))
    await Promise.all([img.decode(),$('tee-right').decode()])
    const rect=img.getBoundingClientRect()
    return {view:group.dataset.view,scale:rect.width/img.parentElement.clientWidth,
     overlay:getComputedStyle(img.nextElementSibling).opacity,mean:getComputedStyle($('fabric-mean')).opacity,
     dims:img.naturalWidth,overflows:document.documentElement.scrollWidth>innerWidth,animated:transitions.length>0}
   })
   assert.equal(state.view,step)
   assert.equal(state.overflows,false)
   assert.equal(state.dims,step==='small'?24:96)
   assert.equal(state.overlay,step==='original'?'1':'0')
   assert.equal(state.mean,step==='original'?'0':'1')
   assert(Math.abs(state.scale-(step==='small'?.55:1))<.01)
   if(reduce)assert(!state.animated)
   assert(Math.abs((await actions.boundingBox()).y-baseline)<1,'controls shifted')
  }
  await page.evaluate(()=>{for(const key of ['large','small','original','small','large'])document.querySelector('[data-shirt='+key+']').click()})
  await page.waitForFunction(()=>$('shirts').dataset.view==='large'&&getComputedStyle($('tee-left').nextElementSibling).opacity==='0')
  assert(await page.evaluate(()=>$('tee-left').src===media['shirt-sr']&&$('tee-right').src===media['shirt-sr']))
  assert.deepEqual(errors,[])
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const w of [320,390,781,1280]){await test(browser,w);console.log('PASS stripes',w)}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

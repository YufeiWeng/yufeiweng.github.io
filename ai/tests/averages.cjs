const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const html=fs.readFileSync(path.join(__dirname,'../average.html'),'utf8')
async function check(browser,width,animate){
 const mobile=width<780,errors=[]
 const page=await browser.newPage({viewport:{width,height:810},offline:true,hasTouch:mobile,isMobile:mobile,reducedMotion:animate?'no-preference':'reduce',colorScheme:width===820?'dark':'light'})
 try{
  page.setDefaultTimeout(6000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.setContent(html)
  await page.waitForSelector('body[data-ready]')
  const press=sel=>mobile?page.tap(sel):page.click(sel)
  const text=sel=>page.locator(sel).textContent()
  const top=await page.locator('#blocks h3').boundingBox()
  assert(top.y>53&&top.y<300)
  // Read the two actual bitmaps independently of the demo's color functions.
  const {input,output}=await page.evaluate(()=>{
   const read=(image,x,y,n)=>{
    const canvas=document.createElement('canvas'),context=canvas.getContext('2d')
    context.drawImage(image,x,y,n,n,0,0,n,n)
    const a=context.getImageData(0,0,n,n).data
    return Array.from({length:n*n},(_,i)=>[...a.slice(4*i,4*i+3)])
   }
   return {input:read(pics['cat-reference'],100,224,4),output:read(pics['cat-input'],25,56,1)[0]}
  })
  assert.deepEqual(output,[148,103,77])
  assert.equal(await page.locator('#average').evaluate(el=>el.style.backgroundColor),'rgb('+output.join(', ')+')')
  const cells=page.locator('#sixteen button')
  const tabs=page.locator('#mean-channels button')
  for(const k of [0,1,2]){
   await tabs.nth(k).click()
   const values=input.map(pixel=>pixel[k])
   const sum=values.reduce((s,v)=>s+v,0)
   assert.deepEqual((await cells.allTextContents()).map(Number),values)
   assert.equal(await text('#mean-sum'),String(sum))
   assert.equal(Math.round(sum/16),output[k])
   assert.equal(await text('#avg-value'),String(output[k]))
   await press('#sixteen button:nth-child(15)')
   assert((await text('#pick-compare')).includes(String(values[14])))
   await press('#mean-again')
   if(animate){
    if(k<2){
     await press('#mean-again')
    }else{
     await page.waitForSelector('.mean-copy')
     await page.waitForSelector('#color-mean.calculating',{state:'detached'})
    }
   }else{
    for(let row=0;row<4;row++){
     const nums=values.slice(4*row,4*row+4)
     assert.equal(await text('#mean-sum'),nums.join(' + ')+' = '+nums.reduce((a,v)=>a+v,0))
     const n=(row+1)*4
     assert.equal(await text('#pick-compare'),'已加 '+n+' 格，合计 '+values.slice(0,n).reduce((a,v)=>a+v,0))
     assert.equal(await page.locator('#sixteen .summing').count(),4)
     assert(await page.evaluate(()=>$('mean-math').clientHeight<42&&document.documentElement.scrollWidth===innerWidth))
     await press('#mean-again')
    }
   }
   assert.equal(await text('#rounded'),String(output[k]))
   assert.equal(await page.locator('.summing,.calculating,.mean-copy').count(),0)
  }
  await press('#mean-again')
  await tabs.first().click()
  assert.equal(await text('#mean-sum'),'2375')
  assert.equal(await page.locator('.calculating').count(),0)
  await cells.first().focus()
  await page.keyboard.press('ArrowDown')
  assert.equal(await cells.nth(4).getAttribute('aria-pressed'),'true')
  assert.deepEqual(errors,[])
  console.log('PASS averages',width,animate?'animation':'step by step')
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{for(const w of [320,390,820,1280])await check(browser,w,w===390||w===1280)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

// Run with node chongming/tests/field.cjs [slug]. No remote requests are needed.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const chapters={
 async evaluation(p){
  const text=id=>p.textContent('#'+id)
  for(const v of ['same','unknown']){
   await p.click('[data-guess="'+v+'"]')
   assert.match(await text('reveal'),/甲一张也没找到.*乙.*5 张/)
  }
  for(const s of ['a','b','a']){
   await p.click('[data-system="'+s+'"]')
   for(const [i,n] of (s==='a'?[95,0,5,0]:[90,5,0,5]).entries())assert.equal(await p.locator('#hundred .c'+i).count(),n)
  }
  for(const k of ['r','p']){
   await p.click('[data-metric="'+k+'"]')
   assert.equal(await p.locator('#alerts .lit').count(),k==='r'?5:10)
   assert((await text('fraction')).includes(k==='r'?'100%':'50%'))
  }
  await p.evaluate(()=>{
   for(let t=40;t<=100;t++){
    const a=[96,88,76,63,52].filter(n=>n>=t).length,b=[82,67,61,57,51].filter(n=>n>=t).length
    const input=document.querySelector('#gate')
    input.value=t;input.dispatchEvent(new Event('input'))
    const values=[...document.querySelectorAll('#metric-bars b')].map(e=>e.textContent)
    if(values[0]!==(!a&&!b?'无提醒':Math.round(100*a/(a+b))+'%')||values[1]!==a*20+'%'||
     document.querySelectorAll('#ranked .lit').length!==a+b||!document.querySelector('#f-one').textContent.endsWith((2*a/(5+a+b)).toFixed(2)))throw Error('threshold '+t)
   }
  })
  for(const [t,msg] of [[50,'超出'],[85,'还没到'],[63,'正好']]){
   await p.click('[data-try="'+t+'"]')
   assert(!(await text('plan')).includes(msg))
   await p.click('#check')
   assert((await text('plan')).includes(msg))
   assert(await p.isDisabled('#check'))
  }
 },
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']})
 try{
  for(const slug of process.argv.length>2?process.argv.slice(2):Object.keys(chapters)){
   for(const width of [390,1280,320]){
    const mobile=width<600,errors=[]
    const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:{width,height:width===320?568:844},locale:'zh-CN',colorScheme:width===320?'dark':'light',reducedMotion:width===390?'no-preference':'reduce'})
    p.setDefaultTimeout(5000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('**/*',r=>{
     const url=r.request().url()
     if(url==='https://reader.test/chongming/'+slug+'.html')return r.fulfill({path:path.resolve(__dirname,'..',slug+'.html'),contentType:'text/html;charset=utf-8'})
     errors.push(url);return r.abort()
    })
    await p.goto('https://reader.test/chongming/'+slug+'.html')
    await p.waitForSelector('body[data-ready="1"]')
    const links=await p.locator('.toc-sections a').evaluateAll(nodes=>nodes.map(a=>a.hash))
    assert.equal(links.length,5)
    assert.equal(await p.locator('main section').count(),5)
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+slug+'-'+width+'.png',fullPage:true})
    await chapters[slug](p)
    for(const hash of links){
     await p.click('#contents');await p.click('#toc [href="'+hash+'"]')
     await p.waitForSelector('#toc [aria-current][href="'+hash+'"]',{state:'attached'})
     assert.equal(await p.evaluate(()=>localStorage.getItem('chongming:reading')),slug+'.html'+hash)
    }
    for(const w of width===390?[320,360,375,390,414,451,525,660,768,780,781,900,1024,1200,1366,1440]:[width]){
     await p.setViewportSize({width:w,height:844})
     const bad=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('header,.bar,main,section,figure,button,.lead,.slider,.caption,.actions,.meter,.readout,.pair')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>[e.id||e.className,e.scrollWidth,e.clientWidth]))
     assert.deepEqual(bad,[],slug+' at '+w+JSON.stringify(bad))
    }
    assert.deepEqual(errors,[])
    console.log('PASS',slug,width,'interactive results, all 5 anchors, local-only, layout')
    await p.close()
   }
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

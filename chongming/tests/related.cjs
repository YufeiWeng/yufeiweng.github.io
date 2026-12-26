// Follow the CT links in both directions. No network is needed for the built files.
const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require('playwright')
const site=process.env.RELATED_URL||'https://reader.test/chongming/'
const pairs=[
 ['ct.html#window','index.html#gray'],
 ['ct.html#alerts','detection.html#first'],
 ['ct-doctor.html#first','confidence.html#audit'],
 ['ct-doctor.html#density','segmentation.html#color-rule'],
 ['ct-doctor.html#learn','cnn.html#receptive'],
 ['ct-doctor.html#merge','detection.html#nms'],
 ['ct-doctor.html#review','evaluation.html#threshold']
]
async function run(browser,width){
 const phone=width<780,errors=[]
 const p=await browser.newPage({isMobile:phone,hasTouch:phone,viewport:{width,height:width===320?568:844},
  locale:'zh-CN',colorScheme:width===320?'dark':'light',reducedMotion:'reduce'})
 p.setDefaultTimeout(7500)
 p.on('pageerror',e=>errors.push(e.message))
 if(!process.env.RELATED_URL)await p.route('**/*',r=>{
  const url=r.request().url()
  if(!url.startsWith(site)||!r.request().isNavigationRequest()){errors.push(url);return r.abort()}
  return r.fulfill({path:path.join(__dirname,'..',path.basename(new URL(url).pathname)),contentType:'text/html;charset=utf-8'})
 })
 const hash=url=>url.slice(url.indexOf('#'))
 const press=async el=>phone?el.tap():el.press('Enter')
 async function landed(url){
  await p.waitForURL(site+url)
  await p.waitForSelector('body[data-ready="1"]')
  const anchor=hash(url),section=anchor==='#receptive'?'#combine':anchor
  await p.waitForSelector('#toc [aria-current][href="'+section+'"]',{state:'attached'})
  const top=(await p.locator(anchor).boundingBox()).y
  const head=(await p.locator('header').boundingBox()).height
  assert(top>=head-1&&top<165,url+' at '+top)
  assert.deepEqual(await p.locator('.related-lab').evaluateAll(links=>links.filter(e=>{
   const box=e.getBoundingClientRect()
   return box.left<0||box.right>innerWidth||box.height<44||e.scrollWidth>e.clientWidth+1
  }).map(e=>e.getAttribute('href'))),[])
 }
 async function follow(from,to,inline=false){
  const origin=p.locator(hash(from)),selector=inline?'details a':'a.related-lab'
  const link=origin.locator(selector+'[href="'+to+'"]')
  assert.equal(await link.count(),1,from+' to '+to)
  if(inline)await press(origin.locator('details summary').first())
  await press(link)
  await landed(to)
 }
 try{
  for(const [med,lesson] of pairs){
   await p.goto(site+med.replace('#','?from=wx#'));await p.waitForSelector('body[data-ready="1"]')
   await follow(med,lesson)
   if(hash(lesson)==='#receptive'){
    await press(p.locator('#field-picks button').nth(1))
    assert.match(await p.textContent('#field-total'),/＝ 12 格/)
   }
   await follow(lesson,med)
  }
  await p.goto(site+'ct.html#slices');await landed('ct.html#slices')
  await follow('ct.html#slices','ct-doctor.html#first')
  await follow('ct-doctor.html#first','ct.html#slices',true)
  await press(p.locator('#to-center'))
  assert.equal(await p.inputValue('#plane'),'11')
  await p.goto(site+'ct-doctor.html#merge');await landed('ct-doctor.html#merge')
  await follow('ct-doctor.html#merge','detection.html#overlap',true)
  assert.deepEqual(errors,[])
  console.log('PASS related',width,phone?'touch':'keyboard','7 pairs, CT slice, overlap and section positions')
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']})
 try{for(const width of [320,390,1280])await run(browser,width)}
 finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
const body=fs.readFileSync(__dirname+'/../overfitting.html')
const widths=[320,360,375,390,414,430,451,476,525,768,781,820,990,1280,1440]
const url='https://reader.test/chongming/overfitting.html'
async function main(){
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 const errors=[]
 try{
 const newPage=async(reduce=true)=>{
  const p=await b.newPage({viewport:{width:390,height:844},locale:'zh-CN',hasTouch:true,isMobile:true,reducedMotion:reduce?'reduce':'no-preference'})
  p.setDefaultTimeout(6500)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  await p.route('**/*',r=>{
   if(r.request().url()===url)return r.fulfill({contentType:'text/html;charset=utf-8',body})
   errors.push(r.request().url());return r.abort()
  })
  await p.goto(url);await p.waitForSelector('body[data-ready="1"]')
  return p
 }
 const p=await newPage()
 const text=s=>p.locator(s).textContent()
 const tap=s=>p.tap(s)
 const choice=async(key,num)=>{
  const s='[data-'+key+'="'+num+'"]'
  await tap(s);assert.equal(await p.getAttribute(s,'aria-pressed'),'true')
 }
 const {groups,counts}=await p.evaluate(()=>({
  groups:[practice,validation,finalSet],
  counts:sizes.map(k=>[practice,validation,finalSet].map(set=>score(set,k)))
 }))
 assert.deepEqual(counts.map(row=>row.map(s=>s.correct)),[[9,5,6],[7,8,8],[5,4,4]])
 assert.equal(new Set(groups.flat().map(p=>p.height)).size,27)
 // Compute the votes independently by scanning outwards, nearer heights first.
 for(const [index,k] of [1,3,9].entries()){
  for(const [g,set] of groups.entries())for(const [i,{height,species}] of set.entries()){
   const ref=[]
   for(let gap=0;gap<=60&&ref.length<k;gap++){
    for(const item of groups[0])if(Math.abs(height-item.height)===gap&&ref.length<k)ref.push(item)
   }
   const answer=counts[index][g].answers[i],cats=ref.filter(x=>x.species==='猫').length
   assert.equal(ref.length,k);assert.deepEqual(ref,answer.votes.map(v=>v.pet))
   assert.equal(answer.cats,cats);assert.equal(answer.rabbits,k-cats)
   const expect=cats>k-cats?'猫':'兔子'
   assert.equal(answer.guess,expect);assert.equal(answer.ok,species===expect)
  }
 }
 console.log('All 81 predictions and their votes verified')
 // The two neighbors outvote the training rabbit itself at k = 3.
 assert.deepEqual(counts[1][0].answers[2].votes.map(v=>[v.pet.height,v.pet.species]),[[22,'兔子'],[26,'猫'],[17,'猫']])
 assert.equal(await p.locator('section').count(),5)
 assert.equal(await p.locator('#toc a[href="overfitting.html"]').count(),0)
 assert.equal(await p.locator('.chapter-end a').first().getAttribute('href'),'training-data.html')
 assert.equal(await p.locator('#toc a[href="ocr.html"]').count(),1)
 assert.equal(await p.locator('#toc a[href^="#"]').count(),5)
 await tap('#contents');await p.keyboard.press('Escape');assert.equal(await p.isVisible('#toc'),false)
 for(const n of [1,0,1]){
  await choice('question',n)
  assert.match(await text('#verdict'),n?/兔子.*答错/:/兔子.*答对/)
  assert.match(await text('#explain'),n?/1 格/:/0 格/)
 }
 assert.equal(await p.locator('#roster button').count(),9)
 assert.match(await text('#self-note'),/直接查看全部结果/)
 assert.equal(await text('#play'),'查看全部结果')
 for(let i=0;i<9;i++){
  await tap('[data-lesson="'+i+'"]')
  assert.match(await text('#self-note'),/0 格/)
  assert.equal(await p.locator('#roster i:visible').count(),i+1)
 }
 await tap('#reset');assert.equal(await p.locator('#roster i:visible').count(),0)
 await tap('#play');assert.equal(await p.locator('#roster i:visible').count(),9)
 await choice('vote',1);assert.match(await text('#tally'),/猫 0 票，兔子 1 票.*答错/)
 await choice('vote',3);assert.match(await text('#tally'),/猫 2 票，兔子 1 票.*答对/)
 assert.deepEqual(await p.locator('#ballots b').allTextContents(),['差 1 格','差 4 格','差 5 格'])
 assert(await p.isHidden('#comparison-result'))
 assert(await p.isDisabled('[data-compare="3"]'))
 assert(await p.isDisabled('[data-compare="9"]'))
 await choice('forecast','less');await choice('forecast','more')
 assert(await p.isHidden('#comparison-result'))
 assert(await p.isDisabled('[data-compare="9"]'))
 assert.match(await text('#validation-score'),/5 \/ 9/)
 await choice('compare',3)
 assert(await p.isVisible('#comparison-result'))
 assert.match(await text('#forecast'),/看 3 张，验证题答对 8 \/ 9/)
 assert.match(await text('#prediction-note'),/多于 5 道/)
 assert(await p.isEnabled('[data-compare="9"]'))
 await tap('#mistakes summary')
 async function inspect(prefix,index,g){
  const buttons=p.locator('#'+prefix+'-grid button')
  assert.equal(await buttons.count(),9)
  for(let i=0;i<9;i++){
   const ans=counts[index][g].answers[i]
   await buttons.nth(i).tap()
   const msg=await text('#'+prefix+'-detail')
   assert(msg.includes(ans.pet.height+' 格的'+ans.pet.species))
   assert(msg.includes('模型选了'+ans.guess)&&msg.includes(ans.ok?'答对':'答错'))
   assert(msg.includes('猫 '+ans.cats+' 票，兔子 '+ans.rabbits+' 票'))
  }
 }
 for(const [i,k] of [1,3,9].entries()){
  await choice('compare',k)
  for(const [j,id] of ['practice','validation'].entries()){
   assert.equal(await p.locator('#'+id+'-score .right').count(),counts[i][j].correct)
   assert.deepEqual(await p.locator('#'+id+'-score .cells span').allTextContents(),counts[i][j].answers.map(z=>z.ok?'✓':'×'))
  }
  assert.equal(await text('#forecast'),['只看 1 张','看 3 张','全看 9 张'][i]+'，验证题答对 '+counts[i][1].correct+' / 9。')
  if(k===1)assert.match(await text('#comparison-result'),/只看 1 张.*5 道.*过拟合/)
  if(k===3){
   assert.match(await text('#change'),/练习题.*22 格.*26 格和 17 格.*都投给猫/)
   assert.match(await text('#comparison-result'),/从看 1 张改成看 3 张.*5 道.*8 道/)
  }
  if(k===9){
   assert.match(await text('#validation-score'),/4 \/ 9/)
   assert.match(await text('#comparison-result'),/全看 9 张.*4 道.*无论耳高是多少.*欠拟合/)
   assert.match(await text('#change'),/9 张训练图.*5 票.*4 票.*验证题里只有 4 张猫图.*4 道/)
   assert.match(await text('#prediction-note'),/看 3 张.*8 道.*多看了 6 张.*少答对 4 道/)
   assert.doesNotMatch(await text('#comparison-result'),/8 道|过拟合/)
  }
  await inspect('validation',i,1)
 }
 assert.equal(await p.isDisabled('#submit'),true)
 await choice('pick',1);await choice('pick',3)
 assert.equal(await p.isVisible('#opened'),false);assert.equal(await p.locator('#test-grid button').count(),0)
 await tap('#submit');assert.equal(await p.isVisible('#sealed'),false)
 assert.equal(await p.isVisible('#submit'),false)
 for(const [i,k] of [1,3,9].entries()){
  await choice('pick',k)
  assert((await text('#report')).includes('答对 '+counts[i][2].correct+' / 9'))
  assert.match(await text('#report'),k===3?/首次测试/:/换成/)
  if(k!==3)assert((await text('#report')).includes('首次揭晓时，你选的是 3 张，模型答对了 8 道。'))
  await inspect('test',i,2)
 }
 console.log('Training, voting, scores, all 54 individual validation/test reports and first-choice retention OK')
 await p.click('#sources summary')
 for(const width of widths){
  await p.setViewportSize({width,height:844})
  await p.evaluate(()=>document.querySelector('#theme').click())
  for(const k of [1,3,9]){
   await p.evaluate(k=>{for(const key of ['compare','pick'])document.querySelector('[data-'+key+'="'+k+'"]').click()},k)
   const errors=await p.evaluate(()=>{
    const nodes=[document.documentElement,...document.querySelectorAll('main,header,section,footer,.lab,.lead,button,.pair,.score-row,.apart,.pet-grid,.voter,figcaption,.focus-note,.cells,.actions,.chapter-end,svg,.art')]
    return nodes.filter(e=>e.getBoundingClientRect().width&&(e.getBoundingClientRect().x< -1||e.getBoundingClientRect().right>innerWidth+1||e.scrollWidth>e.clientWidth+1)).map(e=>[e.id||e.className,e.scrollWidth,e.clientWidth])
   })
   assert.deepEqual(errors,[],width+'px with k='+k+' '+JSON.stringify(errors))
  }
 }
 await p.setViewportSize({width:390,height:844});await tap('#contents');await tap('#toc a[href="#test"]')
 await p.waitForURL(url+'#test');await p.reload();await p.waitForSelector('body[data-ready="1"]')
 assert.equal(await p.locator('#test-grid button').count(),0);assert.equal(await p.isDisabled('#submit'),true)
 assert(await p.isHidden('#comparison-result'))
 await p.press('[data-forecast="same"]','Enter')
 assert(await p.isHidden('#comparison-result'))
 await p.press('[data-compare="3"]','Enter')
 assert.match(await text('#forecast'),/看 3 张，验证题答对 8 \/ 9/)
 assert.match(await text('#prediction-note'),/还是 5 道/)
 for(const k of [1,9]){
  await p.locator('[data-pick="'+k+'"]').press('Enter')
  await p.locator('#submit').press('Enter')
  assert((await text('#report')).includes('答对 '+(k===1?6:4)+' / 9'))
  await choice('pick',3)
  assert((await text('#report')).includes('首次揭晓时，你选的是 '+k+' 张，模型答对了 '+(k===1?6:4)+' 道。'))
  await p.reload();await p.waitForSelector('body[data-ready="1"]')
 }
 await p.close()
 const q=await newPage(false)
 await q.setViewportSize({width:1280,height:844})
 await q.click('#play');await q.waitForFunction(()=>document.querySelectorAll('#roster i:not([hidden])').length>=2)
 await q.click('#play');const n=await q.textContent('#counter')
 await q.waitForTimeout(900);assert.equal(n,await q.textContent('#counter'))
 await q.click('#play');await q.waitForFunction(()=>document.querySelectorAll('#roster i:not([hidden])').length===9,null,{timeout:10000})
 await q.click('#play');await q.click('#reset');await q.waitForTimeout(890)
 assert.equal(await q.locator('#roster i:visible').count(),0)
 await q.click('#play');await q.click('[data-lesson="6"]')
 await q.waitForTimeout(825)
 assert.equal(await q.getAttribute('[data-lesson="6"]','aria-pressed'),'true')
 await q.click('#first a[href="#sources"]');assert.equal(await q.isVisible('#sources p'),true)
 assert.deepEqual(errors,[])
 console.log('15 widths 320–1440px, light/dark, touch, keyboard, navigation, motion, pause, resume, replay, reset, direct link, sources, offline OK')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

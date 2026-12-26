// Run with node chongming/tests/field.cjs [slug]. No remote requests are needed.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const chapters={
 async confidence(p){
  const data=require('../media/confidence.json')
  const text=id=>p.textContent('#'+id)
  const bars=id=>p.locator('#'+id+' .meter b').allTextContents()
  const pct=n=>n.toFixed(1)+'%',rate=g=>pct(100*g.correct/g.n)
  assert.deepEqual(data.cuts,[0,70,90,99])
  assert.equal(data.offset,3)
  assert.deepEqual(data.first.map(g=>[g.correct,g.n]),[[450,1352],[487,1169],[711,1282],[837,1197]])
  assert.deepEqual(data.second[3].map(g=>[g.correct,g.n]),[[440,1345],[494,1090],[682,1271],[889,1294]])
  assert.deepEqual(data.second.map(groups=>groups[3].correct),[3407,2633,1676,889,354])
  for(const groups of [data.first,...data.second]){
   assert.equal(groups.reduce((sum,g)=>sum+g.n,0),5000)
   groups.forEach((g,i)=>assert(g.n>=g.correct&&g.mean>=data.cuts[i]&&g.mean<(data.cuts[i+1]??101)))
  }
  assert.equal(data.marks.length,1197)
  assert.equal(data.marks.split('1').length-1,837)
  assert(!/[^01]/.test(data.marks))
  assert.doesNotMatch(await text('answer'),/99\.1%/)
  for(const key of [5,7,'unsure']){
   await p.click('[data-chute="'+key+'"]')
   assert.match(await text('answer'),/7.*5.*99\.1%/)
   assert.equal(await p.getAttribute('[data-chute="'+key+'"]','aria-pressed'),'true')
  }
  assert(await p.isDisabled('#center'))
  const fmt=v=>v<.05?'＜0.1%':pct(v)
  for(const [dx,s] of data.sample.entries()){
   if(dx)await p.click('#next-pixel')
   assert.equal(await p.inputValue('#distance'),String(dx))
   assert.equal(await text('chosen'),'模型读成 '+(dx<3?7:5))
   assert.deepEqual(await bars('parts'),[s[7],s[5],100-s[5]-s[7]].map(fmt))
   assert((await text('position-note')).includes(pct(Math.max(...s))))
  }
  assert(await p.isDisabled('#next-pixel'))
  await p.locator('#distance').press('ArrowLeft')
  assert.equal(await p.inputValue('#distance'),'3')
  await p.click('#center')
  assert.equal(await p.inputValue('#distance'),'0')
  assert(await p.isHidden('#audit-take'))
  assert(await p.isHidden('#counts'))
  assert.doesNotMatch(await text('tally-note'),/69\.9|837/)
  const animated=await p.evaluate(()=>!reduced.matches)
  await p.click('[data-bet="low"]')
  if(animated){
   await p.waitForFunction(()=>Number(document.getElementById('hits').textContent)>0)
   await p.click('#toggle-count')
   const n=Number(await text('hits'))+Number(await text('errors'))
   assert(n>0&&n<data.marks.length)
   assert.match(await text('tally-note'),/灰点.*绿点.*红叉/)
   assert.equal(Number(await text('hits')),data.marks.slice(0,n).split('1').length-1)
   await p.waitForTimeout(100)
   assert.equal(Number(await text('hits'))+Number(await text('errors')),n)
   await p.click('#toggle-count')
   await p.click('#finish-count')
  }
  await p.waitForSelector('#audit-take')
  assert.equal(await text('fraction'),'69.9%')
  assert.equal(await text('hits'),'837');assert.equal(await text('errors'),'360')
  assert.match(await text('audit-take'),/99\.7%.*69\.9%/)
  await p.click('#toggle-count')
  if(animated)assert(await p.isHidden('#audit-take'))
  for(const v of ['high','mid']){
   await p.click('[data-bet="'+v+'"]')
   if(animated)await p.click('#finish-count')
   assert((await text('tally-note')).includes('69.9%'))
  }
  assert.deepEqual(await bars('calibration'),['99.7%','？','？'])
  assert.doesNotMatch(await text('past'),/69\.9%|837/)
  await p.click('#reveal')
  assert.deepEqual(await bars('calibration'),['99.7%','69.9%','？'])
  assert.doesNotMatch(await text('check-note'),/68\.7%|889/)
  await p.click('#reveal')
  for(const i of [3,0,1,2,3]){
   await p.click('[data-band="'+i+'"]')
   const a=data.first[i],b=data.second[3][i]
   assert.deepEqual(await bars('calibration'),[pct(b.mean),rate(a),rate(b)])
   assert((await text('past')).includes(rate(a)))
   assert((await text('check-note')).includes(rate(b)))
  }
  await p.click('#reveal')
  assert.deepEqual(await bars('calibration'),['99.7%','？','？'])
  await p.click('[data-band="0"]')
  await p.click('#reveal')
  assert.equal((await bars('calibration'))[1],'33.3%')
  assert.match(await p.textContent('#station .lead p'),/至少 99%.*七成/)
  for(const dx of [3,4,0,1,2]){
   await p.fill('#shift-all',String(dx))
   const b=data.second[dx][3]
   assert.deepEqual(await bars('compare-rates'),['69.9%',rate(b)])
   assert((await text('selected')).includes(String(b.n)))
   assert((await text('station-note')).includes(rate(b)))
  }
  await p.click('#station summary')
  assert.equal(await p.getAttribute('#station details a','href'),'language.html#first')
  await p.click('#audit .credit a')
  assert(await p.isVisible('#sources p'))
 },
 async deployment(p){
  const data=require('../media/pocket.json'),text=id=>p.textContent('#'+id)
  assert.equal(Buffer.from(data.weights,'base64').length,36392)
  assert.equal(Buffer.from(data.packed,'base64').length,9122)
  assert.deepEqual(data.score,[9891,9890]);assert.equal(data.changed,9)
  assert.equal(data.weights,require('../media/mnist.json').snapshots.at(-1).weights)
  await p.context().setOffline(true)
  assert(await p.isDisabled('#back-stroke'))
  await p.click('#local-pad')
  assert.match(await text('device-guess'),/笔画太短/)
  assert.match(await text('step-text'),/示例 7/)
  assert.match(await p.textContent('#steps .guide'),/笔画太短.*示例 7/)
  await p.click('#try-seven')
  assert.match(await text('device-guess'),/读成 7/)
  assert.match(await text('step-text'),/写字框里的笔迹/)
  await p.click('#clear-pad')
  assert(await p.isVisible('#pen-help'))
  await p.locator('#local-pad').scrollIntoViewIfNeeded()
  const {x,y,width,height}=await p.locator('#local-pad').boundingBox()
  await p.mouse.move(x+width/2,y+height*.18);await p.mouse.down()
  await p.mouse.move(x+width/2,y+height*.82,{steps:10});await p.mouse.up()
  assert.match(await text('device-guess'),/读成 1/)
  for(const n of [1,2,0]){
   await p.click('[data-step="'+n+'"]')
   assert.equal(await p.isVisible('#ranking'),n===2)
   if(n===2)assert.equal(await p.textContent('#ranking .meter span'),'数字 1')
  }
  await p.click('#back-stroke')
  assert(await p.isVisible('#pen-help'))
  assert.match(await text('step-text'),/示例 7/)
  if(await p.evaluate(()=>navigator.maxTouchPoints>0)){
   const pad=p.locator('#local-pad')
   await pad.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
   const r=await pad.boundingBox(),cdp=await p.context().newCDPSession(p)
   const send=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y==null?[]:[{x:r.x+r.width/2,y:r.y+r.height*y}]})
   // A quick stroke followed immediately by Undo must not swallow the tap.
   await send('touchStart',.18)
   for(const y of [.34,.50,.66,.82])await send('touchMove',y)
   await send('touchEnd')
   assert.match(await text('device-guess'),/读成 1/)
   await p.tap('#back-stroke')
   await p.waitForSelector('#pen-help',{state:'visible'})
   assert.equal(await text('device-guess'),'等待落笔')
   await cdp.detach()
  }
  for(const div of [10,127]){
   await p.click('[data-divisions="'+div+'"]')
   for(const v of [-1000,-778,-250,0,63,370,373,1000]){
    await p.fill('#weight',String(v))
    assert.equal(Number(await text('code-int')),Math.round(v/1000*div))
    const value=Math.round(v/1000*div)/div,gap=Math.abs(value-v/1000)
    assert.equal(await text('recovered'),value.toFixed(gap>0&&gap<.00005?5:4))
    assert.equal(await p.textContent('.scale-demo .nearest'),await text('recovered'))
    if(gap){
     assert.notEqual(+await text('recovered'),v/1000)
     assert((await text('rounding')).includes(gap.toFixed(gap<.00005?5:4)))
    }else assert.match(await text('rounding'),/和原数一样/)
   }
  }
  for(const [i,s] of data.samples.entries()){
   await p.click('[data-case="'+i+'"]')
   for(const k of [0,1])assert.equal(await text(k?'small-digit':'full-digit'),'读成 '+s.predictions[k]+(s.predictions[k]===s.label?' ✓':' ×'))
  }
  await p.click('#totals')
  assert.match(await text('outcome'),/9891.*9890.*9 张/)
  await p.click('#time-it')
  await p.waitForSelector('#time-it:enabled')
  assert.equal(await p.locator('#timing .meter').count(),2)
  assert.doesNotMatch(await text('timing'),/NaN|Infinity/)
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k!=='chongming:reading').length),0)
 },
 async transfer(p){
  const data=require('../media/transfer.json')
  assert.equal(data.count,1983)
  for(const s of ['yes','no']){
   await p.click('[data-prior='+s+']')
   assert.match(await p.textContent('#gap'),/你猜/)
  }
  for(const [i,s] of data.samples.entries()){
   await p.click('[data-glyph="'+i+'"]')
   assert((await p.getAttribute('#input-digit','aria-label')).includes(s.label))
   await p.fill('#channel','1')
   assert.match(await p.textContent('#feature-note'),/都是 0/)
   await p.fill('#channel','16')
   assert.match(await p.textContent('#feature-note'),/亮格/)
  }
  for(const k of [0,1,2]){
   await p.click('[data-method="'+k+'"]')
   assert.equal((await p.textContent('#trunk')).includes('冻结'),!!k)
  }
  for(let i=0;i<4;i++){
   await p.click('[data-size="'+i+'"]')
   const mean=k=>data.trials.reduce((sum,t)=>sum+t[i].results[k].correct,0)/5
   assert.deepEqual(await p.locator('#means .meter b').allTextContents(),[0,2,1].map(k=>(100*mean(k)/1983).toFixed(2)+'%'))
   assert.match(await p.textContent('#new-count'),new RegExp('共 '+[2,10,40,200][i]+' 张'))
  }
  for(const [i,t] of data.trials.entries()){
   await p.click('[data-trial="'+i+'"]')
   const r=t[0].results
   assert.equal((await p.textContent('#surprise')).includes('丙赢了'),r[2].correct<r[1].correct)
   assert.deepEqual(await p.locator('#cases b').allTextContents(),r[2].answers.map((a,j)=>(a===data.samples[j].label?'✓ ':'× ')+a))
  }
 },
 async augmentation(p){
  assert.equal(await p.textContent('#prediction'),'乙读成 3')
  assert(await p.locator('#performance .meter span').evaluateAll(nodes=>nodes.every(el=>el.clientHeight<30)))
  await p.click('#play-rounds')
  await p.waitForFunction(()=>+document.getElementById('epoch').value>1)
  await p.click('#play-rounds')
  const n=await p.inputValue('#epoch')
  await p.waitForTimeout(1040)
  assert.equal(await p.inputValue('#epoch'),n)
  await p.click('#play-rounds')
  await p.waitForFunction(()=>document.getElementById('epoch').value==='5')
  await p.click('#rewind')
  assert.equal(await p.inputValue('#epoch'),'1')
  for(const tf of ['spin','shift']){
   await p.click('[data-transform='+tf+']')
   await p.click('[data-accept='+(tf==='spin'?'skip':'keep')+']')
   assert.match(await p.textContent('#answer-note'),/判断正确/)
  }
  assert(await p.isHidden('#two-guesses'))
  await p.click('[data-bet=b]')
  assert.match(await p.textContent('#two-guesses'),/甲读成 5.*乙读成 7/)
  for(let dx=-4;dx<=4;dx++){
   await p.fill('#distance',String(dx))
   const scores=await p.locator('#performance .meter b').allTextContents()
   assert.deepEqual(scores,['shift','jitter'].map(s=>(require('../media/'+s+'.json').correct[dx]/100).toFixed(2)+'%'))
   await p.fill('#offset',String(dx))
   assert.equal(await p.textContent('#prediction'),'乙读成 '+'333353338'[dx+4])
  }
 },
 async generalization(p){
  const data=require('../media/shift.json')
  for(const [i,s] of data.samples.entries()){
   await p.click('[data-digit="'+i+'"]')
   const pred=await p.evaluate(()=>Array.from({length:9},(_,i)=>{
    const el=document.querySelector('#move')
    el.value=i-4;el.dispatchEvent(new Event('input'))
    return Number(document.querySelector('#guess').textContent.split(' ').pop())
   }))
   assert.deepEqual(pred,s.predictions)
  }
  assert(await p.isHidden('#batch-view'))
  await p.click('[data-predict=yes]')
  for(let i=-4;i<=4;i++){
   await p.click('[data-position="'+i+'"]')
   assert((await p.textContent('#batch-score')).includes((data.correct[i]/100).toFixed(2)+'%'))
  }
  for(const n of [0,20,50,100]){
   await p.fill('#mix-rate',String(n))
   assert.equal(await p.locator('#forms .right').count(),n)
   assert((await p.textContent('#expected')).includes(((9614*(100-n)+2953*n)/10000).toFixed(2)))
  }
  await p.fill('#fix','4')
  assert.equal(await p.textContent('#before-guess'),'读成 5')
  assert.equal(await p.textContent('#after-guess'),'读成 7')
  for(const v of ['center','repeat','new'])await p.click('[data-exam='+v+']')
  assert.match(await p.textContent('#exam-note'),/现场/)
 },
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
    assert.deepEqual(await p.locator('main section').evaluateAll(nodes=>nodes.filter(el=>getComputedStyle(el).backgroundColor==='rgb(255, 0, 0)').map(el=>el.id)),[])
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

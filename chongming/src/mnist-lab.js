// The colored stroke is a visual hint. At inference time both strokes
// contribute only their coverage, exactly like the reader's own pen.
function sampleInk(length){
 const stem=[[135,36],[123.5,69],[102.34,138],[89,188]]
 return length?[stem,[[135,36],[135-length,36+.04*length]]]:[stem]
}
function digitPct(p){
 return p<.05?'<0.1%':p>99.95?'>99.9%':p.toFixed(1)+'%'
}
function digitMap(id,values,side=28,heat=false){
 const canvas=$(id)
 canvas.width=canvas.height=side
 const c=canvas.getContext('2d'),pixels=c.createImageData(side,side)
 const peak=values?Math.max(...values):0
 const colors=[[16,38,48],[23,106,114],[63,193,168],[255,224,120],[255,253,222]]
 for(let i=0;i<side*side;i++){
  if(!heat){
   const gray=values?Math.round(255*values[i]):0
   pixels.data.fill(gray,i*4,i*4+3)
   pixels.data[4*i+3]=255
   continue
  }
  const pos=peak?4*values[i]/peak:0,lo=Math.min(3,Math.floor(pos))
  for(let j=0;j<3;j++)pixels.data[4*i+j]=colors[lo][j]+(colors[lo+1][j]-colors[lo][j])*(pos-lo)
  pixels.data[4*i+3]=255
 }
 c.putImageData(pixels,0,0)
}
function digitBars(container){
 const columns=Array.from({length:10},(_,i)=>{
  const el=document.createElement('div')
  el.innerHTML='<i><b></b></i><span>'+i+'</span>'
  el.setAttribute('role','img')
  container.append(el)
  return el
 })
 return result=>columns.forEach((el,i)=>{
  const p=result?.scores[i]||0
  el.classList.toggle('best',result?.rank[0]===i)
  el.querySelector('b').style.height=p+'%'
  const label=i+'，'+(result?digitPct(p):'暂无得分')
  el.title=label
  aria(el,'label',label)
 })
}
function checkpointLab(){
 const bars=digitBars($('digit-bars')),rows=all('[data-snapshot]')
 let selected=2,results
 function select(i){
  selected=i
  press('snapshot',String(i))
  const result=results?.[i]
  bars(result)
  const first=result?.rank[0]
  write($('checkpoint-guess'),result?'猜 '+first+' · '+digitPct(result.scores[first]):'等你写一个数字')
  const notes=[
   '还没训练时，模型里用来打分的数是随机设定的。即使猜对，也可能只是碰巧。',
   '刚练过一小部分。看看十个数字的得分，再和「学完 8 轮」比一比。',
   '开头用的就是这一版。点「还没学」，看看训练前的十个分数有多接近。'
  ]
  write($('checkpoint-note'),results?notes[i]:'手写区还没有完整的笔迹。回到开头写个数字，就能看到三个阶段各猜它是几。')
 }
 rows.forEach((row,i)=>{
  write(row.lastElementChild,digitData.snapshots[i].correct.toLocaleString('en-US')+' 题')
  row.onclick=()=>select(i)
 })
 return (input,runs)=>{
  results=runs
  digitMap('digit-input',input)
  rows.forEach((row,i)=>write(row.querySelector('b'),runs?runs[i].rank[0]:'—'))
  select(selected)
 }
}
function toyLab(example){
 let choice='7',mine
 function show(key){
  choice=key
  press('toy',key)
  const input=key==='mine'?mine:example(key==='1'?0:100)
  digitMap('toy-ink',input)
  for(const axis of ['h','v']){
   const signal=input&&filtered(input,28,28,traces[axis][trainingSteps])
   digitMap('toy-'+axis,signal?.map(x=>Math.max(0,x)),28,true)
  }
  write($('toy-note'),!input?'回到开头写个字，再看两张图。':
   key==='7'?'看「找横线」这张图，7 顶上的一横亮了。两张小表只找线条，还没判断它是几。':
   key==='1'?'去掉那一横，上方的亮线也消失了。笔画的端点仍可能亮起来。':
   '两张图都来自开头的字。这里用的是找线练习里的小表，和认数字的模型分开训练。')
 }
 connect('toy',show)
 return input=>{mine=input;show(choice)}
}
function digitPath(){
 const bars=digitBars($('path-scores')),slider=$('path-step'),button=$('next-map')
 const titles=['第一次卷积','第一次缩小','第二次卷积','第二次缩小','打分']
 const notes=[
  '八张小表分别扫过笔迹，负分归零。点「换通道」，看另一张小表对哪里反应强。',
  '每 2 × 2 格只留下最大的数。每张图从 28 × 28 缩到 14 × 14，这叫最大池化。',
  '这次每张新图都用上了前面的八张图，把不同位置、不同方向的线索合起来。',
  '再从每 2 × 2 格里挑最大的数。现在有 16 张图，每张只剩 7 × 7 格。',
  '每个候选数字都有一套权重。把 16 张图里的数分别乘上对应的权重，求和后再加一个常数。最后把十个结果换成总和为 100% 的得分。'
 ]
 const channels=[0,0]
 let result,step=0
 function show(i){
  step=i
  press('hop',String(i))
  setRange(slider,i,titles[i])
  $('path-map').hidden=i===4
  $('path-scores').hidden=i!==4
  $('map-key').hidden=i===4
  button.disabled=i===4||!result
  let title
  if(i===4){
   bars(result)
   const best=result?.rank[0]
   title=result?'第一名 '+best+' · '+digitPct(result.scores[best]):'暂无得分'
  }else{
   const side=[28,14,14,7][i],count=i<2?8:16
   const channel=channels[i>>1],offset=channel*side*side
   const values=result?.maps[i+1].subarray(offset,offset+side*side)
   digitMap('path-map',values,side,true)
   title=side+' × '+side+' · 第 '+(channel+1)+' / '+count+' 张'
   aria($('path-map'),'label',titles[i]+'，'+title)
  }
  write($('path-title'),title)
  write($('path-note'),result?notes[i]:'还没有可以计算的笔迹。回到开头写一个数字，或切换到「添一横」。')
 }
 const play=player({button:$('path-play'),slider,render:show,ms:2950,startText:reduced.matches?'看打分':'逐层看',replay:reduced.matches?'回到卷积一':'重播'})
 connect('hop',value=>play.seek(+value))
 button.onclick=()=>{
  const group=step>>1
  channels[group]=(channels[group]+1)%(group?16:8)
  play.seek(step)
 }
 return (input,run,mode,n)=>{
  const demo=mode==='demo'
  result=run
  digitMap('path-input',input)
  write($('path-legend'),(demo?'示例':mode==='test'?'考题':'手写')+' · 28 × 28')
  $('path-stroke').hidden=!demo
  $('path-edit').hidden=demo
  if(demo){
   setRange($('path-length'),n,'示例横线长度 '+n+'%')
   write($('path-guess'),'猜 '+result.rank[0])
  }
  show(step)
 }
}
function digitLab(){
 const nets=digitData.snapshots.map(record=>digitModel(record.weights))
 const canvas=$('digit-pad'),c=canvas.getContext('2d'),slider=$('digit-length')
 const buffer=document.createElement('canvas')
 buffer.width=buffer.height=224
 const inputFor=n=>digitInput(sampleInk(n),buffer)
 const examples={0:inputFor(0),100:inputFor(100)}
 const papers=digitData.samples.map(s=>Float32Array.from(atob(s.pixels),v=>v.charCodeAt(0)/255))
 const checkpoints=checkpointLab(),path=digitPath(),toy=toyLab(n=>examples[n])
 const strokes=[],ranks=Array.from({length:3},()=>{
  const row=document.createElement('div')
  row.innerHTML='<b></b><span></span><i></i>'
  $('digit-ranks').append(row)
  return row
 })
 let kind='demo',question=0,pointer=null,frame=0
 function show(n){
  if(frame)cancelAnimationFrame(frame)
  frame=0
  setRange(slider,n,'横线长度 '+n+'%')
  const demo=kind==='demo',test=kind==='test'
  const ink=demo?sampleInk(n):strokes
  const input=test?papers[question]:demo&&examples[n]?examples[n]:digitInput(ink,buffer)
  if(test){
   digitMap('test-image',input)
   press('paper',String(question))
  }
  const runs=input?nets.map(net=>net(input)):null
  const result=runs?.[2],best=result?.rank[0]
  $('pen-hint').hidden=ink.length>0
  $('digit-undo').disabled=$('digit-clear').disabled=!strokes.length
  c.setTransform(2,0,0,2,0,0)
  c.clearRect(0,0,224,224)
  if(demo){
   c.strokeStyle='#ba624e99';c.lineWidth=2
   c.setLineDash([5,6]);c.beginPath();c.moveTo(35,40);c.lineTo(135,36);c.stroke();c.setLineDash([])
  }
  ink.forEach((stroke,i)=>{
   c.strokeStyle=demo&&i===1?'#ae432b':'#202d2a'
   drawInk(c,stroke)
  })
  write($('digit-guess'),result?best:'—')
  write($('rank-label'),demo?'两个数字的得分':'得分前三名')
  const digits=demo?[1,7]:result?.rank||[]
  ranks.forEach((row,i)=>{
   row.hidden=demo&&i===2
   const id=digits[i],p=result?.scores[id]||0
   row.classList.toggle('leading',!!result&&best===id)
   write(row.firstElementChild,id??'–')
   write(row.querySelector('span'),result?digitPct(p):'—')
   row.lastElementChild.style.setProperty('--score',p+'%')
  })
  const label=test?digitData.samples[question].label:null
  const note=test?
   ('原标注是 '+label+'。'+(best===label?'模型也猜 '+best+'。下一张呢？':
    '模型却把最高分 '+digitPct(result.scores[best])+' 给了 '+best+'。')):
   demo?
   (n===0?'模型只看实线。也可以把滑块往右拖，让横线变长。':
    Math.abs(result.scores[1]-result.scores[7])<10?'两个分数很接近。把滑块左右挪一点，看谁会排到前面。':
    best===1?'目前 1 领先。再把横线拉长一点。':
    best===7?'现在 7 领先了。点「找临界点」，看它什么时候改口。':'现在排在第一的是 '+best+'。'):
   (!ink.length?'在方格里写一个 0 到 9 的数字，试试你的写法。':
    !result?'这一笔太短了。把字写大一点试试。':
    '这次模型猜 '+best+'。它只能从十个数字里选，随手涂几笔也会给出答案。')
  write($('digit-note'),note)
  checkpoints(input,runs)
  toy(input)
  path(input,result,kind,n)
 }
 const play=player({button:$('digit-play'),slider,render:show,ms:36,startText:reduced.matches?'添满':'慢慢添',replay:reduced.matches?'去掉横线':'重播'})
 function mode(value){
  if(pointer!==null)return
  kind=value
  $('test-image').hidden=$('test-tools').hidden=kind!=='test'
  canvas.parentElement.hidden=kind==='test'
  press('ink',value)
  $('crossbar').hidden=kind!=='demo'
  $('ink-tools').hidden=kind!=='free'
  play.seek(+slider.value)
 }
 connect('ink',mode)
 connect('paper',i=>{question=+i;update()})
 $('see-fourth').onclick=()=>{
  question=3
  mode('test')
  $('model-rows').querySelector('[data-snapshot="2"]').click()
 }
 press('ink','demo')
 $('path-length').oninput=e=>play.seek(+e.target.value)
 $('digit-tie').onclick=()=>{
  // Locate a change of winner using this browser's own rasterization.
  const difference=n=>{
   const {scores}=nets[2](inputFor(n))
   return scores[7]-scores[1]
  }
  let lo=0,hi=100
  while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(difference(mid)>0)hi=mid
   else lo=mid
  }
  play.seek(Math.abs(difference(lo))<Math.abs(difference(hi))?lo:hi)
 }
 function point(e){return at(e,canvas).map(v=>224*v)}
 function append(e){
  const stroke=strokes[strokes.length-1],last=stroke[stroke.length-1]
  const pos=point(e)
  if(Math.hypot(pos[0]-last[0],pos[1]-last[1])>=.55)stroke.push(pos)
 }
 function slideBar(e){
  const [x]=point(e)
  play.seek(clamp(Math.round(135-x),0,100))
 }
 function update(){show(+slider.value)}
 canvas.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  if(kind==='demo'&&point(e)[1]>74)return
  pointer=e.pointerId
  canvas.setPointerCapture(pointer)
  if(kind==='demo')return slideBar(e)
  strokes.push([point(e)])
  update()
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==pointer)return
  if(kind==='demo')return slideBar(e)
  const events=e.getCoalescedEvents?.()
  if(events?.length)events.forEach(append)
  else append(e)
  if(!frame)frame=requestAnimationFrame(update)
 }
 function finish(e){
  if(e.pointerId!==pointer)return
  pointer=null
  if(kind==='demo'){
   if(e.type==='pointerup')slideBar(e)
   return
  }
  if(e.type==='pointerup')append(e)
  else strokes.pop()
  update()
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish
 $('digit-clear').onclick=()=>{strokes.length=0;pointer=null;update()}
 $('digit-undo').onclick=()=>{strokes.pop();pointer=null;update()}
 const sources=$('digit-sources')
 all('a[href="#digit-sources"]').forEach(link=>link.onclick=()=>{sources.open=true})
 function openSources(){if(location.hash==='#digit-sources')sources.open=true}
 openSources()
 addEventListener('hashchange',openSources)
}

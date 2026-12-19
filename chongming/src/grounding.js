function lesson(){
 const {qwen,dino,yolo}=records.grounding,img=pics.courtyard
 const gold='#ffdf63',ink='#192320',mint='#72ffda'
 const query=key=>qwen[key].q.split('。')[0].slice('请找出图中'.length)
 const answer=key=>JSON.parse(qwen[key].a.replace(/^```json\s*|\s*```$/g,''))
 const relative=box=>box.map(v=>v/1000)
 const original=box=>box.map((v,i)=>v/(i%2?img.height:img.width))
 const boxFor=key=>relative(answer(key))
 function rect(c,box){
  return box.map((v,i)=>v*(i%2?c.canvas.height:c.canvas.width))
 }
 function dot(c,x,y,shade,r){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  c.fillStyle=shade;c.fill();c.lineWidth=5;c.strokeStyle=ink;c.stroke()
 }
 function frames(c,boxes){
  // Lay down all outlines first so adjacent boxes keep their measured edges.
  for(const [color,w] of [[ink,13],[gold,boxes.length>1?5:8]]){
   c.lineWidth=w;c.strokeStyle=color
   for(const box of boxes){
    const [l,t,r,b]=rect(c,box)
    c.strokeRect(l,t,r-l,b-t)
   }
  }
 }
 function scene(id,boxes){
  const c=drawScene($(id),img)
  if(boxes.length){
   c.beginPath();c.rect(0,0,c.canvas.width,c.canvas.height)
   for(const b of boxes){
    const [l,t,r,h]=rect(c,b)
    c.rect(l,t,r-l,h-t)
   }
   c.fillStyle='rgba(10,16,15,.36)';c.fill('evenodd')
   frames(c,boxes)
  }
  return c
 }

 // Points are the reader's choices. Only the rectangle comes from Qwen.
 const tasks=['behind','orange','middle']
 const names={orange:'左边的橘猫',middle:'中间的灰白猫',behind:'右边的黑白猫'}
 const points=[[.22,.53],[.47,.48],[.838,.59]]
 let current=0
 function ask(){
  scene('hunt',[])
  write($('clue'),'找一找 · '+query(tasks[current]))
  press('cat','')
  write($('match-note'),'点选后，绿点标出你的选择，黄框标出 AI 找到的位置。')
 }
 function point(x,y,i){
  const box=boxFor(tasks[current]),[l,t,r,b]=box
  const c=scene('hunt',[box]),inside=x>=l&&x<=r&&y>=t&&y<=b
  dot(c,x*c.canvas.width,y*c.canvas.height,mint,19)
  press('cat',i==null?'':String(i))
  write($('match-note'),(inside?'绿点在黄框内。':'绿点在黄框外。')+'AI 框住了'+names[tasks[current]]+'。')
  $('match-note').append(element('span','mini','模型原答　'+qwen[tasks[current]].a))
 }
 $('hunt').onclick=e=>point(...at(e,$('hunt')))
 connect('cat',k=>point(...points[k],k))
 $('another').onclick=()=>{current=(current+1)%tasks.length;ask()}
 ask()

 const nums=answer('behind'),box=relative(nums),rulers=all('[data-side]')
 rulers.forEach((b,i)=>write(b.querySelector('b'),nums[i]))
 const steps=[
  '从左往右量到 '+nums[0]+'，也就是图宽的 '+nums[0]/10+'%。从这里画一条竖线。',
  '从上往下量到 '+nums[1]+'，画一条横线。两条线相交，左上角就定了。',
  '再从左边量到 '+nums[2]+'，画出框右边的竖线。',
  '从上往下量到 '+nums[3]+'，找到右下角。这两个角确定的长方形，就是猫的边界框。'
 ]
 let step=0,playing=false,paused=null,phase=0
 function plot(n,part=1){
  const c=drawScene($('plot'),img),w=c.canvas.width,h=c.canvas.height
  const coords=rect(c,box),[l,t,r,b]=coords
  c.save()
  if(n===3&&part===1){c.setLineDash([13,12]);c.globalAlpha=.58}
  for(let i=0;i<=n;i++){
   const p=i===n?part:1,x=i%2?0:coords[i],y=i%2?coords[i]:0
   c.beginPath();c.moveTo(x,y);c.lineTo(i%2?w*p:x,i%2?y:h*p)
   for(const [color,width] of [[ink,10],[i===n?gold:'#fffefa',5]]){
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
   }
  }
  c.restore()
  if(n===3&&part===1)frames(c,[box])
  if(n>=2||n===1&&w*part>=l)dot(c,l,t,mint,16)
  if(n===3&&w*part>=r)dot(c,r,b,mint,16)
 }
 function showStep(n){
  step=n
  for(const [axis,i] of [['x',n>=2?2:0],['y',n===3?3:1]]){
   const label=$('scale-'+axis)
   label.hidden=i>n
   label.style[axis==='x'?'left':'top']=box[i]*100+'%'
   write(label,nums[i])
  }
  press('side',String(n))
  write($('draw-note'),steps[n])
  aria($('plot'),'label',steps[n])
 }
 function pause(){
  stop('drawing');playing=false;paused=null
  const manual=step===3?'回到第一步':'下一步'
  write($('trace'),reduced.matches?manual:step===3?'再画一次':'播放画框')
 }
 function jump(n){showStep(n);pause();plot(n)}
 function animate(n,from=0){
  playing=true;phase=from;write($('trace'),'暂停')
  showStep(n)
  motion('drawing',1500*(1-from),t=>{
   phase=from+(1-from)*t
   plot(n,Math.min(1,phase*2.1))
  },()=>{
   if(n<3)animate(n+1)
   else pause()
  })
 }
 $('trace').onclick=()=>{
  if(reduced.matches){jump((step+1)%4);return}
  if(playing){
   stop('drawing');playing=false;paused=phase
   write($('trace'),'继续');return
  }
  animate(paused===null?0:step,paused??0)
 }
 reduced.addEventListener?.('change',()=>jump(step))
 connect('side',n=>jump(Number(n)))
 $('finish').onclick=()=>jump(3)
 jump(0)

 choose('phrase','black',key=>{
  const focus=boxFor(key),[l,t,r,b]=focus
  scene('relation',[focus])
  const thumb=ctx('cutout'),w=(r-l)*img.width,h=(b-t)*img.height
  const scale=thumb.canvas.width/Math.max(w,h)
  thumb.clearRect(0,0,184,184)
  thumb.drawImage(img,l*img.width,t*img.height,w,h,(184-w*scale)/2,(184-h*scale)/2,w*scale,h*scale)
  const noun=key==='pot'?'花盆':'猫',s=query(key)
  $('request').replaceChildren('找'+s.slice(0,-noun.length),element('strong','',noun))
  write($('reply-box'),qwen[key].a)
  aria($('relation'),'label',key==='pot'?'黄框圈住右下方的花盆':'黄框圈住右边的黑白猫')
  write($('relation-note'),{
   black:'按毛色找，黄框圈住了右边的猫。留意第二个数 '+answer('black')[1]+'，它表示框的上边在哪里。',
   behind:'按位置和按毛色找到的是同一只猫。只有框的上边不同，刻度分别是 '+nums[1]+' 和 '+answer('black')[1]+'，相差图高的千分之一。',
   pot:'这回要找的是花盆。黄框往右下方移，右边正好到了图片边缘。'
  }[key])
 })

 let aim='cats',engine='yolo'
 function compare(){
  press('aim',aim);press('engine',engine)
  let boxes,input,method,note
  if(engine==='yolo'){
   const door=aim==='door'
   boxes=door?[]:yolo.map(original)
   input='YOLOX-s · 只输入图片'
   method='这个模型只看图片，在固定的 80 个类别里做检测。我们再按类别筛选结果。'
   note={
    cats:'按第六章的规则筛选和去重，留下三只猫的框。',
    door:'类别表里没有「门」，所以筛不出木门的检测框。',
    behind:'类别表里有「猫」，没有「花盆后的猫」。光按类别筛选，三只猫都留下了。'
   }[aim]
  }else if(engine==='dino'){
   const run=dino[aim]
   boxes=run.hits.map(row=>original(row.box))
   input='Grounding DINO · 图片和英文「'+run.q+'」'
   method='把候选框和提示里的词做匹配。这里保留匹配分高于 '+records.grounding.cut+' 的框。'
   note={
    cats:'找猫时，三只猫的框都过了门槛。',
    door:'找木门时，它框出了台阶上方的绿色木门。',
    behind:'要找花盆后面的猫，过了门槛的却只有左边的橘猫。一个框即使和某个词匹配，也未必符合整句描述。'
   }[aim]
  }else{
   boxes=aim==='cats'?answer(aim).map(row=>relative(row.bbox_2d)):[boxFor(aim)]
   input='Qwen3-VL · 图片和中文提问（节选）「'+qwen[aim].q.split('。')[0]+'」'
   method='按要求把位置写成坐标，网页再把坐标画成框。'
   note={
    cats:'让它给每只猫各写一组坐标，它给出了三组。三只猫各有一个框。',
    door:'它框出了木门。切到 Grounding DINO 看看，两个框的左边界略有不同。',
    behind:'它只给出了一组坐标，黄框圈住了右边探出头来的黑白猫。'
   }[aim]
  }
  scene('comparison',boxes)
  write($('model-input'),input);write($('model-method'),method)
  write($('model-note'),note)
  aria($('comparison'),'label',note)
 }
 connect('aim',v=>{aim=v;compare()})
 connect('engine',v=>{engine=v;compare()})
 compare()

 write($('out-back'),qwen.behind.a)
 write($('out-in'),qwen.inside.a)
 write($('dog-answer'),qwen.dog.a)
 // Two identical measured boxes coincide. Zoom the source and its overlay together.
 let zoom=0,close=false
 function showPhoto(t){
  zoom=t
  const c=ctx('check-photo'),x=936*t,y=399*t,w=img.width-x,h=w*2/3
  c.drawImage(img,x,y,w,h,0,0,c.canvas.width,c.canvas.height)
  frames(c,[box.map((v,i)=>i%2?(v*img.height-y)/h:(v*img.width-x)/w)])
 }
 showPhoto(0)
 $('zoom').onclick=()=>{
  const from=zoom
  close=!close
  aria($('zoom'),'pressed',close)
  write($('zoom'),close?'看整张图':'放大看猫爪')
  aria($('check-photo'),'label',close?'花盆挡住黑白猫的一部分，猫爪落在石板上':'两次回答的框都在右侧黑白猫的位置')
  motion('enlarge',580,t=>showPhoto(from+(Number(close)-from)*t))
 }
 connect('check',v=>{
  press('check',v)
  if(!close)$('zoom').click()
  write($('check-note'),(v==='back'?'对，图里只看得出猫在花盆后面。':'两次框住的都是同一只猫。再看它的爪子。')+'花盆挡住了猫的一部分，露出的爪子踩在石板上。图里没有猫钻进花盆的证据。')
 })
 const log=$('observations')
 function record(title,text){
  const row=element('div')
  row.append(element('b','',title),text)
  log.append(row)
 }
 record('Qwen3-VL',qwen.behind.q)
 for(const [k,row] of Object.entries(qwen)){
  record(k==='cats'?row.q:query(k),row.a)
 }
 record('YOLOX-s · 猫',JSON.stringify(yolo))
 for(const row of Object.values(dino)){
  record('Grounding DINO · '+row.q,row.hits.map(hit=>'['+hit.box.join(', ')+']（'+hit.score+'）').join('，'))
 }
}
startReading()

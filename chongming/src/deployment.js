// The six float32 scales are stored alongside signed 8-bit integers, little-endian.
function unpack(packed){
 const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0))
 const src=new DataView(bytes.buffer),out=new DataView(new ArrayBuffer((bytes.length-24)*4))
 let from=0,to=0
 for(const n of [72,8,1152,16,7840,10]){
  const scale=src.getFloat32(from,true);from+=4
  for(let i=0;i<n;i++){
   out.setFloat32(to,src.getInt8(from++)*scale,true)
   to+=4
  }
 }
 if(from!==bytes.length||to!==out.byteLength)throw Error('Unexpected parameter count')
 const raw=new Uint8Array(out.buffer)
 let data=''
 for(let i=0;i<raw.length;i+=4096)data+=String.fromCharCode(...raw.subarray(i,i+4096))
 return btoa(data)
}
function lesson(){
 const {weights,packed,samples,count,score,changed}=records.pocket
 const nets=[digitModel(weights),digitModel(unpack(packed))]
 const pad=$('local-pad'),buffer=document.createElement('canvas'),pen=ctx('local-pad')
 buffer.width=buffer.height=224
 const example=[[[44,49],[89,48],[170,48],[135,105],[101,183]]]
 const fallback=digitInput(example,buffer)
 const strokes=[]
 let pointer=null,step=0
 function paint(c,paths,size,color){
  c.save()
  c.scale(size/224,size/224)
  c.clearRect(0,0,224,224);c.strokeStyle=color
  for(const s of paths)drawInk(c,s)
  c.restore()
 }
 function paintPad(){
  paint(pen,strokes,pad.width,'#203c40')
  $('pen-help').hidden=strokes.length>0
 }
 function process(){
  const ink=digitInput(strokes,buffer),img=ink||fallback
  const {rank,scores}=nets[0](img),top=rank[0]
  $('back-stroke').disabled=$('clear-pad').disabled=!strokes.length
  write($('device-guess'),ink?'模型读成 '+top:strokes.length?'笔画太短，再写大一点。':'等待落笔')
  const heading=ink?'写字框里的笔迹':'示例 7'
  const view=$('pixels-in'),list=$('ranking')
  view.hidden=step===2;list.hidden=step!==2
  if(step===0){
   paint(ctx('pixels-in'),ink?strokes:example,280,'#203c40')
   aria(view,'label',heading+'的原始笔画')
  }else if(step===1)paper(view,img,'整理后的 28 × 28 输入')
  else{
   list.replaceChildren()
   for(const i of rank.slice(0,3))rowMeter(list,'数字 '+i,scores[i].toFixed(2)+'%',scores[i])
  }
  write($('step-text'),heading+' · '+[
   '这是整理前的笔迹，保留了原来的位置。',
   '模型看见 784 个格子。颜色越亮，表示这一格里笔画占得越多。',
   '这里只列得分最高的三个数字。模型选了 '+top+'。得分高也可能认错。'
  ][step])
 }
 function point(e){
  const r=pad.getBoundingClientRect()
  return [clamp((e.clientX-r.left)*224/r.width,0,224),clamp((e.clientY-r.top)*224/r.height,0,224)]
 }
 // Keep a fast stroke from triggering the browser's post-fling tap suppression.
 pad.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault()},{passive:false})
 pad.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  pointer=e.pointerId
  pad.setPointerCapture(pointer)
  strokes.push([point(e)])
  paintPad();write($('device-guess'),'松手看结果')
 }
 pad.onpointermove=e=>{
  if(e.pointerId!==pointer)return
  const points=e.getCoalescedEvents?.()
  for(const p of points?.length?points:[e])strokes[strokes.length-1].push(point(p))
  paintPad()
 }
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
  if(e.pointerId!==pointer)return
  pointer=null
  if(e.type==='pointerup')strokes[strokes.length-1].push(point(e))
  else strokes.pop()
  paintPad();process()
 }
 function reset(n,demo=false){
  pointer=null
  strokes.length=n
  if(demo)strokes.push(...example)
  paintPad();process()
 }
 $('back-stroke').onclick=()=>reset(Math.max(strokes.length-1,0))
 $('clear-pad').onclick=()=>reset(0)
 $('try-seven').onclick=()=>reset(0,true)
 choose('step',0,v=>{step=+v;process()})
 let divisions=10
 const position=rangeControl('weight',n=>{
  const exact=n*divisions/1000,k=Math.round(exact)
  const low=Math.min(Math.floor(exact),divisions-1)
  const gap=Math.abs(k*1000-n*divisions)/(1000*divisions)
  const places=gap>0&&gap<.00005?5:4
  const tick=i=>(i/divisions).toFixed(places)
  write($('weight-val'),(n/1000).toFixed(3))
  write($('code-int'),k)
  write($('recovered'),tick(k))
  write($('low-tick'),tick(low))
  write($('high-tick'),tick(low+1))
  $('low-tick').classList.toggle('nearest',k===low)
  $('high-tick').classList.toggle('nearest',k!==low)
  $('needle').style.left=((exact-low)*100)+'%'
  const how=gap===0?'正好是整数':exact-low===.5?'恰好在两个整数中间，这里取较大的':'取最接近的整数'
  const difference=gap===0?'和原数一样':'与原数相差约 '+gap.toFixed(places)
  write($('rounding'),(n/1000).toFixed(3)+' × '+divisions+' = '+exact+'，'+how+' '+k+'。再用 '+k+' 除以 '+divisions+'，还原值'+difference+'。')
 })
 choose('divisions',10,v=>{divisions=+v;position(+$('weight').value)})
 const raw=atob(weights).length,compact=atob(packed).length
 rowMeter($('bytes'),'原版',raw+' 字节',100)
 rowMeter($('bytes'),'量化版',compact+' 字节',100*compact/raw)
 choose('case',0,v=>{
  const s=samples[v],img=digitPixels(s.data)
  paper($('case-digit'),img,'手写数字 '+s.label)
  const answers=nets.map(run=>run(img).rank[0])
  answers.forEach((value,i)=>{
   const el=$(i?'small-digit':'full-digit')
   write(el,'读成 '+value+(value===s.label?' ✓':' ×'))
   el.className=value===s.label?'correct':'incorrect'
  })
  write($('case-note'),'原图标的是 '+s.label+'。'+(answers[0]===answers[1]?'两版答案相同。试试图三和图四。':'两版答案不同。这里特意选了有分歧的例子。'))
 })
 $('totals').onclick=()=>{
  const el=$('outcome')
  el.hidden=!el.hidden
  write($('totals'),el.hidden?'查看一万张图的成绩':'收起成绩')
  aria($('totals'),'expanded',!el.hidden)
  write(el,'在 '+count+' 张图里，原版认对 '+score[0]+' 张，量化版认对 '+score[1]+' 张。总分只差 1 题，但有 '+changed+' 张图的答案变了。')
 }
 const button=$('time-it'),timing=$('timing')
 button.onclick=async()=>{
  if(button.disabled)return
  button.disabled=true
  timing.replaceChildren()
  const img=digitPixels(samples[0].data),durations=[[],[]]
  for(const run of nets)for(let i=0;i<5;i++)run(img)
  for(let r=0;r<5;r++){
   write(button,'正在测第 '+(r+1)+' 组')
   await new Promise(resolve=>requestAnimationFrame(resolve))
   for(const k of r%2?[1,0]:[0,1]){
    const run=nets[k],t=performance.now()
    for(let i=0;i<20;i++)run(img)
    durations[k].push((performance.now()-t)/20)
   }
  }
  const times=durations.map(values=>values.sort((a,b)=>a-b)[2])
  const tooShort=times.some(t=>t<.0005)
  times.forEach((t,i)=>rowMeter(timing,i?'量化版':'原版',t<.0005?'低于精度':t.toFixed(3)+' 毫秒',100*t/Math.max(...times,.0005)))
  write($('timing-note'),tooShort?'浏览器计时精度不足，无法比较。':'这是这台设备处理一张图的用时，越短越快。存储空间省了约四分之三，计算步骤却没有减少。')
  write(button,'再测一次');button.disabled=false
 }
}
startReading()

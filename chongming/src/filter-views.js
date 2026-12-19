'use strict'
// These canvases show the full 448 × 288 source. Use image coordinates even
// when CSS scales the photo on a phone or a high-density screen.
function photoCursor(canvas,position,select){
 function point(e){
  const [x,y]=at(e,canvas)
  select(Math.min(W-1,Math.floor(x*W)),Math.min(H-1,Math.floor(y*H)))
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  canvas.setPointerCapture(e.pointerId);point(e)
 }
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)}
 canvas.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!delta)return
  e.preventDefault()
  const [x,y]=position()
  select(clamp(x+delta[0],0,W-1),clamp(y+delta[1],0,H-1))
 }
}
// Only the overview receives the optional highlight. The two close-ups and
// the calculations always use the unmodified, once-filtered gray values.
function differenceView(a,b,scale){
 const canvas=makeCanvas(W,H),c=canvas.getContext('2d'),image=c.createImageData(W,H)
 for(let i=0;i<W*H;i++){
  const d=Math.abs(a.data[i]-b.data[i]),t=d*d/(d*d+scale*scale)
  const v=gray.data[i]*.35,j=4*i
  image.data[j]=v+(255-v)*t
  image.data[j+1]=v+(195-v)*t
  image.data[j+2]=v+(48-v)*t
  image.data[j+3]=255
 }
 c.putImageData(image,0,0)
 return canvas
}
function fieldView(id,selected,select){
 const host=$(id+'-view'),one=sel=>host.querySelector(sel)
 const canvas=one('.field-photo canvas'),c=canvas.getContext('2d'),box=one('.field-box')
 const diff=one('.field-diff'),flag=one('.field-mode'),note=one('figcaption')
 const patches=[...host.querySelectorAll('.patch')],labels=patches.map(el=>el.querySelector('span'))
 const small=patches.map(el=>el.querySelector('canvas').getContext('2d'))
 const pw=61,ph=29
 let x=whisker.x,y=whisker.y,values,frames,names,scale,differences,highlight=false
 photoCursor(canvas,()=>[x,y],select)
 function overview(){
  if(highlight&&!differences)differences=differenceView(...values,scale)
  c.drawImage(highlight?differences:frames[selected],0,0)
  const label=highlight?'两图差异':names[selected]
  write(flag,label)
  write(diff,highlight?'返回照片':'标出差异')
  aria(diff,'pressed',highlight)
  patches.forEach((b,i)=>aria(b,'pressed',!highlight&&selected===i))
  write(note,highlight?(values[0]===values[1]?'两张图完全相同。把中间的份数调大试试。':'金色越亮，两张图在这里的灰度差越大。'):'点大图选位置，点特写切换整图。')
 }
 function focus(nx,ny){
  x=nx;y=ny
  const left=clamp(x-(pw-1)/2,0,W-pw),top=clamp(y-(ph-1)/2,0,H-ph)
  box.style.left=left/W*100+'%';box.style.top=top/H*100+'%'
  box.style.width=pw/W*100+'%';box.style.height=ph/H*100+'%'
  // Keep the location clear even at the top edge.
  host.classList.toggle('flags-low',top<68)
  const numbers=values.map(map=>map.data[y*W+x])
  for(const [i,detail] of small.entries()){
   detail.imageSmoothingEnabled=false
   detail.drawImage(frames[i],left,top,pw,ph,0,0,pw*8,ph*8)
   const u=(x-left)*8+4,v=(y-top)*8+4
   for(const [color,w] of [['#261608',6],['#ffda59',3]]){
    detail.lineWidth=w;detail.strokeStyle=color
    detail.strokeRect(u-7,v-7,14,14)
   }
   write(labels[i],names[i]+' · 灰度 '+numbers[i])
   aria(patches[i],'label','看整图，'+names[i]+'，所选灰度 '+numbers[i])
  }
  aria(canvas,'label','第 '+(y+1)+' 行第 '+(x+1)+' 列，'+names[0]+' '+numbers[0]+'，'+names[1]+' '+numbers[1]+'。点照片或用方向键换位置')
 }
 function images(a,b,before,after,contrast){
  if(frames)selected=1
  if(!frames||a!==values[0])frames=[paintMono(a),makeCanvas(W,H)]
  values=[a,b];names=[before,after];scale=contrast;differences=null
  paintMono(b,frames[1]);overview()
 }
 patches.forEach((btn,i)=>btn.onclick=()=>{selected=i;highlight=false;overview()})
 diff.onclick=()=>{highlight=!highlight;overview()}
 return {images,focus}
}
function weightDemo(average){
 const values=cells('weight-values'),weights=cells('weight-kernel')
 values[4].classList.add('focus-cell')
 const slider=$('weight'),view=fieldView('weight',1,focus),sweep=wholeSweep()
 let position=whisker,parts
 function focus(x,y){
  position={x,y}
  const v=tile(x,y),center=v[4],other=total(v)-center,div=8+parts,sum=other+parts*center
  // At weights 1…8, even the smallest nonzero step is at least 1/(15×16).
  // Three decimal places keep those steps distinct. Round the pixel only once.
  const mean=Math.round(sum*1000/div)/1000,out=Math.round(sum/div)
  const equal=average.data[y*W+x],delta=out-equal,max=Number(slider.max)
  const home=x===whisker.x&&y===whisker.y
  view.focus(x,y);shades(values,v)
  write($('weight-point'),home?'白胡须上的这一格':'第 '+(y+1)+' 行 · 第 '+(x+1)+' 列')
  $('weight-home').disabled=home
  write($('weight-sum'),'周围八格合计 '+other+'，中间算 '+parts+' 份，共 '+div+' 份。')
  write($('weight-expression'),'('+other+' + '+center+' × '+parts+') ÷ '+div)
  write($('weight-mean'),(sum*1000%div?'≈ ':'= ')+mean)
  const result=(sum%div?'四舍五入后，':'')+'灰度是 '+out
  let note
  if(other===8*center){
   note='周围八格的平均值和中间一样，算几份都是 '+center+'。'
  }else if(Math.round((other+max*center)/(8+max))===equal){
   // The mean moves monotonically toward the center, so matching rounded
   // endpoints imply the same gray level at every intermediate weight.
   note='从 1 份到 '+max+' 份，四舍五入后都是 '+out+'。'
  }else if(parts===1){
   note=result+'。给中间多算几份试试。'
  }else if(!delta){
   note=result+'，和平分时一样。再往右拖试试。'
  }else{
   note=result+'，比平分时'+(delta>0?'亮':'暗')+'了 '+Math.abs(delta)+'。'
  }
  write($('weight-effect'),note)
 }
 function show(){
  parts=+slider.value
  const k=kernelOnes.slice()
  k[4]=parts
  const rule={k,div:8+parts},filtered=parts===1?average:transform(gray,rule)
  onSlide('weight',parts)
  weights.forEach((el,i)=>{write(el,k[i]);el.classList.toggle('focus-cell',i===4)})
  weights[4].style.background='hsl(174 32% '+(43-2*parts)+'%)'
  view.images(average,filtered,'平分','中间 '+parts+' 份',5)
  focus(position.x,position.y)
  sweep(rule,filtered)
 }
 $('weight-home').onclick=()=>focus(whisker.x,whisker.y)
 slider.oninput=show;show()
}

// The reveal uses the exact full-resolution filter result. A frame may
// advance by many pixels, but the boundary always follows raster order.
function wholeSweep(){
 const stage=$('sweep'),input=$('sweep-in'),out=ctx('sweep-out'),play=$('sweep-play')
 const slider=$('sweep-progress'),values=cells('sweep-nine'),weights=cells('sweep-kernel')
 const size=W*H,hair=whisker.y*W+whisker.x,eye=101*W+164
 const image=makeCanvas(W,H)
 const edge=transform(gray,rules.edge)
 let motionFrame=0,running=false,mode='smooth',smoothRule,smoothed,point=hair,initial=true
 let rule,result,segment=0,elapsed=0,last=0
 input.getContext('2d').drawImage(grayImage,0,0)
 slider.max=size
 // Slow down on complete rows and dwell at two landmarks. A fast pass
 // reveals completed rows with a horizontal guide rather than a flashing dot.
 const sequence=[]
 function to(end,duration,caption,fast=false){
  const start=sequence.length?sequence[sequence.length-1].end:0
  sequence.push({start,end,duration,caption,fast})
 }
 to(W-1,1750,'第一行 · 从左往右')
 to(101*W-1,2000,'加速扫到猫眼',true)
 to(eye,950,'慢放 · 猫眼')
 to(eye,1350,'猫眼')
 to(102*W-1,1350,'慢放 · 猫眼')
 to(whisker.y*W-1,2250,'加速扫到胡须',true)
 to(hair,660,'慢放 · 胡须')
 to(hair,1750,'白胡须')
 to((whisker.y+1)*W-1,1800,'慢放 · 胡须')
 to((H-1)*W-1,1450,'加速扫到最后一行',true)
 to(size-1,1750,'最后一行')
 let lastSample=0
 function displayValues(v){
  shades(values,v)
  values[4].classList.add('focus-cell')
  shades([$('sweep-value')],[result.data[point]])
 }
 function inspect(x,y){
  const v=tile(x,y)
  displayValues(v)
  const eq=$('sweep-eq'),note=$('sweep-note')
  if(mode==='smooth'){
   const weighted=total(v.map((a,i)=>a*rule.k[i]))
   write(eq,meanLabel(weighted,rule.div))
   write(note,'九个乘积相加，再除以总份数。')
  }else{
   const sum=v[1]+v[3]+v[5]+v[7],d=v[4]*4-sum
   write(eq,v[4]+' × 4 − '+sum+' = '+(d<0?'−'+(-d):d))
   if(Math.abs(d)>255){write(note,'差的大小超过 255，新图里显示为白色。');return}
   if(d<0){write(note,'只看差的大小，所以 −'+(-d)+' 记作 '+(-d)+'。');return}
   write(note,'中间格的灰度乘 4，再减去上下左右四格的灰度之和。结果离 0 越远，边缘越亮。')
  }
  if(point===size-1)write(note,'448 × 288 格全部写完。点任一张图，查看那一格。')
  else if(initial&&mode==='smooth')write(note,'现在停在白胡须。九格乘好再相加，除以 '+rule.div+'。')
  else if(!x||!y||x===W-1||y===H-1)write(note,'到了照片边上，缺的格子沿用最近一格。')
 }
 function render(){
  const x=point%W,y=Math.floor(point/W),done=point===size-1
  const step=sequence[segment],moving=running&&step.start!==step.end
  const pct=done?100:Math.min(99,Math.round((point+1)*100/size))
  out.clearRect(0,0,W,H)
  if(y)out.drawImage(image,0,0,W,y,0,0,W,y)
  out.drawImage(image,0,y,x+1,1,0,y,x+1,1)
  stage.style.setProperty('--scan-x',(x+.5)*100/W+'%')
  stage.style.setProperty('--scan-y',(y+.5)*100/H+'%')
  stage.classList.toggle('by-row',running&&step.fast)
  stage.classList.toggle('complete',done)
  stage.classList.toggle('moving',moving)
  progress(slider,point+1)
  write($('sweep-percent'),pct?pct+'%':'<1%')
  const coordinates='第 '+(y+1)+' 行 · 第 '+(x+1)+' 列'
  write($('sweep-where'),done?'已完成 '+size.toLocaleString('en')+' 格':running?step.caption:coordinates)
  aria(slider,'valuetext',coordinates+'，已算出 '+(point+1)+' 格')
  write(play,running?'暂停':reduced.matches?(done?'回到开头':'下一行'):done?'重播':initial?'从头播放':point?'继续':'播放')
  $('sweep-back').disabled=point===0
  $('sweep-next').disabled=done
  $('sweep-end').disabled=done
  if(moving){
   if(last-lastSample>100){displayValues(tile(x,y));lastSample=last}
   write($('sweep-eq'),'已算出 '+(point+1).toLocaleString('en')+' 格')
   write($('sweep-note'),'点任一张图或暂停，查看这一格怎么算。')
  }else inspect(x,y)
 }
 function seek(index,fromStart=false){
  cancelAnimationFrame(motionFrame)
  running=false;initial=fromStart;point=clamp(index,0,size-1)
  render()
 }
 function tick(t){
  if(!running)return
  if(last)elapsed+=clamp(t-last,0,100)
  last=t
  while(elapsed>=sequence[segment].duration){
   elapsed-=sequence[segment].duration
   if(segment===sequence.length-1){seek(size-1);return}
   segment++
  }
  const {start,end,duration,fast}=sequence[segment]
  const n=start+(end-start)*elapsed/duration
  const candidate=fast?Math.floor((n+1)/W)*W-1:Math.floor(n)
  point=Math.max(point,candidate)
  render()
  motionFrame=requestAnimationFrame(tick)
 }
 function playFromHere(){
  if(initial||point===size-1)point=0
  initial=false
  segment=sequence.findIndex(s=>s.end>point)
  const s=sequence[segment]
  elapsed=s.duration*(point-s.start)/(s.end-s.start)
  running=true;last=0;lastSample=-200
  render()
  motionFrame=requestAnimationFrame(tick)
 }
 function pause(){if(running)seek(point)}
 play.onclick=()=>{
  if(reduced.matches){seek(point===size-1?0:point+W);return}
  if(running)pause()
  else playFromHere()
 }
 slider.oninput=()=>seek(+slider.value-1)
 $('sweep-back').onclick=()=>seek(point-1)
 $('sweep-next').onclick=()=>seek(point+1)
 $('sweep-hair').onclick=()=>seek(hair,true)
 $('sweep-end').onclick=()=>seek(size-1)
 for(const canvas of [input,out.canvas]){
  photoCursor(canvas,()=>[point%W,Math.floor(point/W)],(x,y)=>seek(y*W+x))
 }
 function choose(key){
  mode=key
  press('sweep',mode)
  rule=mode==='edge'?rules.edge:smoothRule
  result=mode==='edge'?edge:smoothed
  paintMono(result,image)
  weights.forEach((el,i)=>{
   const n=rule.k[i]
   write(el,n<0?'−'+(-n):n)
   el.className=n<0?'negative':n===0?'zero':''
  })
  render()
 }
 connect('sweep',choose)
 offscreen(input,pause)
 reduced.addEventListener?.('change',()=>seek(point,initial))
 return (newRule,filtered)=>{
  smoothRule=newRule;smoothed=filtered
  write(document.querySelector('[data-sweep=smooth]'),'平滑 · 中间 '+newRule.k[4]+' 份')
  choose(mode)
 }
}

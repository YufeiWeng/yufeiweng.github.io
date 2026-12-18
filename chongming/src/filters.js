'use strict'
const makeCanvas=(w,h)=>{
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas
}
const inkColor=v=>v>=118?'#000':'#fff'
const square=(v)=>rgb([v,v,v])
const total=list=>list.reduce((a,b)=>a+b,0)
const kernelOnes=Array(9).fill(1)
const rules={
 plain:{k:[0,0,0,0,1,0,0,0,0],name:'原图'},
 blur:{k:kernelOnes,div:9,name:'模糊',hint:'九格平分。试试把右上角的 1 改大。'},
 edge:{k:[0,-1,0,-1,4,-1,0,-1,0],abs:true,name:'边缘',hint:'平坦处算出 0。明暗变化大的地方亮起来。'},
 sharpen:{k:[0,-1,0,-1,5,-1,0,-1,0],name:'锐化',hint:'把中间的 5 改成 4，看看原来的明暗还剩多少。'},
 emboss:{k:[-2,-1,0,-1,0,1,0,1,2],add:128,name:'浮雕',hint:'一侧减，另一侧加。平坦处是灰色，看起来像有了凹凸。'}
}
function monoOf(canvas){
 const {width:w,height:h}=canvas
 const a=canvas.getContext('2d').getImageData(0,0,w,h).data
 const data=new Uint8Array(w*h)
 for(let i=0;i<data.length;i++)data[i]=Math.round(.299*a[i*4]+.587*a[i*4+1]+.114*a[i*4+2])
 return {w,h,data}
}
// All filters read the unchanged input and repeat its nearest pixel outside the photo.
function transform({data:a,w,h},{k,div=1,add=0,abs=false}){
 const data=new Uint8ClampedArray(w*h)
 let i=0
 for(let y=0;y<h;y++){
  const top=y===0?0:-w,bottom=y===h-1?0:w
  for(let x=0;x<w;x++,i++){
   const l=x===0?i:i-1,r=x===w-1?i:i+1
   const v=a[l+top]*k[0]+a[i+top]*k[1]+a[r+top]*k[2]+a[l]*k[3]+a[i]*k[4]+a[r]*k[5]+a[l+bottom]*k[6]+a[i+bottom]*k[7]+a[r+bottom]*k[8]
   data[i]=Math.round((abs?Math.abs(v):v)/div+add)
  }
 }
 return {w,h,data}
}
function paintMono({data,w,h},canvas=makeCanvas(w,h)){
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const c=canvas.getContext('2d'),image=c.createImageData(w,h)
 for(let i=0;i<data.length;i++){
  image.data[i*4]=image.data[i*4+1]=image.data[i*4+2]=data[i]
  image.data[i*4+3]=255
 }
 c.putImageData(image,0,0)
 return canvas
}
const onSlide=(id,v)=>{progress($(id),Number(v));write($(id+'-val'),$(id).value)}
function cells(id){
 const host=$(id)
 return kernelOnes.map(()=>{
  const cell=document.createElement('span')
  host.append(cell);return cell
 })
}
function shades(list,values){
 values.forEach((n,i)=>{
  list[i].style.background=square(n)
  list[i].style.color=inkColor(n)
  write(list[i],n)
 })
}
function tile(x,y){
 return kernelOnes.map((_,i)=>gray.data[(y+Math.floor(i/3)-1)*W+x+i%3-1])
}
function meanLabel(sum,n){
 return sum+' ÷ '+n+(sum%n?' ≈ ':' = ')+Math.round(sum/n)
}
function offscreen(el,fn){
 new IntersectionObserver(([e])=>{if(!e.isIntersecting)fn()}).observe(el)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)fn()})
}
function noiseDemo(){
 const frame=$('noise-view'),split=$('split'),passes=$('passes'),play=$('intro-play')
 const image=source.getContext('2d').getImageData(0,0,W,H)
 const bands=[0,1,2].map(()=>({w:W,h:H,data:new Uint8ClampedArray(W*H)}))
 let seed=303
 // Apply identical, deterministic lightness noise to all three channels.
 for(let i=0;i<W*H;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const delta=Math.round(104*(seed/4294967296-.5))
  for(let ch=0;ch<3;ch++)bands[ch].data[i]=image.data[i*4+ch]+delta
 }
 let plane=bands,local=false,elapsed=0,last=0,active=false,paused=false,raf=0
 const cache=[]
 function layer(n){
  while(cache.length<=n){
   if(cache.length)plane=plane.map(b=>transform(b,rules.blur))
   const canvas=makeCanvas(W,H)
   for(let i=0;i<W*H;i++)for(let ch=0;ch<3;ch++)image.data[i*4+ch]=plane[ch].data[i]
   canvas.getContext('2d').putImageData(image,0,0)
   cache.push(canvas)
  }
  return cache[n]
 }
 function paint(n){
  progress(passes,n);write($('pass-count'),n)
  const pos=local?[39,172,168,108]:[0,0,W,H]
  ctx('grain').drawImage(layer(0),...pos,0,0,W,H)
  ctx('smooth').drawImage(layer(n),...pos,0,0,W,H)
  write($('tag-after'),n?'平滑 '+n+' 次':'未平滑')
  write($('detail'),local?'看全图':'放大胡须')
  aria(passes,'valuetext',n+' 次')
 }
 function divide(percent){
  split.value=Math.round(percent)
  frame.style.setProperty('--split',split.value+'%')
  $('tag-before').hidden=percent<26
  $('tag-after').hidden=percent>73
  aria(split,'valuetext','左边原图占 '+split.value+'%')
 }
 function halt(pause=false){
  cancelAnimationFrame(raf);active=false;last=0;paused=pause
  play.hidden=reduced.matches;write(play,pause?'继续':'重播')
 }
 function tick(t){
  if(!active)return
  if(last)elapsed+=Math.min(120,t-last)
  last=t
  const n=elapsed<3100?2:elapsed<4900?6:2
  if(Number(passes.value)!==n)paint(n)
  const v=elapsed<3100?95-78*ease(clamp((elapsed-380)/2720,0,1)):17+29*ease(clamp((elapsed-3900)/1600,0,1))
  divide(v)
  if(elapsed>=5500)halt()
  else raf=requestAnimationFrame(tick)
 }
 function start(){
  if(!paused){elapsed=0;paint(2);divide(95)}
  active=true;paused=false;write(play,'暂停');raf=requestAnimationFrame(tick)
 }
 play.onclick=()=>active?halt(true):start()
 split.oninput=()=>{halt();divide(+split.value)}
 passes.oninput=()=>{halt();if(+split.value>73)divide(46);paint(+passes.value)}
 $('detail').onclick=()=>{halt();local=!local;paint(+passes.value)}
 reduced.addEventListener?.('change',()=>{halt();divide(46)})
 offscreen(frame,()=>{if(active)halt(true)})
 paint(2);divide(46)
 if(reduced.matches||document.hidden||location.hash&&location.hash!=='#first')halt()
 else start()
}
function noisyPoint(){
 const list=cells('spot-nine'),out=$('spot-out'),input=$('bright'),play=$('add-nine')
 let step=0,tid=0
 function paint(){
  const n=+input.value
  const vals=kernelOnes.map((_,i)=>i===4?n:80)
  onSlide('bright',n);press('bright',String(n))
  shades(list,vals);shades([out],[Math.round(total(vals)/9)])
  list.forEach((el,i)=>el.classList.toggle('lit',step>i))
  list[4].classList.add('focus-cell')
  const mid=step>0&&step<=9
  out.classList.toggle('pending',mid)
  const eq=$('spot-eq'),note=$('spot-note')
  if(mid){
   const sum=total(vals.slice(0,step))
   write(eq,(sum-vals[step-1])+' + '+vals[step-1]+' = '+sum)
   write(note,step===9?'九格都加完了，最后再除以 9。':'已加到第 '+step+' 格，共 9 格。')
  }else{
   const v=total(vals)
   write(eq,step===10?meanLabel(v,9):'('+n+' + 80 × 8) ÷ 9'+(v%9?' ≈ ':' = ')+Math.round(v/9))
   write(note,n===80?'九格一样亮，取平均后不变。':'中间从 '+n+' 降到 '+Math.round(v/9)+'，亮点变淡了。')
  }
  write(play,mid?(tid?'暂停':step===9?'除以 9':reduced.matches?'下一格':'继续'):step===10?'再算一次':'看怎么算')
 }
 function pause(){clearTimeout(tid);tid=0;paint()}
 function advance(){
  step=step===10?1:step+1
  tid=reduced.matches||step===10?0:setTimeout(advance,step===9?1050:480)
  paint()
 }
 play.onclick=()=>tid?pause():advance()
 input.oninput=()=>{step=0;pause()}
 connect('bright',n=>{input.value=n;input.oninput()})
 offscreen($('spot-nine'),pause)
 reduced.addEventListener?.('change',pause);paint()
}
function sampling(){
 const c=ctx('crop'),loc=ctx('locator'),list=cells('real-nine')
 const presets={hair:whisker,eye:{x:164,y:101},coat:{x:134,y:169}}
 let base,px=7,py=4
 const step=48,cols=15,rows=9
 const deltas={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}
 function render(){
  const x=base.x-7+px,y=base.y-4+py
  const values=tile(x,y),sum=total(values)
  c.imageSmoothingEnabled=false
  c.drawImage(grayImage,base.x-7,base.y-4,cols,rows,0,0,cols*step,rows*step)
  c.lineWidth=1;c.strokeStyle='#ffffff40'
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)c.strokeRect(i*step,j*step,step,step)
  c.fillStyle='#19161a44'
  c.beginPath();c.rect(0,0,cols*step,rows*step);c.rect((px-1)*step,(py-1)*step,3*step,3*step);c.fill('evenodd')
  for(const [lw,color] of [[10,'#24180d'],[5,'#ffda59']]){
   c.strokeStyle=color;c.lineWidth=lw
   c.strokeRect((px-1)*step,(py-1)*step,3*step,3*step)
  }
  c.lineWidth=3;c.strokeRect(px*step+2,py*step+2,step-4,step-4)
  shades(list,values);list[4].classList.add('focus-cell')
  write($('position'),'第 '+(py+1)+' 行 · 第 '+(px+1)+' 列')
  write($('real-eq'),meanLabel(sum,9))
  const out=$('real-change')
  out.replaceChildren()
  for(const n of [values[4],Math.round(sum/9)]){
   const sw=document.createElement('span')
   shades([sw],[n]);if(out.childNodes.length)out.append(' → ')
   out.append(sw)
  }
  aria(c.canvas,'label','放大图第 '+(py+1)+' 行第 '+(px+1)+' 列，中心灰度 '+values[4]+'，平均后 '+Math.round(sum/9)+'。方向键移动')
  for(const button of all('[data-step]')){
   const [dx,dy]=deltas[button.dataset.step]
   button.disabled=px+dx<1||px+dx>13||py+dy<1||py+dy>7
  }
 }
 function pickRegion(key){
  base=presets[key];px=7;py=4
  loc.drawImage(source,0,0)
  for(const [lw,color] of [[10,'#39270b'],[5,'#ffda59']]){
   loc.lineWidth=lw;loc.strokeStyle=color
   loc.strokeRect(base.x-7,base.y-4,15,9)
  }
  press('target',key);render()
 }
 function move(x,y){px=clamp(x,1,13);py=clamp(y,1,7);render()}
 function pressKey(key){const [dx,dy]=deltas[key];move(px+dx,py+dy)}
 function drag(e){const [x,y]=at(e,c.canvas);move(Math.floor(x*cols),Math.floor(y*rows))}
 c.canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  c.canvas.setPointerCapture(e.pointerId);drag(e)
 }
 c.canvas.onpointermove=e=>{if(c.canvas.hasPointerCapture(e.pointerId))drag(e)}
 c.canvas.onkeydown=e=>{
  const key=e.key.replace(/^Arrow/,'').toLowerCase()
  if(!Object.hasOwn(deltas,key))return
  e.preventDefault();pressKey(key)
 }
 connect('target',pickRegion);connect('step',pressKey)
 pickRegion('hair')
}
function slideDemo(){
 const left=ctx('film-in'),right=ctx('film-out'),input=$('cursor'),run=$('run-film')
 const s=48,origin={x:whisker.x-3,y:whisker.y-2}
 const lookup=Array.from({length:35},(_,i)=>{
  const sum=total(tile(origin.x+i%7,origin.y+Math.floor(i/7)))
  return {sum,v:Math.round(sum/9)}
 })
 let timer=0
 function show(){
  const i=+input.value-1,x=i%7,y=Math.floor(i/7)
  progress(input)
  for(const c of [left,right]){c.clearRect(0,0,432,336);c.imageSmoothingEnabled=false}
  left.drawImage(grayImage,origin.x-1,origin.y-1,9,7,0,0,432,336)
  left.fillStyle='#14131855'
  left.beginPath();left.rect(0,0,432,336);left.rect(x*s,y*s,3*s,3*s);left.fill('evenodd')
  for(let row=0;row<7;row++)for(let col=0;col<9;col++){
   left.strokeStyle='#ffffff5a';left.lineWidth=1;left.strokeRect(col*s,row*s,s,s)
   if(!row||row===6||!col||col===8)continue
   const n=(row-1)*7+col-1
   right.fillStyle=n>i?'#d2cdc255':square(lookup[n].v)
   right.fillRect(col*s+1,row*s+1,s-2,s-2)
  }
  left.setLineDash([6,5]);left.lineWidth=2;left.strokeStyle='#fffcf0'
  left.strokeRect(s,s,7*s,5*s);left.setLineDash([])
  for(const [c,color,x0,y0,size] of [[left,'#ffda59',x,y,3],[right,'#dd543d',x+1,y+1,1]]){
   c.lineWidth=9;c.strokeStyle=c===left?'#35260e':'#fff9eb'
   c.strokeRect(x0*s+4,y0*s+4,size*s-8,size*s-8)
   c.lineWidth=5;c.strokeStyle=color;c.strokeRect(x0*s+4,y0*s+4,size*s-8,size*s-8)
  }
  left.lineWidth=3;left.strokeRect((x+1)*s+1,(y+1)*s+1,s-2,s-2)
  write($('film-count'),(i+1)+' / 35');write($('film-eq'),meanLabel(lookup[i].sum,9))
  const note=i===34?'35 格都算完了。原来 7 × 5 格，现在还是 7 × 5 格。':i===0?'只画虚线内的 7 × 5 格。外围一圈是照片里的邻居。':x===0?'换行了。回到下一行开头，再往右走。':i===17?'又到那格白胡须了。163 变成了 135。':'小窗右移一格，有 6 格和上一步重叠。'
  write($('film-note'),note)
  write(run,reduced.matches?(i===34?'回到开头':'看结果'):timer?'暂停':i===34?'重播':i===0?'播放':'继续')
  $('backstep').disabled=i===0;$('nextstep').disabled=i===34
  aria(input,'valuetext','第 '+(i+1)+' 格，'+meanLabel(lookup[i].sum,9))
 }
 function manual(v){clearTimeout(timer);timer=0;input.value=v;show()}
 function advance(){
  const i=+input.value
  if(i===35){manual(i);return}
  timer=setTimeout(()=>{input.value=i+1;advance()},i===18?1200:i%7===0?620:365)
  show()
 }
 run.onclick=()=>{
  if(reduced.matches){manual(+input.value===35?1:35);return}
  if(timer){manual(input.value);return}
  if(+input.value===35)input.value=1
  advance()
 }
 $('backstep').onclick=()=>manual(+input.value-1)
 $('nextstep').onclick=()=>manual(+input.value+1)
 input.oninput=()=>manual(input.value)
 const pause=()=>manual(input.value)
 offscreen(left.canvas,pause);reduced.addEventListener?.('change',pause)
 show()
}
function weightDemo(){
 const window=tile(whisker.x,whisker.y),other=total(window)-window[4]
 const values=cells('weight-values'),weights=cells('weight-kernel')
 shades(values,window)
 values[4].classList.add('focus-cell')
 const slider=$('weight')
 function strip(id,img){
  const c=ctx(id)
  c.imageSmoothingEnabled=false
  c.drawImage(img,whisker.x-22,whisker.y-7,45,16,0,0,360,128)
  c.lineWidth=2;c.strokeStyle='#ffda59';c.strokeRect(174,54,12,12)
 }
 function show(){
  const n=+slider.value,div=8+n,k=kernelOnes.slice()
  k[4]=n
  onSlide('weight',n)
  weights.forEach((el,i)=>{write(el,k[i]);el.classList.toggle('focus-cell',i===4)})
  weights[4].style.background='hsl(174 32% '+(50-2.7*n)+'%)'
  const sum=other+n*window[4]
  write($('weight-sum'),'周围八格合计 '+other+'，中间算 '+n+' 份，共 '+div+' 份。')
  write($('weight-eq'),'('+other+' + '+window[4]+' × '+n+') ÷ '+div+(sum%div?' ≈ ':' = ')+Math.round(sum/div))
  strip('weighted-hair',paintMono(transform(gray,{k,div})))
  write($('weight-caption'),'中间 '+n+' 份 · '+Math.round(sum/div))
 }
 strip('equal-hair',paintMono(transform(gray,rules.blur)))
 slider.oninput=show;show()
}
function sharper(){
 const boxes=cells('cross'),v=tile(whisker.x,whisker.y),c=ctx('sharp-photo')
 const neighbors=v[1]+v[3]+v[5]+v[7],d=4*v[4]-neighbors
 const frames={plain:grayImage}
 function apply(mode){
  press('sharp',mode)
  const rule=rules[mode],isPlain=mode==='plain',isEdge=mode==='edge'
  if(!frames[mode])frames[mode]=paintMono(transform(gray,rule))
  c.imageSmoothingEnabled=false
  c.drawImage(frames[mode],whisker.x-45,whisker.y-17,90,35,0,0,720,280)
  c.strokeStyle='#ffdb68';c.lineWidth=3;c.strokeRect(352,132,16,16)
  for(let i=0;i<9;i++){
   const cell=boxes[i]
   cell.className=i===4?'focus-cell':i%2?'neighbor':'unused'
   if(isPlain){
    write(cell,i%2||i===4?v[i]:'')
    cell.style.background=square(v[i]);cell.style.color=inkColor(v[i])
   }else{
    cell.style.background='';cell.style.color=''
    write(cell,i===4?rule.k[i]:i%2?'−1':'0')
   }
  }
  const answer=isPlain?v[4]:isEdge?d:d+v[4]
  write($('sharp-tag'),rule.name+' · '+answer)
  write($('sharp-what'),isPlain?'上下左右四格相加':isEdge?'四个差相加，中间格用了四次':'原灰度加上四个差的总和')
  write($('sharp-eq'),isPlain?v[1]+' + '+v[3]+' + '+v[5]+' + '+v[7]+' = '+neighbors:isEdge? v[4]+' × 4 − '+neighbors+' = '+d:v[4]+' + '+d+' = '+answer)
  write($('sharp-note'),isPlain?'正中间是 163，四个角这次不用。':isEdge?'−1 表示减去这一格。四个角乘 0。':'中间多加一次，表里的 4 就变成了 5。')
  aria(c.canvas,'label',rule.name+'，黄框中的灰度是 '+answer)
 }
 connect('sharp',apply);apply('plain')
}
function conclusion(){
 const regions=[{x:134,y:169,label:'脸颊的毛发'}, {...whisker,label:'白胡须'}]
 const map=transform(gray,rules.edge)
 const cards=regions.map(({x,y,label},i)=>{
  const id=i?'b':'a',c=ctx(id+'-patch'),v=map.data[y*W+x]
  return {c,x,y,v,label,node:$(id+'-label'),name:i?'乙':'甲'}
 })
 let open=false
 function paint(t){
  for(const {x,y,c,v} of cards){
   if(t===0){
    c.fillStyle=square(v);c.fillRect(0,0,400,300)
    c.font='500 64px Georgia,serif';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#fffdf7';c.fillText(v,200,150)
   }else{
    const w=1+135*t,h=w*.75
    c.imageSmoothingEnabled=false
    c.drawImage(source,x+.5-w/2,y+.5-h/2,w,h,0,0,400,300)
    c.lineWidth=7;c.strokeStyle='#39220e';c.beginPath();c.arc(200,150,16,0,2*Math.PI);c.stroke()
    c.lineWidth=4;c.strokeStyle='#ffda59';c.stroke()
   }
  }
 }
 function finish(){
  for(const {c,v,node,name,label} of cards){
   const text=open?name+' · '+label+' · '+v:name
   write(node,text);aria(c.canvas,'label',open?text:name+'，边缘值 '+v)
  }
  write($('clue-note'),open?'两处明暗都变了。要认出胡须，还得看周围的形状。':'只看这一个数，能分得清吗？')
 }
 $('reveal').onclick=()=>{
  open=!open;stop('reveal')
  write($('reveal'),open?'只看数字':'拉远看看')
  if(open)motion('reveal',1150,paint,finish)
  else{paint(0);finish()}
 }
 reduced.addEventListener?.('change',()=>{stop('reveal');paint(open?1:0);finish()})
 paint(0);finish()
}
let gray,grayImage
async function filters(){
 navigation()
 const cat=new Image()
 cat.src=media['cat-reference']
 await cat.decode()
 source=makeCanvas(W,H)
 source.getContext('2d').drawImage(cat,0,0)
 gray=monoOf(source);grayImage=paintMono(gray)
 noiseDemo();noisyPoint();sampling();slideDemo();weightDemo();sharper();filterLab();conclusion()
 const dest=$(location.hash.slice(1))
 if(dest?.matches('section'))dest.scrollIntoView()
 document.body.dataset.ready='1'
}
filters()

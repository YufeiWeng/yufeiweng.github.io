'use strict'
const paperTone=[248,244,231],steel=[30,51,57],accent=[167,60,42]
function makeCanvas(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
function canvasMap(canvas,channel=-1){
 const w=canvas.width,h=canvas.height
 return differenceMap(canvas.getContext('2d').getImageData(0,0,w,h).data,w,h,channel)
}
function thresholdImage(c,values,w,h,minimum,bg=paperTone,fg=steel){
 const frame=c.createImageData(w,h)
 for(let i=0;i<values.length;i++){
  const color=values[i]>=minimum?fg:bg
  for(let k=0;k<3;k++)frame.data[4*i+k]=color[k]
  frame.data[i*4+3]=255
 }
 c.putImageData(frame,0,0)
}
function watchReveal(map){
 const host=$('wipe-frame'),handle=$('wipe'),play=$('sweep'),end=$('show-ink')
 renderInk($('portrait'),map)
 function move(v){
  handle.value=Math.round(v)
  host.style.setProperty('--split',v+'%')
  host.querySelector('.before-tag').hidden=v<19
  host.querySelector('.after-tag').hidden=v>81
  aria(handle,'valuetext','照片占 '+handle.value+'%，其余为线稿')
  write(end,v<1?'回到对照':'只看线稿')
 }
 // Measure only time actually spent looking at the demonstration.
 let elapsed=0,visible=false,running=false,last=0,frame=0,paused=false
 const duration=5700
 function controls(){
  write(play,running?'暂停':paused?'继续':'重播')
  play.hidden=reduced.matches
  write($('wipe-status'),running?'看毛发怎样变成线条':+handle.value===0?'线越深，附近的变化越大':'拖动分界线对照')
 }
 function suspend(){cancelAnimationFrame(frame);frame=0;last=0}
 function halt(pause=false){
  suspend();running=false;paused=pause;controls()
 }
 function tick(now){
  frame=0
  if(last)elapsed+=Math.min(now-last,90)
  last=now
  let val=100
  if(elapsed<3350) val=100*(1-ease(clamp((elapsed-380)/2970,0,1)))
  else val=49*ease(clamp((elapsed-4000)/1700,0,1))
  move(val)
  if(elapsed>=duration)halt()
  else frame=requestAnimationFrame(tick)
 }
 function sync(){
  if(!running||!visible||document.hidden){suspend();return}
  if(!frame)frame=requestAnimationFrame(tick)
 }
 function begin(){
  running=true;elapsed=0;move(100);controls();sync()
 }
 function position(v){move(v);halt()}
 play.onclick=()=>{if(running)halt(true);else if(paused){running=true;paused=false;controls();sync()}else begin()}
 end.onclick=()=>position(+handle.value===0?49:0)
 let startX=null
 function drag(e){position(Math.round(at(e,host)[0]*100))}
 host.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  host.setPointerCapture(e.pointerId)
  startX=e.pointerType==='touch'?e.clientX:null
  if(startX===null)drag(e)
 }
 host.onpointermove=e=>{
  if(!host.hasPointerCapture(e.pointerId))return
  if(startX!==null&&Math.abs(e.clientX-startX)<6)return
  startX=null;drag(e)
 }
 host.onpointerup=e=>{if(host.hasPointerCapture(e.pointerId))drag(e)}
 handle.oninput=()=>position(Number(handle.value))
 new IntersectionObserver(([row])=>{visible=row.intersectionRatio>=.4;sync()},{threshold:[0,.4],rootMargin:'-55px 0px 0px'}).observe(host)
 document.addEventListener('visibilitychange',sync)
 reduced.addEventListener?.('change',()=>position(49))
 if(reduced.matches||(location.hash&&location.hash!=='#first'))position(49)
 else begin()
}
// In both exercises each button sits in the gap between the values it compares.
function walkPairs(values,vertical,initial,paint){
 const chips=vertical?$('column'):$('pixel-row'),gaps=vertical?$('changes'):$('gaps')
 const action=vertical?$('auto-slice'):$('auto-pair')
 const swatches=values.map(n=>{
  const cell=document.createElement('span')
  cell.textContent=n;cell.style.backgroundColor=rgb([n,n,n])
  cell.style.color=n>=118?'#000':'white'
  chips.append(cell);return cell
 })
 const results=values.slice(1).map((b,i)=>{
  const a=values[i],node=document.createElement('button')
  const diff=Math.abs(b-a)
  node.textContent=diff
  aria(node,'label',a+' 和 '+b+'，相差 '+diff)
  node.onclick=()=>select(i)
  node.onkeydown=e=>{
   const advance={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key]
   if(!advance)return
   e.preventDefault();const k=clamp(i+advance,0,values.length-2)
   select(k);results[k].focus()
  }
  gaps.append(node);return node
 })
 let index=initial,timer=0
 function rest(){
  clearTimeout(timer);timer=0
  write(action,reduced.matches?'下一对':'扫一遍')
 }
 function select(i,scanning=false){
  if(!scanning)rest()
  index=i
  swatches.forEach((el,k)=>el.classList.toggle('chosen',k===i||k===i+1))
  results.forEach((el,k)=>aria(el,'pressed',k===i))
  const a=values[i],b=values[i+1]
  const eq=$(vertical?'slice-eq':'pair-eq'),answer=document.createElement('strong')
  answer.textContent=Math.abs(a-b)
  eq.replaceChildren(Math.max(a,b)+' − '+Math.min(a,b)+' = ',answer)
  paint(i,a,b)
 }
 action.onclick=()=>{
  if(reduced.matches){select((index+1)%results.length);return}
  if(timer){rest();return}
  write(action,'停在这里')
  function visit(i){
   select(i,true)
   timer=setTimeout(()=>{if(i+1<results.length)visit(i+1);else select(initial)},i===initial||vertical&&i===3?1550:900)
  }
  visit(0)
 }
 reduced.addEventListener?.('change',rest)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)rest()})
 new IntersectionObserver(([e])=>{if(!e.isIntersecting)rest()}).observe(chips)
 select(initial)
 return select
}
function paperPair(){
 const select=walkPairs([48,51,53,211,215,219,219],false,2,(i,a,b)=>{
  write($('pair-tell'),i===2?'相差 158，刚好跨过了纸边。':i===5?'两格都很亮，相差却是 0。':(i<2?'还在桌面上':'还在纸面上')+'，只差 '+Math.abs(a-b)+'。')
 })
 $('paper-bright').onclick=()=>select(5)
 $('paper-edge').onclick=()=>select(2)
}
function whiskerColumn(map){
 const x=whisker.x,y=whisker.y,top=y-3
 const values=Array.from({length:7},(_,i)=>map.gray[(top+i)*W+x])
 const loc=ctx('origin'),macro=ctx('macro')
 loc.drawImage(source,0,0)
 loc.lineWidth=10;loc.strokeStyle='#35200b';loc.strokeRect(x-28,y-18,56,36)
 loc.lineWidth=6;loc.strokeStyle='#ffda59';loc.strokeRect(x-28,y-18,56,36)
 macro.imageSmoothingEnabled=false
 macro.drawImage(source,x-28,y-18,56,36,0,0,W,H)
 macro.lineWidth=9;macro.strokeStyle='#35200b';macro.strokeRect(221,117,14,62)
 macro.lineWidth=5;macro.strokeStyle='#ffda59';macro.strokeRect(221,117,14,62)
 const c=ctx('slice'),slot=64,height=7*slot
 let chosen=2
 function mark(i){
  // Keep the source pixels square as the width of the illustration changes.
  const width=2*Math.round(height*c.canvas.clientWidth/(2*c.canvas.clientHeight))
  if(!width)return
  if(c.canvas.width!==width)c.canvas.width=width
  const col=(width-slot)/2,n=Math.ceil(col/slot)
  c.imageSmoothingEnabled=false
  c.drawImage(source,x-n,top,2*n+1,7,col-n*slot,0,(2*n+1)*slot,height)
  c.strokeStyle='rgba(255,255,255,.23)';c.lineWidth=1.8
  for(let k=1;k<7;k++){c.beginPath();c.moveTo(0,k*slot);c.lineTo(width,k*slot);c.stroke()}
  for(let k=col-n*slot;k<width;k+=slot){c.beginPath();c.moveTo(k,0);c.lineTo(k,height);c.stroke()}
  c.strokeStyle='#ffda59';c.lineWidth=3
  c.strokeRect(col,0,slot,height)
  c.lineWidth=10;c.strokeStyle='#251809';c.strokeRect(col,i*slot+4,slot,2*slot-8)
  c.lineWidth=6;c.strokeStyle='#ffda59';c.strokeRect(col,i*slot+4,slot,2*slot-8)
  c.setLineDash([10,7]);c.lineWidth=3;c.beginPath();c.moveTo(col+slot+5,(i+1)*slot);c.lineTo(width,(i+1)*slot);c.stroke();c.setLineDash([])
 }
 const select=walkPairs(values,true,2,(i,a,b)=>{
  chosen=i;mark(i)
  const where=i===2?'进入白胡须':i===3?'离开白胡须':'附近的毛发'
  write($('slice-tell'),where+'，从 '+a+' 到 '+b+'，'+(a<b?'变亮':'变暗')+'了 '+Math.abs(a-b)+'。')
 })
 new ResizeObserver(()=>mark(chosen)).observe(c.canvas)
 $('upper').onclick=()=>select(2)
 $('lower').onclick=()=>select(3)
}
function directionPaper(){
 // Measure the image first, then add the explanatory arrows and dots.
 const img=makeCanvas(120,102),g=img.getContext('2d')
 g.fillStyle='#365359';g.fillRect(0,0,120,102)
 g.fillStyle='#fffcf3';g.fillRect(28,12,64,78)
 const map=canvasMap(img),result=makeCanvas(120,102)
 const c=ctx('paper'),out=ctx('paper-result')
 function draw(mode){
  const horizontal=mode!=='y',vertical=mode!=='x'
  press('dir',mode)
  thresholdImage(result.getContext('2d'),mode==='x'?map.dx:mode==='y'?map.dy:map.strength,120,102,30,[246,242,229],accent)
  out.imageSmoothingEnabled=false
  const desc={x:'每一行都左右比，找到的点排成两条竖线。',y:'每一列都上下比，找到的点排成两条横线。',both:'把两个方向找到的线合起来，四条纸边就齐了。'}[mode]
  write($('dir-tell'),desc)
  aria($('paper-result'),'label',desc)
  function arrow(isX,sweep,spread){
   c.save()
   c.translate(240,204)
   if(!isX)c.rotate(Math.PI/2)
   const len=isX?198:187,side=isX?128:156
   const tip=(sweep*2-1)*len
   c.lineCap='round';c.lineJoin='round'
   c.strokeStyle='#913524';c.lineWidth=6
   c.setLineDash([12,10])
   c.beginPath();c.moveTo(-len,0);c.lineTo(len,0);c.stroke()
   c.setLineDash([]);c.strokeStyle='#ffe598'
   c.beginPath();c.moveTo(len-14,-12);c.lineTo(len,0);c.lineTo(len-14,12);c.stroke()
   for(const x of [-side,side]){
    if(x>tip)continue
    c.beginPath();c.arc(x,0,11,0,2*Math.PI);c.fillStyle='#a73828';c.fill();c.lineWidth=4;c.stroke()
    if(spread<1){
     out.fillStyle='#a73828';out.beginPath()
     out.arc(240+(isX?x:0),204+(isX?0:x),10*(1-spread),0,Math.PI*2)
     out.fill()
    }
   }
   if(sweep<1){c.fillStyle='#ffda59';c.beginPath();c.arc(tip,0,12,0,Math.PI*2);c.fill();c.strokeStyle='#552818';c.lineWidth=4;c.stroke()}
   c.restore()
  }
  function frame(t){
   c.imageSmoothingEnabled=false;c.drawImage(img,0,0,480,408)
   const sweep=Math.min(1,t/.59),spread=Math.max(0,(t-.59)/.41)
   out.fillStyle='#f6f2e5';out.fillRect(0,0,480,408)
   // First mark the crossings in one row/column, then show all other rows/columns.
   if(spread>0){
    out.save()
    out.beginPath()
    if(horizontal)out.rect(0,204*(1-spread),480,408*spread)
    if(vertical)out.rect(240*(1-spread),0,480*spread,408)
    out.clip()
    out.drawImage(result,0,0,480,408)
    out.restore()
   }
   if(horizontal)arrow(true,sweep,spread)
   if(vertical)arrow(false,sweep,spread)
  }
  stop('direction')
  return frame
 }
 connect('dir',mode=>motion('direction',2200,draw(mode)))
 reduced.addEventListener?.('change',()=>draw(document.querySelector('[data-dir][aria-pressed=true]').dataset.dir)(1))
 draw('x')(1)
}
function cutExperiment(map){
 const frame=makeCanvas(W,H),c=ctx('binary'),slider=$('cut'),button=$('toggle-crop')
 let zoom=false
 const a=whisker.y*W+whisker.x
 // The same two output pixels are highlighted in the full view and the detail.
 function detail(left,top,size,cols,rows){
  const dx=Math.floor(cols/2),dy=rows/2-1
  const x=left+dx*size,y=top+dy*size
  c.drawImage(frame,whisker.x-dx,whisker.y-dy,cols,rows,left,top,cols*size,rows*size)
  c.strokeStyle='#b83e21';c.lineWidth=4
  c.strokeRect(x-2,y-2,size+4,2*size+4)
  c.beginPath();c.moveTo(x-2,y+size);c.lineTo(x+size+2,y+size);c.stroke()
  if(zoom){
   c.font='bold 30px sans-serif';c.textAlign='center';c.textBaseline='middle'
   for(const k of [0,1]){
    const diff=map.strength[a+k*W]
    c.fillStyle=diff>=+slider.value?rgb(paperTone):rgb(steel)
    c.fillText(diff,x+size/2,y+size*(.5+k))
   }
  }
 }
 function paint(){
  const cut=+slider.value,up=map.strength[a]>=cut,down=map.strength[a+W]>=cut
  progress(slider,cut);press('cut',String(cut));write($('cut-value'),cut)
  for(const [key,on] of [['pass-up',up],['pass-down',down]]){
   const el=$(key);el.dataset.pass=on;write(el,on?'画出来':'略过')
  }
  thresholdImage(frame.getContext('2d'),map.strength,W,H,cut)
  c.imageSmoothingEnabled=false
  if(zoom){
   detail(-20,0,72,13,8)
  }else{
   c.drawImage(frame,0,0,896,576)
   const x=(whisker.x+.5)*2,y=(whisker.y+1)*2
   c.strokeStyle='#b83e21';c.lineWidth=4;c.beginPath();c.arc(x,y,22,0,2*Math.PI);c.stroke()
   c.setLineDash([9,7]);c.lineWidth=2;c.beginPath();c.moveTo(x+13,y+18);c.lineTo(x+57,y+78);c.lineTo(657,y+78);c.stroke();c.setLineDash([])
   detail(657,368,30,7,6)
   c.lineWidth=2;c.strokeRect(657,368,210,180)
  }
  write($('map-tag'),zoom?'深色格达到了门槛':'右下角是胡须特写')
  write(button,zoom?'看整张':'放大胡须')
  const what=down?'红框里的两格都留下了':up?'红框里只有上面那格达到了门槛，它的差值是 44':'红框里的两格都没达到门槛'
  write($('cut-tell'),'门槛是 '+cut+'，'+what+'。')
  aria($('binary'),'label',(zoom?'胡须附近':'整张照片')+'的边缘，门槛 '+cut+'，'+what)
 }
 connect('cut',value=>{slider.value=value;paint()})
 slider.oninput=paint;button.onclick=()=>{zoom=!zoom;paint()}
 paint()
}

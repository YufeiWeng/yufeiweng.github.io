// The embedded stream is only signed, row-differenced CT values. No file headers.
function readScans(){
 const bytes=atob(/*planes*/"")
 let pos=0
 function plane(w,h){
  const data=new Int16Array(w*h)
  let last=0
  for(let i=0;i<data.length;i++){
   if(i%w===0)last=0
   let u=bytes.charCodeAt(pos++)
   if(u>=128)u=(u-128)+(bytes.charCodeAt(pos++)<<7)
   last+=(u>>>1)^-(u&1)
   data[i]=last
  }
  return data
 }
 const main=plane(400,320)
 const stack=Array.from({length:23},()=>({full:plane(200,160),crop:plane(96,96)}))
 if(pos!==bytes.length)throw Error('CT sample length mismatch')
 return {main,stack}
}
const scans=readScans()
const windows={lung:[-600,1500,'肺窗'],soft:[40,400,'纵隔窗'],bone:[400,1800,'骨窗']}
function gray(value,level,width){
 // DICOM PS3.3 C.11.2.1.2 LINEAR, width is always at least 100 here.
 return clamp(Math.round((value-level+width/2)*255/(width-1)),0,255)
}
function display(id,data,level,width){
 const c=ctx(id),out=c.createImageData(c.canvas.width,c.canvas.height)
 for(let i=0;i<data.length;i++){
  const x=gray(data[i],level,width)
  out.data[i*4]=out.data[i*4+1]=out.data[i*4+2]=x
  out.data[i*4+3]=255
 }
 c.putImageData(out,0,0)
}
function ctPreset(){
 const el=$('scan')
 let level,width,x=111,y=145
 function probe(){
  const value=scans.main[y*400+x],g=gray(value,level,width)
  const mark=$('ct-point')
  mark.style.left=(x+.5)/400*100+'%';mark.style.top=(y+.5)/320*100+'%'
  $('preset-label').classList.toggle('opposite',x<215&&y<82)
  write($('hu'),value+' HU');write($('luma'),g)
  $('tone').style.background=rgb([g,g,g])
  aria(el,'label','第 '+(y+1)+' 行，第 '+(x+1)+' 列，CT 值 '+value+' HU，灰度 '+g+'。点图或用方向键换点。')
 }
 function show(key){
  const [dest,span,name]=windows[key]
  const old=level??dest,prev=width??span
  press('window',key)
  write($('preset-label'),name+' · 第 12 层')
  function draw(t){
   level=Math.round(old+(dest-old)*t);width=Math.round(prev+(span-prev)*t)
   display('scan',scans.main,level,width);probe()
  }
  if(old!==dest||prev!==span)motion('preset',300,draw)
  else{stop('preset');draw(1)}
 }
 el.onclick=e=>{
  const [a,b]=at(e,el)
  x=Math.min(399,Math.floor(a*400));y=Math.min(319,Math.floor(b*320));probe()
 }
 el.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!delta)return
  e.preventDefault()
  x=clamp(x+delta[0],0,399);y=clamp(y+delta[1],0,319);probe()
 }
 $('ct-home').onclick=()=>{x=111;y=145;show('lung')}
 connect('window',show);show('lung')
}
function adjustWindow(){
 const center=$('level'),span=$('width')
 const chips=all('#chips div')
 function update(level,width){
  const lo=level-width/2,hi=level+width/2-1
  setRange(center,level,level+' HU');setRange(span,width,width+' HU')
  write($('center-hu'),level+' HU');write($('span-hu'),width+' HU')
  press('preset',Object.keys(windows).find(key=>windows[key][0]===level&&windows[key][1]===width))
  const values=[-800,40,700]
  values.forEach((v,i)=>{
   const g=gray(v,level,width)
   chips[i].querySelector('i').style.background=rgb([g,g,g])
   write(chips[i].querySelector('b'),'灰度 '+g)
  })
  const pos=v=>100*(1900+v)/3800+'%'
  const band=$('scale-band')
  band.style.setProperty('--lo',pos(lo));band.style.setProperty('--hi',pos(hi))
  band.style.setProperty('--level',pos(level))
  write($('black-edge'),lo+' HU 及以下为黑')
  write($('white-edge'),hi+' HU 及以上为白')
  if(!$('window-real').hidden)display('manual-scan',scans.main,level,width)
  const n=values.filter(v=>lo<v&&v<hi).length
  const hint=n===3?'三个值都在窗内，都能显示为不同的灰色。':
   '窗左边的值都显示成黑色，右边的都显示成白色。'+(n?'有 '+n+' 个值落在窗内。':'没有值落在窗内。')
  write($('window-note'),$('chips').hidden?'调整滑块，和上方同一层的预设对照。':hint)
 }
 const redraw=()=>update(+center.value,+span.value)
 center.oninput=span.oninput=redraw
 connect('preset',k=>update(...windows[k]))
 function choose(key){
  press('sample',key);$('chips').hidden=key==='real'
  $('window-real').hidden=key!=='real'
  redraw()
 }
 connect('sample',choose);choose('demo')
}
function slices(){
 const slider=$('plane'),mark=$('nodule-mark')
 const section=sliceView(scans.stack)
 let current=0,labels=false
 function show(index){
  current=index
  const {full,crop}=scans.stack[index]
  display('overview',full,...windows.lung)
  display('detail',crop,...windows.lung)
  const intersects=section(index)
  setRange(slider,index,'第 '+(index+1)+' 层，共 23 层')
  write($('slice-number'),(index+1)+' / 23 层')
  $('prev-plane').disabled=index===0
  $('next-plane').disabled=index===22
  mark.hidden=index!==11||!labels
  write($('to-center'),mark.hidden?'看标注':'隐藏标注')
  aria($('to-center'),'pressed',!mark.hidden)
  const distance=Math.abs(index-11)
  const hint=intersects?'看放大图中央，白影的大小有什么变化？':'金色截面和 CT 里的白影未必在同一层出现或消失。'
  write($('plane-note'),distance?'距第 12 层 '+distance+' 毫米。'+hint:
   labels?'圆圈提示公开标注的结节中心位置，不表示边界。':'这一层最靠近标注中心。点「看标注」核对位置。')
 }
 function idleLabel(last,skipMotion){
  if(skipMotion)return last?'回首层':'到末层'
  return last?'重播':'播放'
 }
 const play=player({button:$('plane-play'),slider,render:show,ms:305,idleLabel})
 $('prev-plane').onclick=()=>play.seek(current-1)
 $('next-plane').onclick=()=>play.seek(current+1)
 $('to-center').onclick=()=>{labels=mark.hidden;play.seek(11)}
}
// An original schematic, entirely independent of the CT arrays above.
function simulatedChest(){
 const canvas=document.createElement('canvas')
 canvas.width=960;canvas.height=624
 const g=canvas.getContext('2d')
 g.lineCap=g.lineJoin='round'
 function shape(d,fill,stroke,w){
  const p=new Path2D(d)
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
 }
 function oval(x,y,a,b,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()
 }
 g.fillStyle='#102329';g.fillRect(0,0,960,624)
 oval(480,330,428,260,'#8a9c9f')
 oval(480,330,400,237,'#5b7177')
 oval(480,340,365,208,'#c0ccca')
 oval(480,481,65,52,'#dde3d8')
 oval(480,481,47,38,'#869c9c')
 oval(480,490,18,17,'#334e55')
 oval(480,123,46,16,'#f4f1e1')
 oval(476,279,61,57,'#e4e7da')
 oval(481,279,42,39,'#9caeae')
 oval(522,403,33,32,'#f1f0dc')
 function half(){
  g.save()
  for(let i=0;i<6;i++){
   const a=.48+i*.45
   g.save();g.translate(480-374*Math.sin(a),333-213*Math.cos(a));g.rotate(-a)
   oval(0,0,41,14,'#f0ecdb');oval(0,0,30,6,'#b8c4c0');g.restore()
  }
  const contour='M151 290 C182 176 340 117 392 178 C431 231 380 282 377 314 C375 366 433 390 414 459 C396 527 299 524 223 479 Q112 409 151 290Z'
  shape(contour,'#223d46','#435f66',7)
  g.clip(new Path2D(contour))
  const net=(path,w)=>shape(path,null,'#819fa4',w)
  net('M400 331 Q315 296 281 262 T224 207 M391 347 Q312 348 281 407 L275 455',13)
  net('M318 292 Q317 225 354 183 M291 266 L237 280 L203 270 M297 387 Q251 394 212 445 M333 361 L353 406 L344 490 M324 342 L329 318 L252 322',7)
  net('M327 220 L295 180 M310 237 L274 221 M234 281 L212 315 M346 401 L386 428 M281 415 L302 438 L312 495 M237 416 L197 393 M322 308 L282 290 M251 320 L205 342 M304 372 L254 373',4)
  for(const [x,y,r] of [[239,301,6],[206,330,4],[339,227,5],[275,338,7],[305,426,13],[374,446,5],[334,467,6],[197,383,6],[328,286,11]]){
   oval(x,y,r,r,'#b0c5bf')
  }
  g.restore()
 }
 half();g.save();g.translate(960,0);g.scale(-1,1);half();g.restore()
 oval(229,367,23,20,'#f3f0d8')
 oval(702,217,15,14,'#f3f0d8')
 return canvas
}
const prompts=[{x:229,y:367,score:91,isNodule:true},{x:655,y:426,score:64,isNodule:false},{x:702,y:217,score:42,isNodule:true}]
function alerts(){
 const base=simulatedChest(),c=ctx('lung-demo'),slider=$('alert-cut')
 let check=false
 function draw(t){
  c.drawImage(base,0,0)
  let hit=0,falseCount=0
  c.font='bold 35px sans-serif'
  for(const {x,y,score,isNodule} of prompts){
   if(score>=t){
    if(isNodule)hit++;else falseCount++
    c.strokeStyle='#ffdb60';c.lineWidth=6;c.strokeRect(x-43,y-43,86,86)
    const l=x<480?x-111:x+46
    c.fillStyle='#ffdb60';c.fillRect(l,y-46,65,46)
    c.fillStyle='#182525';c.fillText(score,l+12,y-10)
   }
   if(check){
    const left=x<480?x-187:x+83,top=y+(isNodule&&x>480?-120:57)
    const caption=isNodule?'结节':'血管'
    c.strokeStyle='#99ffe1';c.lineWidth=4;c.beginPath();c.arc(x,y,32,0,Math.PI*2);c.stroke()
    c.beginPath();c.moveTo(x+(x<480?-24:24),y+(top<y?-22:22));c.lineTo(left+45,top+22);c.stroke()
    c.fillStyle='#0c3b3b';c.fillRect(left,top,96,54);c.fillStyle='#bcffed';c.fillText(caption,left+12,top+40)
   }
  }
  setRange(slider,t,t+' 分')
  press('limit',String(t));aria($('truth'),'pressed',check)
  write($('truth'),check?'收起标记':'核对位置')
  write($('alert-value'),t+' 分');write($('hit'),hit);write($('false'),falseCount);write($('miss'),2-hit)
  write($('alerts-note'),!hit?'门槛太高，两个模拟结节都没有提示。':
   !falseCount?'只提示了图中左下方的结节。图中右上方那处只有 42 分。':
   hit===1?'多了一个 64 分的框，圈中的是血管。图中右上方的结节仍然漏掉了。':
   '两个结节都找到了。64 分的血管也被框了出来。')
 }
 slider.oninput=()=>draw(+slider.value)
 connect('limit',t=>draw(+t))
 $('truth').onclick=()=>{check=!check;draw(+slider.value)}
 draw(+slider.value)
}
function startCT(){
 navigation();ctPreset();adjustWindow();slices();alerts()
 function anchor(){
  const target=$(location.hash.slice(1))
  if(target===$('sources'))target.open=true
  if(target?.matches('section,details'))target.scrollIntoView()
 }
 anchor()
 addEventListener('hashchange',anchor)
 all('a[href="#sources"]').forEach(a=>a.onclick=()=>{$('sources').open=true})
 document.body.dataset.ready='1'
}
startCT()

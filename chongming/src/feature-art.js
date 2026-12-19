'use strict'
function drawingPad(){
 const w=31,h=17,cell=32,canvas=$('paper'),c=ctx('paper'),slider=$('draw-min')
 const picture={w,h,data:new Uint8Array(w*h)}
 const axes={h:[[1,0]],v:[[0,1]],d:[[1,1],[1,-1]]}
 const enabled=new Set(['h']),undo=[]
 let tool='pen',cursor={x:23,y:9},start=null,previous=null,keyboard=false
 const ix=p=>p.y*w+p.x
 function stroke(a,b,value){
  const n=Math.max(1,Math.abs(b.x-a.x),Math.abs(b.y-a.y))
  for(let j=0;j<=n;j++){
   const x=Math.round(a.x+(b.x-a.x)*j/n),y=Math.round(a.y+(b.y-a.y)*j/n)
   picture.data[y*w+x]=value
  }
 }
 function makeCat(){
  picture.data.fill(0)
  // The right-hand whiskers are intentionally missing.
  const segments=[
   [[7,10],[7,2],[11,6],[19,6],[23,2],[23,10],[22,11],[22,12],[19,15],[11,15],[8,12],[8,11],[7,10]],
   [[11,9],[11,10]],[[19,9],[19,10]],[[14,11],[15,12],[16,11]],
   [[1,9],[8,9]],[[1,11],[7,11]],[[2,15],[6,11]]
  ]
  for(const paths of segments){
   for(let j=1;j<paths.length;j++){
    const [x,y]=paths[j-1],[u,v]=paths[j]
    stroke({x,y},{x:u,y:v},220)
   }
  }
 }
 function paint(){
  const limit=+slider.value
  setRange(slider,limit,limit+' 格');write($('draw-limit'),limit)
  const chosen=new Set()
  let count=0
  for(const key of enabled)for(const [dx,dy] of axes[key]){
   const response=runsOf(picture,dx,dy)
   for(const run of response.runs)if(run.size>=limit)count++
   response.lengths.forEach((length,i)=>{if(length>=limit)chosen.add(i)})
  }
  c.fillStyle='#142f3b';c.fillRect(0,0,canvas.width,canvas.height)
  for(let i=0;i<w*h;i++){
   const x=i%w*cell,y=Math.floor(i/w)*cell
   c.fillStyle=chosen.has(i)?gold:picture.data[i]?'#fff8e7':'#1f414d'
   c.fillRect(x+1,y+1,cell-2,cell-2)
  }
  if(keyboard)box(c,cursor.x*cell+2,cursor.y*cell+2,cell-4,cell-4,jade,4)
  $('undo').disabled=!undo.length
  $('blank').disabled=!picture.data.some(Boolean)
  write($('draw-count'),count+' 段')
  write($('draw-note'),!enabled.size?'选一个方向，看看哪些笔画会亮起来。':
   $('blank').disabled?'拖动画一条细线，或点「重画小猫」。':
   !count?'暂时没找到。换个方向或把门槛调低试试。':
   '线条相交或变粗，两侧也会亮起来，金线就可能断开。')
  aria(canvas,'label','像素画板，找到 '+count+' 段。方向键移动，空格或回车落笔。'+(keyboard?'第 '+(cursor.y+1)+' 行第 '+(cursor.x+1)+' 列。':''))
 }
 function remember(data){
  if(data.some((v,i)=>v!==picture.data[i]))undo.push(data)
  if(undo.length>40)undo.shift()
 }
 function end(){
  if(start)remember(start)
  start=null;previous=null;paint()
 }
 function point(e){
  const [a,b]=at(e,canvas)
  return {x:clamp(Math.floor(a*w),0,w-1),y:clamp(Math.floor(b*h),0,h-1)}
 }
 function mark(p){
  stroke(previous||p,p,tool==='pen'?220:0)
  previous=p;cursor=p;paint()
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  keyboard=false;canvas.setPointerCapture(e.pointerId)
  start=picture.data.slice();mark(point(e))
 }
 canvas.onpointermove=e=>{
  if(start&&canvas.hasPointerCapture(e.pointerId))mark(point(e))
 }
 canvas.onpointerup=e=>{
  if(start&&canvas.hasPointerCapture(e.pointerId)){mark(point(e));end()}
 }
 canvas.onlostpointercapture=()=>{if(start)end()}
 canvas.onkeydown=e=>{
  const d=arrows[e.key]
  if(!d&&e.key!==' '&&e.key!=='Enter')return
  e.preventDefault();keyboard=true
  if(d){
   cursor={x:clamp(cursor.x+d[0],0,w-1),y:clamp(cursor.y+d[1],0,h-1)}
   paint()
  }else{
   start=picture.data.slice();mark(cursor);end()
  }
 }
 canvas.onfocus=()=>{keyboard=canvas.matches(':focus-visible');paint()}
 canvas.onblur=()=>{keyboard=false;paint()}
 $('undo').onclick=()=>{if(undo.length)picture.data.set(undo.pop());paint()}
 $('blank').onclick=()=>{
  const before=picture.data.slice()
  picture.data.fill(0);remember(before);paint()
 }
 function reset(){
  makeCat();slider.value=5;undo.length=0
  tool='pen';press('tool',tool)
  enabled.clear();enabled.add('h');press('line','h');paint()
 }
 $('restart').onclick=reset
 connect('tool',v=>{tool=v;press('tool',v)})
 connect('line',key=>{
  if(enabled.has(key))enabled.delete(key);else enabled.add(key)
  all('[data-line]').forEach(b=>aria(b,'pressed',enabled.has(b.dataset.line)))
  paint()
 })
 slider.oninput=paint;reset()
}

// Two original teaching illustrations. The initial crop is identical at
// 1:1, so pulling back adds context without changing the stroke itself.
function nightScene(cat){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=600
 const c=canvas.getContext('2d')
 const cream='#fff3ce',ink='#112b3b',rust='#ad4933',orange='#ed9957',teal='#67bbac'
 const path=(d,color,weight=0)=>{
  const p=new Path2D(d)
  if(!weight){c.fillStyle=color;c.fill(p)}
  else{c.strokeStyle=color;c.lineWidth=weight;c.stroke(p)}
 }
 function dot(x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function star(x,y,size){
  c.save();c.translate(x,y);c.scale(size,size)
  path('M0 -1 Q.12 -.1 1 0 Q.12 .1 0 1 Q-.12 .1 -1 0 Q-.12 -.1 0 -1',cream)
  c.restore()
 }
 c.lineCap=c.lineJoin='round'
 rect(0,0,600,600,'#1c4657')
 dot(106,106,50,'#f9d994');dot(127,86,45,'#1c4657')
 for(const [x,y,r] of [[52,182,10],[238,120,12],[179,57,6],[402,41,9],[500,139,17],[535,75,6],[307,182,5],[64,358,6]])star(x,y,r)
 for(const [x,y] of [[30,40],[83,236],[274,59],[360,151],[459,87],[565,215],[168,196],[211,362]])dot(x,y,3,'#d3ede0')
 path('M0 480 Q65 452 109 469 T224 439 T356 392 Q425 386 480 417 L600 350 V600 H0Z','#2f6c73')
 path('M0 539 Q65 451 199 502 T370 508 Q435 439 600 468 V600 H0Z','#184056')
 if(cat){
  path('M213 600 Q216 489 323 445 Q358 420 355 385 L579 346 L650 600Z',orange)
  path('M452 441 Q385 441 361 508 Q379 503 394 493 Q350 545 355 610 H600 V443Z',cream)
  path('M226 539 Q255 538 294 564 Q264 557 219 568Z M265 484 Q310 491 318 524 Q285 495 243 511Z',rust)
  path('M310 220 Q279 104 293 56 Q359 76 407 146 Q454 134 516 154 Q566 96 604 94 L647 282 Q616 443 485 469 Q385 485 331 399 L361 372 Q347 306 385 268Z',orange)
  path('M318 189 Q304 131 306 91 Q353 116 380 161Z M541 165 Q568 132 603 120 L598 211Z','#de7357')
  path('M310 221 Q337 141 437 141 Q562 136 609 224 L626 383 Q593 440 510 454 Q394 467 326 390 Q284 330 310 221Z',orange)
  path('M396 149 Q403 190 435 202 L423 142Z M452 141 L470 192 L485 145Z M516 155 Q501 193 497 200 L544 168Z M304 244 L354 269 L300 266Z M300 284 L337 305 L300 306Z M607 249 L555 271 L605 277Z M601 305 L556 314 L605 341Z',rust)
  path('M373 224 Q399 202 430 233 Q408 218 373 224Z M502 226 Q544 205 561 233 Q528 219 502 226Z',ink)
  for(const x of [405,529]){
   dot(x,254,21,ink);dot(x,256,17,'#bbcc86')
   path('M'+x+' 237 q-13 16 0 34 q13 -18 0 -34',ink);dot(x-7,248,5,'#fff')
  }
  path('M356 391 Q382 350 389 315 Q422 263 466 299 Q529 262 596 350 Q596 425 510 454 Q413 470 356 391',cream)
  for(const [x,y] of [[411,319],[428,329],[405,339],[512,323],[532,318],[525,342]])dot(x,y,3,rust)
  path('M443 297 Q461 289 485 297 L467 317Z','#a34138')
  path('M467 316 V335 Q448 361 430 342 M467 335 Q484 360 501 342',ink,5)
  path('M417 325 Q285 368 113 431 M414 305 Q270 233 68 193 M519 306 L620 270 M524 330 L620 365',cream,4)
  path('M74 300 H405',cream,6)
  path('M301 448 Q340 505 501 477',rust,21)
  dot(394,488,26,'#dda347');dot(390,484,20,'#fed77e');dot(390,482,5,ink)
 }else{
  path('M336 112 H552 M364 126 H481 M56 221 H164 M109 235 H208','#77acac',5)
  path('M74 300 H538',cream,6)
  for(const x of [74,538]){
   rect(x-8,267,16,300,'#a16546');rect(x-8,267,6,300,'#dc955b')
   rect(x-11,267,22,11,'#edcb8e');rect(x-12,295,24,11,cream)
  }
  path('M153 301 H207 L252 334 L229 370 L213 355 L220 429 H133 L143 355 L116 369 L99 334Z','#df6250')
  path('M161 302 Q179 340 197 302',cream,9)
  path('M150 382 H207 M149 395 H208 M147 408 H209','#f5ae76',7)
  path('M370 303 H451 V423 Q434 410 417 420 T370 423Z',teal)
  path('M385 322 V405 M409 322 V405 M433 322 V405','#c6e6d3',9)
  path('M476 303 H505 V373 H464 Q451 352 476 346Z',cream)
  for(const x of [147,208,375,447,490]){
   rect(x-5,287,10,31,'#e5a34d');rect(x-5,294,10,4,rust)
  }
  path('M0 546 H61 V488 H183 V526 H319 V472 H451 V542 H543 V496 H600 V600 H0Z',ink)
  for(const x of [81,120,344,388,420,562])rect(x,514,14,19,'#f9d994')
 }
 return canvas
}
function story(){
 const originals=[nightScene(true),nightScene(false)]
 const contexts=[ctx('story-a'),ctx('story-b')]
 const slider=$('scene-size'),button=$('story-play')
 function paint(t){
  const side=80+520*ease(t/100),off=(600-side)/2,open=t>=80
  setRange(slider,t,'视野展开 '+t+'%')
  for(const [i,c] of contexts.entries()){
   c.drawImage(originals[i],i?off:off*.72,off,side,side,0,0,600,600)
   const name=(i?'乙':'甲')+(open?(i?' · 晾衣绳':' · 猫胡须'):'')
   write($(i?'story-tag-b':'story-tag-a'),name)
   aria(c.canvas,'label',open?name:name+'，白线和周围的图案')
  }
  write($('story-note'),open?'看见猫脸和衣服，你才知道白线各自连着什么。':'教学示意 · 拖动滑块，看看白线连到了哪里。')
 }
 const control=player({button,slider,render:paint,ms:22,startText:'拉远看看',replay:'只看白线'})
 const toggle=button.onclick
 button.onclick=()=>{if(+slider.value===100)control.seek(0);else toggle()}
}
features()

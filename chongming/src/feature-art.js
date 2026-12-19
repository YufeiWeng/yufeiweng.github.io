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
   $('blank').disabled?'选「画笔」画一条细线，或点「重画小猫」。':
   !count?'暂时没找到。换个方向或把门槛调低试试。':
   '线条相交或变粗，两侧也会亮起来，金线就可能断开。')
  aria(canvas,'label','像素画板，找到 '+count+' 段。方向键移动，空格或回车'+(tool==='pen'?'画一格':'擦一格')+'。'+(keyboard?'第 '+(cursor.y+1)+' 行第 '+(cursor.x+1)+' 列。':''))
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
 connect('tool',v=>{tool=v;press('tool',v);paint()})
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
 const stars=cat?[[52,182,10],[159,43,6],[402,41,9],[527,139,17],[555,75,6],[64,358,6]]
                :[[52,182,10],[238,120,12],[179,57,6],[402,41,9],[500,139,17],[535,75,6],[307,182,5],[64,358,6]]
 const skyDots=cat?[[30,40],[274,59],[100,185],[550,185],[546,339]]
                  :[[30,40],[83,236],[274,59],[360,151],[459,87],[565,215],[168,196],[211,362]]
 for(const [x,y,r] of stars)star(x,y,r)
 for(const [x,y] of skyDots)dot(x,y,3,'#d3ede0')
 path('M0 480 Q65 452 109 469 T224 439 T356 392 Q425 386 480 417 L600 350 V600 H0Z','#2f6c73')
 path('M0 539 Q65 451 199 502 T370 508 Q435 439 600 468 V600 H0Z','#184056')
 if(cat){
  const ginger='#ffb360',stripe='#cb5734',peach='#f68166'
  // Reflect the ear, cheek and whiskers about the nose. Both eyes look at the moon.
  const pair=draw=>{
   c.save();draw();c.translate(652,0);c.scale(-1,1);draw();c.restore()
  }

  function striped(shape,draw){
   const p=new Path2D(shape)
   c.save();c.fillStyle=orange;c.fill(p);c.clip(p);draw();c.restore()
  }

  // Tail behind the shoulder, white bib and a small bell.
  striped('M224 626 C82 641 20 557 39 475 Q52 403 124 401 C169 401 163 469 122 467 Q103 466 102 490 C101 539 146 566 224 552Z',()=>{
   path('M32 451 Q72 443 105 481 L183 478 L169 381 H42Z',cream)
   path('M20 478 Q63 502 116 486 V511 Q76 526 22 511Z M52 565 Q91 557 122 522 L143 542 Q130 574 98 594Z',stripe)
  })
  striped('M152 600 Q155 486 216 430 L221 360 H431 L436 430 Q497 486 500 600Z',()=>{
   pair(()=>{
    path('M176 463 Q232 473 246 506 Q196 488 157 496Z M143 533 Q206 531 225 565 Q188 552 139 572Z',stripe)
   })
  })
  path('M245 395 H407 Q400 455 447 514 L424 507 Q449 553 452 600 H200 Q203 553 228 507 L205 514 Q252 455 245 395Z',cream)
  path('M218 389 Q326 441 434 389','#963b34',27)
  path('M218 384 Q326 429 434 384','#df5743',18)
  dot(326,442,29,'#cc7331');dot(326,438,26,'#ffcf57')
  path('M310 434 Q314 423 324 422',cream,6)
  dot(326,445,6,'#8f432b');path('M326 446 V463','#8f432b',5)

  // Rounded ear tips, with the forehead in front of the inner ears.
  pair(()=>{
   path('M171 209 Q158 134 182 69 Q187 55 202 61 Q256 81 285 137Z',orange)
   path('M189 186 Q182 137 196 84 Q233 102 259 142Z',peach)
   path('M192 181 L193 143 L206 157 L210 139 L234 161Z','#ffcf85')
  })
  path('M326 111 C222 111 167 173 159 253 L147 245 Q144 272 158 291 L146 290 C163 355 240 399 326 399 C412 399 489 355 506 290 L494 291 Q508 272 505 245 L493 253 C485 173 430 111 326 111Z',ginger)
  pair(()=>{
   path('M163 227 Q165 216 169 206 Q192 214 202 243 Q185 230 163 227Z M154 284 Q176 268 211 271 Q187 278 172 292Z',stripe)
   path('M257 121 Q270 116 285 114 L293 167 Q266 147 257 121Z',stripe)
  })
  path('M305 112 Q326 110 347 112 Q345 147 326 180 Q307 147 305 112Z',stripe)
  pair(()=>{
   path('M217 241 Q214 222 208 215 Q219 216 230 205Z',ink)
  })
  for(const x of [253,399]){
   dot(x,231,37,ink);dot(x,233,32,'#bed986')
   dot(x-5,229,26,ink);dot(x-14,216,8,'#fff');dot(x+6,235,4,cream)
  }
  path('M326 266 C299 266 275 273 259 297 Q243 329 206 345 Q248 391 326 391 Q404 391 446 345 Q409 329 393 297 C377 273 353 266 326 266Z',cream)
  path('M306 284 Q326 277 346 284 Q347 291 326 305 Q305 291 306 284Z','#9a4036')
  path('M326 304 V316 M295 322 Q309 339 326 316 Q343 339 357 322',ink,6)
  pair(()=>{
   dot(286,299,3.5,rust);dot(274,311,3.5,rust);dot(289,314,3.5,rust)
   path('M266 287 Q184 247 94 225 M267 318 Q189 336 99 385',cream,6)
  })
  path('M45 300 H263 M389 300 H555',cream,6)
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
  const u=ease(t/100),side=80+520*u,off=(600-side)/2,open=t>=80
  // Start on the bare whisker and ease the crop toward the full portrait.
  const left=(1-u)*(57+212*u)
  setRange(slider,t,'视野展开 '+t+'%')
  for(const [i,c] of contexts.entries()){
   c.drawImage(originals[i],i?off:left,off,side,side,0,0,600,600)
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

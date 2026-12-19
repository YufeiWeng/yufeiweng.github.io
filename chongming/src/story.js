function pick(){
 const v=sample(selection)
 $('spot').style.backgroundColor=rgb(v)
 $('target').style.backgroundColor=rgb(v)
 write($('triplet'),'RGB '+v.join(' · '))
 write($('sampletext'),v.join(' · '))
 inspectGray(selection.x,selection.y)
 const c=ctx('pickloc')
 c.drawImage(source,0,0,224,144)
 c.beginPath();c.arc((selection.x+.5)/2,(selection.y+.5)/2,9,0,Math.PI*2)
 c.lineWidth=5;c.strokeStyle='#0006';c.stroke();c.lineWidth=3;c.strokeStyle='#fff';c.stroke()
 if(activeRGB==='sample')setLight(v,'sample')
}
// The overview and the zoomed frame use the same original pixel coordinates.
function lens(){
 const view=$('zoom'),c=ctx('zoom'),q=$('magnify')
 const loc={x:whisker.x+.5,y:whisker.y+.5}
 const endZoom=12,lensRadius=53
 let center={...whisker},box={x:0,y:0,w:W,h:H},level=1
 let state='ready',running=0,last=0,elapsed=0,stage=0,live=false,autoResume=false
 let lastMode='intro',aperture=null
 const times=[0,3900,6100,8100,9400]
 function ring(x,y,r){
  c.save()
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  c.lineWidth=3;c.strokeStyle='#16161266';c.stroke()
  c.lineWidth=1.7;c.strokeStyle='#fff';c.stroke()
  c.restore()
 }
 function grid(x0,y0,z,w,h){
   if(z<7)return
   c.beginPath()
   for(let x=Math.ceil(x0);x<x0+w;x++){const a=(x-x0)*z;c.moveTo(a,0);c.lineTo(a,H)}
   for(let y=Math.ceil(y0);y<y0+h;y++){const a=(y-y0)*z;c.moveTo(0,a);c.lineTo(W,a)}
   c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=.58;c.stroke()
 }
 function halo(z,amount){
  const r=lensRadius+(W-lensRadius)*(1-amount)
  const cx=loc.x+(W/2-loc.x)*(1-amount)
  const cy=loc.y+(H/2-loc.y)*(1-amount)
  aperture={x:cx,y:cy,r};c.drawImage(source,0,0)
  c.save()
  c.beginPath();c.arc(cx,cy,r,0,Math.PI*2)
  c.shadowColor='#20150f75';c.shadowBlur=30;c.shadowOffsetY=5;c.fillStyle='white';c.fill()
  c.shadowColor='transparent';c.clip()
  const x=loc.x-cx/z,y=loc.y-cy/z
  c.drawImage(source,x,y,W/z,H/z,0,0,W,H)
  grid(x,y,z,W/z,H/z)
  c.restore()
  ring(cx,cy,r)
 }
 function controls(z){
  level=z
  progress(q,Math.log2(z))
  const scale=Number(z.toFixed(z<10?1:0))
  write($('mag'),scale);aria(q,'valuetext','放大 '+scale+' 倍')
  $('minus').disabled=z<=1;$('plus').disabled=z>=512
  write($('zoomtag'),z===1?'全图':(state==='lens'?'局部 ':'')+scale+'×')
 }
 function mark(x,y,z){
  if(z<9){ring(x,y,12);return}
  if(z>H*.95)return
  c.strokeStyle='#191912aa';c.lineWidth=3.5;c.strokeRect(x-z/2,y-z/2,z,z)
  c.strokeStyle='#fff';c.lineWidth=1.7;c.strokeRect(x-z/2,y-z/2,z,z)
 }
 function draw(z,mode='manual',a=0){
  c.setTransform(3,0,0,3,0,0);c.imageSmoothingEnabled=false
  lastMode=mode;controls(z)
  const w=W/z,h=H/z,x=clamp(center.x+.5-w/2,0,W-w),y=clamp(center.y+.5-h/2,0,H-h)
  box={x,y,w,h}
  if(mode==='lens'){halo(z,a);return}
  c.drawImage(source,x,y,w,h,0,0,W,H)
  if(mode==='intro'){ring(loc.x,loc.y,12);return}
  if(mode==='flight')return
  grid(x,y,z,w,h)
  mark((selection.x+.5-x)*z,(selection.y+.5-y)*z,z)
  if(!$('navigator').hidden){
   const t=ctx('map');t.drawImage(source,0,0)
   const tw=Math.max(12,w),th=Math.max(10,h)
   const tx=clamp(x+w/2-tw/2,0,W-tw),ty=clamp(y+h/2-th/2,0,H-th)
   t.beginPath();t.rect(0,0,W,H);t.rect(tx,ty,tw,th)
   t.fillStyle='#0807064c';t.fill('evenodd')
   t.strokeStyle='#111a';t.lineWidth=7;t.strokeRect(tx,ty,tw,th)
   t.strokeStyle='#fff';t.lineWidth=4;t.strokeRect(tx,ty,tw,th)
  }
 }
 function halt(){if(running)cancelAnimationFrame(running);running=0;last=0}
 function finish(preview,z){
  halt();autoResume=false
  state=preview?'lens':'manual'
  $('skip').hidden=true;$('moviebar').hidden=true
  write($('play'),'重播')
  if(!preview)$('navigator').hidden=false
  write($('status'),preview?'放大镜里的每一格，都是一个像素。':z<3?'点照片选色，拖滑块放大。':z>=448?'现在，一格就能铺满画面。':'点一格，看看它的颜色。')
  draw(z,preview?'lens':'manual',1)
 }
 function shot(t){
  let z=1,mode='flight',a=0,msg='看左下方那根白胡须。'
  if(t<1900)mode='intro'
  else if(t<3750){z=2**(4*ease((t-1900)/1850));msg='靠近一点，看看胡须的边缘。'}
  else if(t<4350){z=16;msg='细线里出现了小方格。'}
  else if(t<5900){z=2**(4+5*ease((t-4350)/1550));msg='再放大，直到只剩一种颜色。'}
  else if(t<6750){z=512;msg='一个像素铺满了画面。'}
  else if(t<8100){z=512*(endZoom/512)**ease((t-6750)/1350);msg='退回来，看看旁边的格子。'}
  else if(t<9400){z=endZoom;mode='lens';a=ease((t-8100)/1300);msg='原来，这些浅色的格子连成了胡须。'}
  else{finish(true,endZoom);return}
  write($('status'),msg);draw(z,mode,a)
  $('moviebar').style.transform='scaleX('+t/9400+')'
 }
 function tick(t){
  if(state!=='playing')return
  if(last)elapsed+=Math.min(t-last,90)
  last=t;shot(elapsed)
  if(state==='playing')running=requestAnimationFrame(tick)
 }
 function pause(auto=false){
  halt();state='paused';autoResume=auto;write($('play'),'继续')
 }
 function resume(){
  halt();state='playing';autoResume=false;write($('play'),'暂停')
  shot(elapsed);running=requestAnimationFrame(tick)
 }
 function start(){
  halt();autoResume=false
  selection={...whisker};center={...selection};pick()
  elapsed=0;stage=0;$('navigator').hidden=true;$('skip').hidden=false
  $('moviebar').hidden=reduced.matches
  if(reduced.matches){state='steps';write($('play'),'下一步');shot(0)}
  else if(document.hidden||!live){shot(0);pause(true)}
  else resume()
 }
 function setPoint(x,y,pan=true){
  selection={x:clamp(Math.floor(x),0,W-1),y:clamp(Math.floor(y),0,H-1)}
  if(pan)center={...selection}
  finish(false,level);pick()
 }
 function adjust(z){center={...selection};finish(false,clamp(z,1,512))}
 $('skip').onclick=()=>finish(true,endZoom)
 $('play').onclick=()=>{
  if(state==='playing')pause()
  else if(state==='paused')resume()
  else if(state==='steps')shot(times[++stage])
  else start()
 }
 q.oninput=()=>adjust(2**Number(q.value))
 $('minus').onclick=()=>adjust(level/2)
 $('plus').onclick=()=>adjust(level*2)
 view.onclick=e=>{
  const [fx,fy]=at(e,view)
  if(lastMode==='lens'&&aperture){
    const u=fx*W,v=fy*H
    if(Math.hypot(u-aperture.x,v-aperture.y)<=aperture.r)setPoint(loc.x+(u-aperture.x)/level,loc.y+(v-aperture.y)/level)
    else setPoint(u,v)
  }else setPoint(box.x+fx*box.w,box.y+fy*box.h,false)
 }
 view.onkeydown=e=>{
  const d=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key]
  if(d){e.preventDefault();setPoint(selection.x+d[0],selection.y+d[1])}
 }
 const map=$('map')
 const move=e=>{const [u,v]=at(e,map);setPoint(u*W,v*H)}
 map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);move(e)}
 map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))move(e)}
 $('home').onclick=()=>setPoint(whisker.x,whisker.y)
 function visibility(){
  if(!live||document.hidden){if(state==='playing')pause(true)}
  else if(autoResume&&state==='paused')resume()
 }
 live=view.getBoundingClientRect().top<innerHeight*.85
 new IntersectionObserver(([entry])=>{live=entry.intersectionRatio>=.46;visibility()},{threshold:[.46]}).observe(view)
 document.addEventListener('visibilitychange',visibility)
 reduced.addEventListener?.('change',()=>{if(state==='playing'||state==='paused'||state==='steps')finish(true,endZoom)})
 start()
}
let activeRGB='red'
function setLight(values,mode='free'){
 activeRGB=mode
 const colors=values.map((v,j)=>rgb(values.map((_,k)=>j===k?v:0)))
 const t=ctx('stripes'),c=ctx('rgb')
 t.clearRect(0,0,438,324);c.globalCompositeOperation='source-over';c.clearRect(0,0,496,324)
 for(let row=0;row<3;row++)for(let col=0;col<4;col++)for(let j=0;j<3;j++){
  const x=col*108+j*32+8,y=row*108+4
  t.fillStyle=values[j]===0?'#303238':colors[j]
  t.fillRect(x,y,26,94)
 }
 c.globalCompositeOperation='lighter'
 for(const [j,[x,y]] of [[248,110],[182,216],[314,216]].entries()){
   c.beginPath();c.arc(x,y,103,0,2*Math.PI)
   c.fillStyle=colors[j];c.fill()
   c.lineWidth=2;c.strokeStyle='#ffffff3b';c.stroke()
   const id='RGB'[j];progress($(id),values[j]);write($('num'+id),values[j])
 }
 $('mix').style.background=rgb(values)
 aria($('mix'),'label','混合色 '+values.join(', '))
 const key=values.join()
 const message=key===sample(selection).join()?'三路光配好了。它和取出的那格颜色一样。':
 ({'255,0,0':'先开红光。现在把绿光也调到最大。','255,255,0':'红光和绿光叠在一起，变成了黄色。','255,255,255':'三路光都开到最大，中心变成了白色。','0,0,0':'三路光都关掉，屏幕就暗了。','255,0,255':'红光和蓝光叠在一起，变成了品红色。','0,255,255':'绿光和蓝光叠在一起，变成了青色。'})[key]||'照片里每一格的颜色，都能用这三个数记下来。'
 write($('description'),message)
}
function prepareRGB(){
 for(const [i,k] of [...'RGB'].entries()){
  const line=document.createElement('div')
  line.className='slider'
  line.innerHTML='<label for="'+k+'">'+['红','绿','蓝'][i]+'<span>'+k+'</span></label><input type="range" min="0" max="255" id="'+k+'"><output id="num'+k+'" for="'+k+'"></output>'
  $('channels').append(line)
  $(k).oninput=()=>setLight([...'RGB'].map(s=>+$(s).value))
 }
 $('yellow').onclick=()=>setLight([255,255,0])
 $('white').onclick=()=>setLight([255,255,255])
 $('backcolor').onclick=()=>setLight(sample(selection),'sample')
 setLight([255,0,0],'red')
}
// Work in thousandths, so the three displayed products add up exactly.
const weightsRGB=[299,587,114]
const graySum=(v,i=0)=>v[i]*weightsRGB[0]+v[i+1]*weightsRGB[1]+v[i+2]*weightsRGB[2]
let grayPoint
function grayCaption(fade){
 const note=fade===100?'这一格的红、绿、蓝都变成了 '+Math.round(graySum(sample(grayPoint))/1000)+'。':
  fade===0?'往右拖，看彩色照片怎样变成灰度图。':'颜色渐渐退去，留意左下方的白胡须。'
 write($('grayreply'),note)
}
function inspectGray(x,y){
 grayPoint={x:clamp(Math.floor(x),0,W-1),y:clamp(Math.floor(y),0,H-1)}
 const v=sample(grayPoint),sum=graySum(v)/1000,g=Math.round(sum)
 const u=(grayPoint.x+.5)/W,t=(grayPoint.y+.5)/H
 $('gray-point').style.left=u*100+'%'
 $('gray-point').style.top=t*100+'%'
 $('graytag').classList.toggle('opposite',u<.5&&t<.3)
 $('original-chip').style.backgroundColor=rgb(v)
 $('gray-chip').style.backgroundColor=rgb([g,g,g])
 write($('graynumber'),'灰度 '+g)
 $('gmark').style.left=100*g/255+'%'
 for(const [i,value] of v.entries()){
  write($('gray-input-'+i),value)
  write($('gray-part-'+i),value*weightsRGB[i]/1000)
 }
 write($('gray-result'),'三项相加　'+sum+(sum===g?'':' ≈ '+g))
 grayCaption(+$('fade').value)
 aria($('desat'),'label','第 '+(grayPoint.y+1)+' 行，第 '+(grayPoint.x+1)+' 列，原图红、绿、蓝分别是 '+v.join('、')+'。点按或用方向键换一格。')
}
function prepareGray(){
 const photo=$('desat'),c=ctx('desat'),gray=c.createImageData(W,H),out=c.createImageData(W,H)
 for(const [i,weight] of weightsRGB.entries()){
  const name='红绿蓝'[i],color=[0,0,0]
  color[i]=255
  const row=document.createElement('div')
  row.innerHTML='<span>'+name+'</span><b id="gray-input-'+i+'"></b><span>×</span><span>'+weight/10+'%</span><span>=</span><b id="gray-part-'+i+'"></b>'
  $('gray-rows').append(row)
  const pair=document.createElement('div'),g=Math.round(graySum(color)/1000)
  pair.innerHTML='<span>纯'+name+'</span><i></i><span>灰度 '+g+'</span>'
  pair.querySelector('i').style.background='linear-gradient(to right,'+rgb(color)+' 50%,'+rgb([g,g,g])+' 50%)'
  $('gray-primaries').append(pair)
 }
 photo.onclick=e=>{
  const [u,v]=at(e,photo)
  inspectGray(u*W,v*H)
 }
 photo.onkeydown=e=>{
  const d=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key]
  if(d){e.preventDefault();inspectGray(grayPoint.x+d[0],grayPoint.y+d[1])}
 }
 $('gray-home').onclick=()=>inspectGray(whisker.x,whisker.y)
 const mono=gray.data
 for(let i=0;i<pixels.length;i+=4){
   const v=Math.round(graySum(pixels,i)/1000)
   mono[i]=mono[i+1]=mono[i+2]=v;mono[i+3]=255
 }
 function draw(value){
   const a=value/100
   for(let i=0;i<pixels.length;i++)out.data[i]=pixels[i]*(1-a)+mono[i]*a
   c.putImageData(out,0,0)
   progress($('fade'),value)
   aria($('fade'),'valuetext','去色 '+value+'%')
   write($('graytag'),value===100?'灰度照片':value===0?'彩色照片':'去色 '+value+'%')
   grayCaption(value)
 }
 function tween(end){
  const start=+$('fade').value
  motion('gray',660,t=>draw(Math.round(start+(end-start)*t)))
 }
 $('fade').oninput=e=>{stop('gray');draw(+e.target.value)}
 $('fullcolor').onclick=()=>tween(0)
 $('fullgray').onclick=()=>tween(100)
 draw(0)
 const edge=ctx('edge'),ink=renderInk($('edge'),differenceMap(pixels,W,H))
 let traced=true,amount=1
 $('trace').textContent='看照片'
 $('trace').onclick=()=>{
  traced=!traced;const start=amount
  $('trace').textContent=traced?'看照片':'看轮廓'
  motion('trace',870,t=>{
    amount=start+((traced?1:0)-start)*t
    for(let i=0;i<mono.length;i++)out.data[i]=mono[i]*(1-amount)+ink[i]*amount
    edge.putImageData(out,0,0)
  })
 }
}
// Each layer shows exactly the same crop, controlled by a keyboard-accessible slider.
function compare(host){
 const frame=document.createElement('div')
 frame.className='photo compare'
 frame.innerHTML='<canvas class="right" width="896" height="576"></canvas><canvas class="left" width="896" height="576"></canvas><span class="flag lefttag"></span><span class="flag righttag"></span><div class="divider"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 7-5 5 5 5 M15 7l5 5-5 5"/></svg></span></div><input type="range" min="0" max="100" step="1" value="50">'
 const foot=document.createElement('div')
 foot.className='compare-foot'
 foot.innerHTML='<small></small><button class="bare"></button>'
 host.replaceChildren(frame,foot)
 const bar=frame.querySelector('input'),a=frame.querySelector('.lefttag'),b=frame.querySelector('.righttag'),cropBtn=foot.querySelector('button')
 let pair,detail
 function slide(){
   const v=Number(bar.value)
   frame.style.setProperty('--cut',v+'%')
   frame.querySelector('.divider').hidden=v===0||v===100
   a.hidden=v<32;b.hidden=v>68
   aria(bar,'valuetext',a.textContent+'占 '+v+'%，'+b.textContent+'占 '+(100-v)+'%')
 }
 function paint(){
  for(const [i,k] of ['left','right'].entries()){
   const canvas=frame.querySelector('.'+k),c=canvas.getContext('2d')
   const [sourceKey,title]=pair[i]
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
   if(detail)c.drawImage(pics[sourceKey],20,170,175,112.5,0,0,896,576)
   else c.drawImage(pics[sourceKey],0,0,896,576)
   aria(canvas,'label',title)
   write([a,b][i],title)
  }
  write(foot.querySelector('small'),detail?'拖动分界线，看白胡须。':'把分界线拖过同一只猫眼。')
  write(cropBtn,detail?'看整张照片':'看胡须特写')
  aria(bar,'label',a.textContent+'和'+b.textContent+'的左右对照')
  slide()
 }
 bar.oninput=slide
 cropBtn.onclick=()=>{detail=!detail;paint()}
 return (left,right,crop)=>{
  pair=[left,right];detail=crop;bar.value=50;paint()
 }
}
// Draw a small region at its actual pixel boundaries, including one-pixel averages.
function pixelPatch(canvas,pic,x,y,n){
 const c=canvas.getContext('2d'),side=canvas.width
 c.imageSmoothingEnabled=false
 c.drawImage(pic,x,y,n,n,0,0,side,side)
 for(let i=1;i<n;i++){
  const pos=i*side/n-2
  c.clearRect(pos,0,4,side);c.clearRect(0,pos,side,4)
 }
}
function resolution(){
 const compareHost=$('res-compare')
 const split=compare(compareHost)
 const stage=$('res-stage'),image=$('smallcat')
 $('res-spot').style.left=(whisker.x+.5)/W*100+'%'
 $('res-spot').style.top=(whisker.y+.5)/H*100+'%'
 // Use the same spot as the color-averaging experiment. The new 4 × 4
 // patch comes from the enlarged photo, including the influence of its neighbors.
 const x=whisker.x-whisker.x%4,y=whisker.y-whisker.y%4
 const frames={start:['cat-reference','原图'],tiny:['cat-input','小图'],up:['cat-linear','小图放大']}
 for(const [key,[src]] of Object.entries(frames)){
  const scale=W/pics[src].naturalWidth
  pixelPatch($('patch-'+key).querySelector('canvas'),pics[src],x/scale,y/scale,4/scale)
 }
 let cur='start'
 function show(v){
  const previous=cur
  cur=v
  press('res',v)
  stage.hidden=v==='check';compareHost.hidden=v!=='check'
  for(const key of Object.keys(frames)){
   $('patch-'+key).classList.toggle('current',v==='check'?key!=='tiny':key===v)
  }
  if(v==='check')split(['cat-linear','小图放大'],['cat-reference','原图'],true)
  else{
   if(v==='up'&&previous!=='tiny'&&previous!=='up'&&!reduced.matches){
    stage.classList.add('tiny');void image.offsetWidth
   }
   const [src,label]=frames[v],pic=pics[src]
   image.src=media[src]
   image.alt=label+'，白圈标出照片左下方的白胡须'
   stage.classList.toggle('tiny',v==='tiny')
   write($('size-label'),label+' · '+pic.naturalWidth+' × '+pic.naturalHeight+' 像素')
  }
  write($('res-text'),{
   start:'先点「缩小」减少像素，再点「放大」补出新像素。',
   tiny:'每个 4 × 4 的方块都合成了 1 格。小图每行只剩 112 格，共 72 行。',
   up:'又有 448 × 288 格了。新格子的颜色，是用小图里相邻几格的颜色算出来的。',
   check:'两张图的像素一样多。缩小时变淡的白胡须，放大后还是很淡。'
  }[v])
 }
 connect('res',show);show('start')
 grayMeans()
 colorMeans(x,y)
}
function jpeg(){
 // Always encode the original RGB buffer. Never transcode the previous result.
 function encode(q){
   const src=source.toDataURL('image/jpeg',q/100)
   const data=src.slice(src.indexOf(',')+1)
   return {src,q,bytes:data.length*.75-(data.endsWith('==')?2:data.endsWith('=')?1:0)}
 }
 const ref=encode(95),el=$('quality'),img=$('compressed')
 const format=j=>(j.bytes/1000).toFixed(1)+' KB'
 let next
 function display(high){
  const current=high?ref:next
  img.src=current.src
  write($('jtag'),(high?'参照':'当前')+' · 质量 '+current.q)
  aria($('jref'),'pressed',high);aria($('jnow'),'pressed',!high)
  write($('jtip'),high?'这是质量 95 的参照图。点「当前结果」看同一处。':
    current.q===95?'两张照片的保存质量一样。向左拖动滑块，试着降低质量。':
    current.q<=45?'切换「高质量参照」和「当前结果」，比较白胡须的边缘。':
    '把滑块往左拖，再看胡须特写。白胡须还清楚吗？')
 }
 function refresh(){
   const val=+el.value
   progress(el);write($('q'),val)
   next=val===ref.q?ref:encode(val)
   display(false)
   write($('jlevel'),'当前 · 质量 '+val)
   write($('beforebytes'),format(ref));write($('afterbytes'),format(next))
   const ratio=next.bytes/ref.bytes,saved=Math.round(100*(1-ratio))
   $('ratio').style.transform='scaleX('+Math.min(1,ratio)+')'
   write($('jsaving'),next.bytes===ref.bytes?'两份文件一样大。':saved===0?'两份文件大小接近。':
    '像素数没变，当前文件比参照'+(saved>0?'小':'大')+'约 '+Math.abs(saved)+'%。')
   aria(el,'valuetext','保存质量 '+val+'，文件大小 '+format(next))
 }
 $('jref').onclick=()=>display(true)
 $('jnow').onclick=()=>display(false)
 $('jdetail').onclick=()=>{
   const detail=img.parentElement.classList.toggle('detail')
   write($('jdetail'),detail?'看全图':'看胡须特写')
 }
 el.oninput=refresh
 refresh()
}
function ai(){
 const split=compare($('ai-compare'))
 function change(which){
  const model=['cat-sr','AI 超分']
  if(which==='verify')split(model,['cat-reference','原图'],true)
  else split(['cat-linear','普通放大'],model,false)
  press('ai',which)
  write($('aicaption'),which==='verify'?'原图里有几根细胡须，AI 没能补出来。它补出的细节也可能和原图不同。':'哪边的猫眼更清楚？再用原图核对，胡须也在原来的位置吗？')
 }
 $('modelinput').src=media['cat-input']
 change('enhance');connect('ai',change)
 shirts()
}
function shirts(){
 // Both swatches come from the same position on the chest. The two
 // downscaled inputs and the two model outputs are pairwise identical.
 pixelPatch($('fabric-left'),pics['shirt-horizontal'],44,48,4)
 pixelPatch($('fabric-right'),pics['shirt-vertical'],44,48,4)
 pixelPatch($('fabric-mean'),pics['shirt-input'],11,12,1)
 // Fade the stripes as the shirts shrink. The image below always holds the
 // actual file for the selected step, even when transitions are disabled.
 const originals=['shirt-horizontal','shirt-vertical']
 const pair=[$('tee-left'),$('tee-right')]
 pair.forEach((img,i)=>{
  const print=pics[originals[i]].cloneNode()
  print.alt=''
  print.className='shirt-print'
  img.after(print)
 })
 const views={
  original:{
   labels:['横条纹','竖条纹'],
   hint:'点「缩小」，看看蓝白条纹会怎样。',
   note:'从两件衣服的条纹上各取 16 格。合成 1 格，颜色会一样吗？'
  },
  small:{
   src:'shirt-input',labels:['小图','小图'],
   hint:'两张小图一模一样。再点「AI 放大」。',
   note:'每块都是 8 格蓝、8 格白。取平均后，横纹和竖纹都变成了同一种蓝灰色。'
  },
  large:{
   src:'shirt-sr',labels:['AI 放大后','AI 放大后'],
   hint:'AI 也没找回条纹。点「原图」核对。',
   note:'缩小时，横纹和竖纹就变成了同一种蓝灰色。只看这两张小图，AI 也分不清原来的方向。'
  }
 }
 function show(view){
  const state=views[view]
  $('shirts').dataset.view=view
  press('shirt',view)
  for(const [i,img] of pair.entries()){
   img.src=media[state.src||originals[i]]
   img.alt=view==='original'?state.labels[i]+' T 恤':state.labels[i]+'的 T 恤，胸前只有一片蓝灰色'
   write($(img.id+'-label'),state.labels[i])
  }
  write($('shirt-hint'),state.hint)
  write($('fabric-note'),state.note)
 }
 connect('shirt',show);show('original')
}
function ending(){
 let goal='face',version='small',position=0,chosen=false
 const c=ctx('sendpic')
 function paint(t){
  const src=pics[version==='small'?'cat-linear':'cat-reference']
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  c.drawImage(src,t*20,t*170,W-t*273,H-t*175.5,0,0,W,H)
 }
 function render(){
  const close=goal==='draw',high=version==='full'
  press('goal',goal);press('send',version)
  write($('sendtag'),(high?'原图':'普通图')+(close?' · 胡须局部':' · 整张照片'))
  write($('recommend'),chosen?close?high?'这时值得要原图。原片没拍清的地方，发原图也可能看不清。':'普通图里，白胡须的边缘很难看清。换成原图比一比。':high?'原图保留更多细节。只看表情，两张图都够用。':'普通图也能看清表情。换个用途试试。':'普通图使用前面的小图模拟。切换两张照片看看。')
  const from=position,to=close?1:0
  if(from===to){stop('closing');paint(to);return}
  motion('closing',490,t=>{position=from+t*(to-from);paint(position)})
 }
 connect('goal',v=>{goal=v;chosen=true;render()})
 connect('send',v=>{version=v;chosen=true;render()})
 render()
}
async function init(){
 navigation()
 await Promise.all(['cat-reference','cat-input','cat-linear','cat-sr','shirt-horizontal','shirt-vertical','shirt-input','shirt-sr'].map(async k=>{
  const img=new Image()
  img.src=media[k];await img.decode();pics[k]=img
 }))
 source=document.createElement('canvas')
 source.width=W;source.height=H
 const c=source.getContext('2d')
 c.drawImage(pics['cat-reference'],0,0)
 pixels=c.getImageData(0,0,W,H).data
 prepareRGB();prepareGray();pick();resolution();jpeg();ai();ending();lens()
 const entry=location.hash.slice(1)||document.body.dataset.start
 // Decoding the photo and populating the pixel grids can move the sections below them.
 // Older bookmarks also open the replacement example.
 if(entry==='plate'||entry==='proof')$('shirts').scrollIntoView()
 else if(['gray','averages','jpeg','ai','shirts'].includes(entry))$(entry).scrollIntoView()
 document.body.dataset.ready='1'
}
init()

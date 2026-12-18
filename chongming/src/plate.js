'use strict'
// Each stop gives the start of a caption and a still frame for manual stepping.
const plateScenes={
 point:{
  title:'黄圈落在了哪里？',input:'p8-input',
  rule:'这次每 16 格只留 1 格。黄圈选中什么颜色，小图就用什么颜色。',
  evidence:'两张小图完全一样，AI 放大后都像 3。',
  description:'8 左边的两条竖线各宽 3 格。每个 4 × 4 的方块只选第 3 行、第 3 列。两个取样点都在蓝底上，两笔都没有留在小图里。',
  stops:[
   [0,1350,'先盯住 8 左边的两笔。','黄框放大后，白线只有 3 格宽。'],
   [1900,3540,'两个粗框，各选 1 格。','黄圈都在第 3 行、第 3 列。'],
   [3790,5060,'两个黄圈都选中了蓝色。','中间的 3 格白色，恰好全被跳过了。'],
   [5440,7000,'把选出的两格蓝色放进小图。','看右边，白线缺了一小截。'],
   [7540,9340,'沿着上面这笔，一排排往下取。','每次都只取到蓝底，整笔就消失了。'],
   [9660,11400,'下面这笔也在同一列。','黄圈仍然落在白线两边，又漏了一笔。'],
   [11900,11900,'两笔都从黄圈之间漏过去了。','还没交给 AI，8 看起来就像 3 了。']
  ]
 },
 shift:{
  title:'换个位置，还会漏掉吗？',input:'shift8-input',
  rule:'从原图重新缩小。每 16 格仍然只选 1 格，黄圈往右挪 1 格。',
  evidence:'两张小图有 12 格不同，放大后能看出 8。',
  description:'每块改取第 3 行、第 4 列。左边的取样点落在白线上，右边仍是蓝色。两笔都留在了缩小的图里。',
  stops:[
   [0,1360,'回到原图，两个黄圈都往右移 1 格。','左边选中了白色，右边还是蓝色。'],
   [1900,3170,'把这一白一蓝放进新图。','看右边，多了一格白色。'],
   [3650,5030,'沿着上面这笔，重新取点。','每排都留下 1 格白色，连成了一条线。'],
   [5280,6670,'下面这笔也留下了。','两条白线都出现在小图里。'],
   [7130,7130,'只挪 1 格，就选中了白色。','这次缩小后，8 还是 8。']
  ]
 },
 area:{
  title:'如果把每一格都算进去呢？',input:'mean8-input',
  rule:'像刚才缩小胡须那样，把每个粗框里 16 格的颜色取平均。',
  evidence:'两张小图有 28 格不同，放大后能看出 8。',
  description:'每块把 16 格颜色取平均。两边都有白色，混出的蓝色都比蓝底浅。缩小后，8 左边还留着两条浅色的线。',
  stops:[
   [0,1500,'从原图取出每个粗框里的 16 格。','右框白色多，平均后颜色更浅。'],
   [1900,3170,'把两格浅蓝色放进新图。','它们比周围的蓝底亮一些。'],
   [3650,5030,'每一排都这样取平均。','看右边，上面这笔变淡了。'],
   [5280,6670,'下面这笔也变淡了。','浅蓝和深蓝还能分得出来。'],
   [7130,7130,'两条线变淡了，仍能看出是 8。','换一种缩图方法，留下的细节也会变。']
  ]
 }
}

function plateAnimation(){
 const panel=$('sampling'),film=$('sample-film'),bar=$('sample-time')
 const c=film.getContext('2d'),original=pics['p8-reference']
 const gold='#ffda59',ink='#102c5b'
 const play=$('sample-play'),next=$('sample-next')
 const symbols={pause:'M3 2h3.5v12H3zm6.5 0H13v12H9.5z',play:'M3 1l11 7-11 7Z',again:'M3.5 4.4A6.2 6.2 0 1 1 2 9h2.1a4.1 4.1 0 1 0 1-3.1L7 8H1V2z',back:'M2 2h2v12H2zM14 2 5 8l9 6Z'}
 let method,scene,small,stopIndex,duration,elapsed=0
 let opened=false,visible=false,playing=false,frame=0,previous=0
 // Logical canvas 480 × 184. Both digits use the exact 48 × 72 crop in the table.
 c.setTransform(film.width/480,0,0,film.height/184,0,0)
 c.imageSmoothingEnabled=false
 function box(x,y,w,h,color,weight=1){
  c.strokeStyle=color;c.lineWidth=weight;c.strokeRect(x,y,w,h)
 }
 function line(x,y,x2,y2,color,weight=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=weight;c.stroke()
 }
 function windowAt(x,y){
  box(x,y,16,8,ink,4);box(x,y,16,8,gold,2.5)
 }
 function circle(x,y,r){
  if(r<=0)return
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  c.strokeStyle=ink;c.lineWidth=6;c.stroke()
  c.strokeStyle=gold;c.lineWidth=3.5;c.stroke()
 }
 function draw(t){
  const at=(when,span)=>ease(clamp((t-when)/span,0,1))
  const point=method==='point',area=method==='area'
  const [insert,upper,lower]=scene.stops.slice(-4,-1).map(s=>s[0])
  const flight=at(insert,point?820:700)
  const muted=document.documentElement.dataset.theme==='dark'?'#b1b3af':'#666967'
  // Only the vertical strokes are inspected. Row 11 crosses the middle bar.
  const band=t>=lower?lower:t>=upper?upper:null
  const scan=band===null?0:clamp((t-band)/(point?1590:1320),0,1)
  const row=band===null?7:(band===upper?5:12)+Math.min(5,Math.floor(scan*6))
  const finish=at(duration-440,440)
  const leftY=20+(row-3)*8
  const ringShift=method==='shift'?at(210,560):0
  const drop=point?at(3870,840):at(750,560)
  const x0=124,y0=3,cell=29
  const ringY=y0+2.5*cell
  c.clearRect(0,0,480,184)

  // Keep the source intact. A narrow inspection window follows the two strokes.
  c.drawImage(original,212,12,48,72,0,20,96,144)
  if(point&&t<1920){
   c.globalAlpha=1-at(1450,470)
   c.fillStyle=gold
   for(const [y,delay] of [[38,0],[94,460]])c.fillRect(14,y,6,50*at(delay,420))
   c.globalAlpha=1
  }
  c.setLineDash([3,4])
  line(26,leftY,120,y0,'#b39248',1.4)
  line(26,leftY+8,120,y0+4*cell,'#b39248',1.4)
  c.setLineDash([])
  windowAt(8,leftY)

  // Magnify exactly two neighbouring 4 × 4 blocks. The white stroke occupies
  // x=219..221, between the regular samples at 218 and 222.
  c.drawImage(original,216,row*4,8,4,x0,y0,232,116)
  for(let i=1;i<8;i++){
   const x=x0+i*cell
   line(x,y0,x,y0+116,'#132e534a',2);line(x+.5,y0,x+.5,y0+116,'#ffffff80',1)
  }
  for(let i=1;i<4;i++){
   const y=y0+i*cell
   line(x0,y,x0+232,y,'#132e534a',2);line(x0,y+.5,x0+232,y+.5,'#ffffff80',1)
  }
  // Keep just the sampled row bright as the marker jumps over the white stripe.
  if(point&&t>1870&&t<5300){
   c.fillStyle='rgba(12,35,68,'+(.34*at(1870,410)*(1-at(4640,660)))+')'
   c.fillRect(x0,y0,232,cell*2);c.fillRect(x0,y0+cell*3,232,cell)
  }
  const edge=area?gold:ink
  box(x0,y0,232,116,edge,3)
  line(240,y0,240,y0+116,edge,3)

  // The arc leaps across the three skipped columns, never landing on white.
  if(point&&t>2310&&t<4840){
   c.save()
   const p=at(2310,870),opacity=1-at(4230,610)
   c.globalAlpha=opacity
   const x=x0+2.5*cell
   c.beginPath()
   for(let k=0;k<=48;k++){
    const f=k*p/48
    const xx=x+116*f,yy=ringY-12-39*4*f*(1-f)
    if(!k)c.moveTo(xx,yy);else c.lineTo(xx,yy)
   }
   c.setLineDash([5,4]);c.strokeStyle=ink;c.lineWidth=4.5;c.stroke()
   c.strokeStyle=gold;c.lineWidth=2;c.stroke()
   if(p>0&&p<1){
    c.beginPath();c.arc(x+p*116,ringY-12-39*4*p*(1-p),5,0,Math.PI*2)
    c.fillStyle=gold;c.fill();c.setLineDash([]);c.strokeStyle=ink;c.lineWidth=2;c.stroke()
   }
   c.restore()
  }

  // A chip is copied from each sampled pixel and drops into the two output
  // cells. In area mode the entire block instead contracts to its actual mean.
  for(let i=0;i<2;i++){
   const block=x0+i*116,tx=block+58,rx=block+(2.5+ringShift)*cell
   const selected=point?at(i?3030:1920,340):1
   if(!area)circle(rx,ringY,10*selected)
   line(tx,123,tx,138,muted,1.8)
   line(tx-5,133,tx,138,muted,1.8);line(tx+5,133,tx,138,muted,1.8)
   c.setLineDash([4,4]);box(tx-18,145,36,36,muted,1.3);c.setLineDash([])
   if(drop>0){
    const x=area?tx:rx+(tx-rx)*drop,y=(area?61:ringY)*(1-drop)+163*drop
    const side=(area?116:18)*(1-drop)+36*drop
    c.save()
    c.globalAlpha=area?Math.min(drop*3,1):Math.min(drop*6,1)
    c.drawImage(small,54+i,row,1,1,x-side/2,y-side/2,side,side)
    box(x-side/2,y-side/2,side,side,drop<1?gold:'#718399',drop<1?2.5:1.4)
    c.restore()
   }
  }
  // On a second attempt compare against the first attempt's small 3. Each
  // new row still comes directly from that method's input to Swin2SR.
  if(point)c.drawImage(original,212,12,48,72,384,20,96,144)
  else c.drawImage(pics['p8-input'],53,3,12,18,384,20,96,144)
  line(361,92,377,92,muted,2)
  line(371,86,377,92,muted,2);line(371,98,377,92,muted,2)
  // Show one missing segment before treating the rest of both strokes.
  // Row 7 in the small image is at y=52 in the cropped, enlarged digit.
  if(flight>0&&row<=7){
   for(let i=0;i<2;i++){
    const fromX=182+116*i,side=36-28*flight
    const x=fromX+(396+8*i-fromX)*flight-side/2
    const y=163-107*flight+18*Math.sin(flight*Math.PI)-side/2
    c.drawImage(small,54+i,7,1,1,x,y,side,side)
    if(flight<1)box(x,y,side,side,gold,2)
   }
   if(flight===1&&t<upper){
    c.globalAlpha=1-at(insert+840,490)
    windowAt(392,52)
    c.globalAlpha=1
   }
  }
  if(band!==null){
   const count=row-3+1
   const height=count*8+(144-count*8)*finish
   c.save()
   c.beginPath();c.rect(384,20,96,height);c.clip()
   c.drawImage(small,53,3,12,18,384,20,96,144)
   c.restore()
   c.globalAlpha=1-finish
   if(scan<1){
    line(384,leftY+8,480,leftY+8,'#ffdc6d',1.5)
    windowAt(392,leftY)
   }
   c.globalAlpha=1
  }
  const labels=point?['缩小前','缩小中','缩小后']:['原先小图','重新取样','新小图']
  write($('scan-label'),labels[t>=duration?2:flight>0?1:0])
  film.dataset.row=row
 }
 function controls(){
  const end=elapsed>=duration
  const kind=reduced.matches?'back':playing?'pause':end?'again':'play'
  $('sample-symbol').setAttribute('d',symbols[kind])
  write($('sample-play-label'),{pause:'暂停',again:'重播',play:'继续',back:'上一步'}[kind])
  play.disabled=reduced.matches&&stopIndex===0
  write(next,end?'分步看':'下一步')
 }
 function render(time){
  elapsed=clamp(time,0,duration)
  let idx=0
  while(idx+1<scene.stops.length&&elapsed>=scene.stops[idx+1][0])idx++
  if(stopIndex!==idx){
   stopIndex=idx
   const [,,headline,tip]=scene.stops[idx]
   write($('picked-color'),headline);write($('stroke-result'),tip)
   panel.dataset.step=idx+1
   aria(bar,'valuetext','第 '+(idx+1)+' 步，共 '+scene.stops.length+' 步。'+headline)
  }
  progress(bar,Math.round(elapsed/10)*10)
  draw(elapsed)
 }
 function halt(){
  cancelAnimationFrame(frame);frame=0;previous=0
 }
 function tick(now){
  frame=0
  if(previous)render(elapsed+Math.min(now-previous,100))
  previous=now
  if(elapsed>=duration){playing=false;controls();return}
  frame=requestAnimationFrame(tick)
 }
 function visibility(){
  if(!opened||!visible||document.hidden||!playing){halt();return}
  if(!frame)frame=requestAnimationFrame(tick)
 }
 function seek(t,resume=false){
  halt();playing=resume&&!reduced.matches&&t<duration
  render(t);controls();visibility()
 }
 function change(id,still=false){
  method=id;scene=plateScenes[id];small=pics[scene.input];stopIndex=-1
  duration=scene.stops[scene.stops.length-1][0]
  bar.max=duration
  panel.dataset.method=id
  for(const name of Object.keys(plateScenes))aria($(name),'pressed',name===id)
  write($('stroke-question'),scene.title)
  write($('sampling-rule'),scene.rule)
  aria(film,'label',scene.description)
  write($('evidence'),scene.evidence)
  for(const digit of ['3','8']){
   // The two unshifted samples and their SR outputs are pairwise identical.
   const key=(id==='point'?'p':id==='area'?'mean':'shift')+digit
   $('lr'+digit).src=media[key+'-input']
   $('out'+digit).src=media[key+'-sr']
  }
  $('lr8').alt=id==='point'?'缩小后左边两笔消失，变得和 3 一样':'缩小后还能看到 8 左边的两笔'
  $('out8').alt=id==='point'?'原来的 8 放大后像 3':'放大后仍像 8'
  seek(reduced.matches||still?duration:0,true)
 }
 for(const id of Object.keys(plateScenes))$(id).onclick=()=>{
  change(id)
  if(film.getBoundingClientRect().top<60)panel.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})
 }
 play.onclick=()=>{
  if(reduced.matches)seek(scene.stops[Math.max(0,stopIndex-1)][1])
  else seek(elapsed===duration?0:elapsed,!playing)
 }
 next.onclick=()=>seek(scene.stops[(stopIndex+1)%scene.stops.length][1])
 bar.oninput=()=>seek(Number(bar.value))
 bar.onpointerdown=()=>seek(elapsed)
 bar.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='ArrowUp'||e.key==='ArrowDown'){
   e.preventDefault()
   const d=(e.key==='ArrowLeft'||e.key==='ArrowDown')?-1:1
   seek(scene.stops[clamp(stopIndex+d,0,scene.stops.length-1)][1])
  }
 }
 new IntersectionObserver(([entry])=>{
  visible=entry.intersectionRatio>=.55
  visibility()
 },{rootMargin:'-58px 0px 0px',threshold:[0,.55]}).observe(film)
 document.addEventListener('visibilitychange',visibility)
 reduced.addEventListener?.('change',()=>{if(opened)seek(duration)})
 return {
  open(){opened=true;change('point')},
  restore(){change('point',true)},
  close(){opened=false;playing=false;halt()}
 }
}

// Keep the first example fixed when the reader tries a different way to
// shrink the original in the optional experiment.
function plateCase(){
 const film=plateAnimation()
 const panel=$('proof'),toggle=$('reveal'),label=$('reveal-label'),prompt=label.textContent
 const more=$('more-methods'),compare=$('compare-plates'),other=$('case-other')
 const compareText=compare.textContent
 $('plate8').src=media['p8-reference']
 for(const digit of ['8','3']){
  const key='p'+digit
  $('case-ref'+digit).src=$('ref'+digit).src=media[key+'-reference']
  $('case-lr'+digit).src=media[key+'-input']
  $('case-out'+digit).src=media[key+'-sr']
 }
 compare.onclick=()=>{
  const both=other.hidden
  other.hidden=!both
  aria(compare,'expanded',both)
  write(compare,both?'只看 CM·528':compareText)
  $('case-loss').hidden=both
  $('case-match').hidden=!both
  if(compare.getBoundingClientRect().bottom>innerHeight)
    compare.closest('.case-panel').scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'})
 }
 function expand(open,instant=false){
  panel.hidden=!open
  aria(toggle,'expanded',open)
  write(label,open?'收起缩图动画 ↑':prompt)
  if(open)film.open()
  else{film.close();more.open=false}
  const focus=open?$('stroke-question'):toggle
  focus.focus({preventScroll:true})
  const target=open?panel:$('plate')
  target.scrollIntoView({block:'start',behavior:instant||reduced.matches?'instant':'smooth'})
 }
 toggle.onclick=()=>expand(panel.hidden)
 $('retry').onclick=()=>expand(false)
 more.ontoggle=()=>{
  if(!more.open&&!panel.hidden&&$('sampling').dataset.method!=='point')film.restore()
 }
 if(location.hash==='#proof')expand(true,true)
}

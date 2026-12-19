// A seeded ink landscape. Both the live view and the downloaded card use these same pixels.
const cardHome=[354,439]
const landscapes=[]
function scenery(night){
 if(landscapes[night])return landscapes[night]
 const plate=surface(1200,800),g=plate.getContext('2d')
 let seed=217
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function wash(y,end,from,to){
  const gradient=g.createLinearGradient(0,y,0,end)
  gradient.addColorStop(0,from);gradient.addColorStop(1,to)
  return gradient
 }
 const ink=night?'#20243e':'#173f40',paper='#fff9e9',light=night?'#ffe0b6':paper
 g.fillStyle=wash(0,450,night?'#6c779c':'#e0e9df',night?'#ffd6a2':'#fff3d7')
 g.fillRect(0,0,1200,800)
 g.fillStyle=night?'#ffedbd':'#df6541'
 g.beginPath();g.arc(736,199,82,0,2*Math.PI);g.fill()
 function line(x,y,x2,y2,width,color){
  g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.lineWidth=width;g.strokeStyle=color;g.stroke()
 }
 for(let j=0;j<38;j++){
  const x=rand()*1200,y=220+rand()*145
  line(x,y,x+40+rand()*240,y,rand()*5,light+'66')
 }
 // Build irregular ridgelines, then let the more distant ones disappear into mist.
 function ridge(heights,a,b,amplitude){
  const y=[],phases=Array.from({length:7},()=>rand()*10)
  const lo=Math.min(...heights),hi=Math.max(...heights)
  g.beginPath();g.moveTo(0,hi+40)
  for(let x=0;x<=1200;x++){
   const t=x*(heights.length-1)/1200,i=Math.min(heights.length-2,Math.floor(t)),u=t-i
   let h=heights[i]+(heights[i+1]-heights[i])*u
   phases.forEach((phase,j)=>{h+=amplitude*Math.sin(phase+x/45*2**j)*.63**j})
   y.push(h);g.lineTo(x,h)
  }
  g.lineTo(1200,hi+40);g.closePath()
  g.fillStyle=wash(lo,hi+35,a,b);g.fill()
  g.save();g.clip()
  for(let k=0;k<1500;k++){
   const x=Math.floor(rand()*1200),top=y[x]+rand()*75
   line(x,top,x-rand()*34,top+18+rand()*64,1+rand()*3,light+'12')
  }
  g.restore()
  return y
 }
 ridge([195,220,283,325,369,303,319,258,343,318,187,250,289],night?'#a58f99':'#92b8b5',night?'#f1bca1':'#f8eed0',10)
 ridge([311,348,288,386,356,438,382,412,323,219,269,355,336],night?'#806d83':'#4f9596',night?'#ffd5af':'#e7ecd8',12)
 g.fillStyle=wash(403,481,'#ffffff00',light+'bb');g.fillRect(0,380,1200,118)
 ridge([384,442,501,423,488,465,521,509,474,398,369,310,354],night?'#534d6e':'#246e73',night?'#f1b29a':'#d5e5d9',7)
 const lake=night?'#f1c69e':'#dfe9d9'
 g.fillStyle=wash(549,810,lake,night?'#666b8d':'#70a9a6')
 g.fillRect(0,549,1200,260)
 for(let i=0;i<500;i++){
  const x=rand()*1220-20,y=550+rand()*255
  line(x,y,x+4+rand()*55,y,1+rand()*2,Math.abs(x-736)<rand()*125?light+'c0':rand()>.5?ink+'23':light+'5c')
 }
 // Tiny pines on the closer shore and a lone boat.
 const shore=ridge([601,562,524,556,594,595,609,599,558,523,481,457,419],night?'#393950':'#185052',night?'#94809a':'#689693',5)
 for(let x=845;x<1200;x+=2+rand()*6){
  const h=rand()*(x-810)*.17
  g.fillStyle=ink;g.beginPath();g.moveTo(x-5,shore[Math.floor(x)]+7);g.lineTo(x,shore[Math.floor(x)]-h)
  g.lineTo(x+7,shore[Math.floor(x)]+9);g.fill()
 }
 g.fillStyle=ink;g.fill(new Path2D('M670 692 Q742 702 812 687 L791 704 L693 705 Z M708 693 Q714 651 750 665 Q766 677 765 693 Z'))
 line(774,669,779,697,6,ink);line(774,675,829,718,2.5,ink)
 g.beginPath();g.arc(774,663,6,0,Math.PI*2);g.fill()
 line(672,712,810,712,3,ink+'68')
 for(let i=0;i<5;i++){
  g.save();g.translate(510+i*40,166-i*13+rand()*43);g.rotate(-.32+rand()*.4)
  const k=.55+rand()*.6
  g.scale(k,k);g.fill(new Path2D('M-20 -8 Q-6 -8 0 -1 Q8 -8 22 -5 Q8 -5 0 5 Q-6 -4 -20 -8'));g.restore()
 }
 // A branch reaching into the picture from the right.
 g.fillStyle=ink
 g.fill(new Path2D('M1210 784 Q1114 674 1112 573 L1041 526 L932 506 L1042 515 L1101 544 L1075 469 L1001 424 L953 434 L1004 415 L1087 457 L1137 555 L1174 497 L1210 491 L1210 503 L1189 510 L1144 592 Q1150 653 1210 697Z'))
 for(const [cx,cy,s] of [[1010,418,94],[961,433,58],[934,499,92],[1006,515,67],[1100,474,42],[1184,473,90],[1196,412,66]]){
  for(let j=0;j<52;j++){
   const x=cx+(rand()-.5)*1.7*s,y=cy-36*Math.sin((x-cx+s)/s*1.6)-rand()*10
   g.beginPath();g.ellipse(x,y,5+rand()*s*.26,3+rand()*s*.11,rand()*.6-.3,0,Math.PI*2);g.fill()
  }
 }
 const type=night?paper:ink
 g.fillStyle=type;g.font='600 53px "Kaiti SC",STKaiti,KaiTi,"Noto Serif CJK SC",serif'
 g.textAlign='center';g.textBaseline='middle'
 ;[...(night?'月上青山':'山间来信')].forEach((s,i)=>g.fillText(s,1082,89+i*60))
 g.fillStyle='#ad3c29';g.fillRect(1063,311,38,66)
 g.fillStyle=paper;g.font='bold 26px "Noto Serif CJK SC",serif'
 g.fillText('重',1082,329);g.fillText('明',1082,359)
 const texture=g.getImageData(0,0,1200,800)
 for(let i=0;i<texture.data.length;i+=4){
  const d=(rand()+rand()-1)*16
  for(let k=0;k<3;k++)texture.data[i+k]+=d
 }
 g.putImageData(texture,0,0)
 g.strokeStyle=paper;g.lineWidth=34;g.strokeRect(0,0,1200,800)
 landscapes[night]=plate
 return plate
}

function postcardSticker(cut){
 const ratio=Math.min(635/cut.height,753/cut.width)
 const w=Math.round(cut.width*ratio),h=Math.round(cut.height*ratio)
 const stamp=surface(w+34,h+34),c=stamp.getContext('2d')
 // Build a narrow paper border from the cutout's alpha, without altering the exported mask.
 for(let a=0;a<Math.PI*2;a+=Math.PI/16)c.drawImage(cut,17+13*Math.cos(a),17+13*Math.sin(a),w,h)
 c.globalCompositeOperation='source-in';c.fillStyle='#fffdf5';c.fillRect(0,0,w+34,h+34)
 c.globalCompositeOperation='source-over';c.drawImage(cut,17,17,w,h)
 return stamp
}
function placeSticker(c,stamp,land,point){
 const w=stamp.width/2,h=stamp.height/2
 const x=clamp(point[0],w+23,1177-w),y=clamp(point[1],h+23,777-h)
 c.drawImage(scenery(land),0,0)
 c.save()
 c.shadowColor='#0b302f59';c.shadowBlur=15;c.shadowOffsetY=9
 c.drawImage(stamp,x-w,y-h);c.restore()
 return [x,y]
}
function studio(cats){
 const canvas=$('card'),c=ctx('card'),stamps=cats.map(cat=>postcardSticker(cat.cut))
 let index=0,land=0,pos=cardHome,drag
 function hide(){
  $('export').hidden=true
  $('output').removeAttribute('src');$('download').removeAttribute('href')
 }
 function paint(){
  pos=placeSticker(c,stamps[index],land,pos)
  press('cat',String(index));press('land',String(land))
  if(!$('export').hidden)hide()
  write($('card-note'),catNames[index]+' · '+(land?'暮色':'青山')+'。'+['看看耳尖旁还留着什么。','换个位置，看看猫爪边上还留了多少石阶。','右边的轮廓还沿着花盆的边缘。'][index])
 }
 function center(){
  pos=index===1?[464,514]:cardHome
  paint()
 }
 function pickCat(n){index=+n;center()}
 connect('cat',pickCat)
 connect('land',n=>{land=+n;paint()})
 $('reset-card').onclick=()=>{index=0;land=0;center()}
 const point=e=>at(e,canvas).map((v,k)=>v*(k?800:1200))
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  const p=point(e),stamp=stamps[index]
  const inside=Math.abs(p[0]-pos[0])<=stamp.width/2&&Math.abs(p[1]-pos[1])<=stamp.height/2
  drag={id:e.pointerId,offset:inside?[p[0]-pos[0],p[1]-pos[1]]:[0,0],p,moved:false}
 }
 canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  const p=point(e)
  if(!drag.moved&&Math.hypot(p[0]-drag.p[0],p[1]-drag.p[1])<9)return
  drag.moved=true;pos=p.map((v,i)=>v-drag.offset[i]);paint()
 }
 canvas.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return
  if(!drag.moved){pos=point(e);paint()}
  drag=null
 }
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null}
 canvas.onkeydown=e=>{
  if(e.key==='Home'){e.preventDefault();center();return}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!d)return
  e.preventDefault();pos=pos.map((v,i)=>v+20*d[i]);paint()
 }
 function save(card){
  const img=card?canvas:cats[index].cut,link=$('download'),out=$('output')
  link.href=img.toDataURL('image/png')
  link.download='chongming-'+['orange','grey','tuxedo'][index]+(card?'-postcard':'-sticker')+'.png'
  out.src=link.href;out.classList.toggle('checks',!card)
  out.alt=catNames[index]+(card?'明信片':'透明贴纸')
  $('export').hidden=false
  write($('card-note'),'已生成'+out.alt+'。如果没有自动下载，点「下载 PNG」，或在手机上长按下图保存。')
  link.click()
 }
 $('sticker').onclick=()=>save(false)
 $('save-card').onclick=()=>save(true)
 $('close-export').onclick=()=>{paint();$('save-card').focus()}
 paint()
 return pickCat
}

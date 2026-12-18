'use strict'
function colorExperiment(){
 const c=ctx('hidden-eye'),w=c.canvas.width,h=c.canvas.height
 const mark=[195,68,48],sky=[32,128,172]
 // A binary mask ensures that anti-aliasing cannot reveal the symbol in gray.
 c.save();c.translate(177,-27);c.scale(5.7,5.7)
 for(const path of all('.brand svg path'))c.fill(new Path2D(path.getAttribute('d')),'evenodd')
 for(const dot of all('.brand svg circle')){
  c.beginPath()
  c.arc(+dot.getAttribute('cx'),+dot.getAttribute('cy'),+dot.getAttribute('r'),0,Math.PI*2)
  c.fill()
 }
 c.restore()
 const sample=c.getImageData(0,0,w,h),gray=c.createImageData(w,h)
 for(let i=0;i<sample.data.length;i+=4){
  const value=sample.data[i+3]>127?mark:sky
  sample.data.set(value,i);sample.data[i+3]=255
  gray.data[i]=gray.data[i+1]=gray.data[i+2]=grayOf(value);gray.data[i+3]=255
 }
 const red=differenceMap(sample.data,w,h,0)
 const trace=makeCanvas(w,h),t=trace.getContext('2d')
 t.fillStyle=rgb(steel);t.fillRect(0,0,w,h)
 t.fillStyle=rgb(paperTone)
 for(let i=0;i<red.strength.length;i++)if(red.strength[i])t.fillRect(i%w-2,Math.floor(i/w)-2,5,5)
 function show(mode){
  press('eye',mode)
  if(mode==='red')c.drawImage(trace,0,0)
  else c.putImageData(mode==='rgb'?sample:gray,0,0)
  const values={rgb:['朱红 · 凤眼','海蓝 · 背景'],gray:['凤眼灰度 '+grayOf(mark),'背景灰度 '+grayOf(sky)],red:['凤眼的红色 '+mark[0],'背景的红色 '+sky[0]]}[mode]
  const container=$('eye-values')
  container.replaceChildren()
  values.forEach((label,i)=>{
   const value=document.createElement('span'),chip=document.createElement('i')
   chip.style.backgroundColor=mode==='gray'?'#686868':rgb(i?sky:mark)
   value.append(chip,label);container.append(value)
  })
  const line={rgb:'红和蓝很容易分开。试试把它们都变成灰色。',gray:'104 − 104 = 0。只比灰度，凤眼就消失了。',red:'195 − 32 = 163。比较红色的数值，轮廓又出现了。'}[mode]
  write($('eye-tell'),line)
  aria(c.canvas,'label',values.join('，')+'。'+line)
 }
 connect('eye',show);show('rgb')
}

function documentExperiment(){
 const c=ctx('desk'),out=ctx('desk-lines'),w=c.canvas.width,h=c.canvas.height
 const sheet=[250,248,238],desks={light:[238,234,226],dark:[49,73,74]}
 let base='light',shade=true
 function path(points,color){
  c.fillStyle=color;c.fill(new Path2D(points))
 }
 // A small landscape print on the page. All its marks, the paper boundary
 // and the shadow are part of the same image when the differences are taken.
 function draw(){
  c.fillStyle=rgb(desks[base]);c.fillRect(0,0,w,h)
  c.fillStyle=rgb(sheet);c.fillRect(59,40,242,325)
  c.fillStyle='#bd4934';c.beginPath();c.arc(224,122,25,0,Math.PI*2);c.fill()
  path('M82 223 Q101 211 114 186 T143 167 Q167 135 189 172 Q214 201 229 176 Q250 156 278 173 L278 263 L82 263Z','#b9c6bb')
  path('M82 249 Q105 217 135 228 Q156 238 182 219 Q205 210 223 185 Q245 153 278 162 L278 268 L82 268Z','#718e89')
  path('M82 194 Q108 178 128 201 T167 231 Q180 233 193 245 C220 263 247 229 278 201 L278 272 L82 272Z','#36565b')
  path('M82 258 Q120 226 164 256 T234 256 Q260 235 278 243 L278 285 L82 285Z','#203d42')
  c.lineWidth=2;c.lineCap='round';c.strokeStyle='#36565b'
  c.stroke(new Path2D('M111 121 Q118 119 123 125 Q126 118 133 117 M142 105 Q147 104 150 108 Q153 103 158 103'))
  c.strokeStyle='#a83d2e';c.strokeRect(257,306,16,22)
  c.stroke(new Path2D('M261 313h8m-4 -3v14m-5 -6h10'))
  const frame=c.getImageData(0,0,w,h)
  if(shade){
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(y<215-.54*x)for(let k=0;k<3;k++)frame.data[(y*w+x)*4+k]-=65
   }
   c.putImageData(frame,0,0)
  }
  const map=differenceMap(frame.data,w,h)
  out.fillStyle=rgb(paperTone);out.fillRect(0,0,w,h);out.fillStyle=rgb(steel)
  for(let i=0;i<map.strength.length;i++)if(map.strength[i]>=30)out.fillRect(i%w,Math.floor(i/w),2,2)
  const gap=grayOf(sheet)-grayOf(desks[base])
  write($('scan-stats'),'纸和桌面相差 '+gap+'　·　门槛 30')
  press('table',base)
  write($('shadow'),shade?'移开阴影':'加回阴影')
  const effect=(base==='light'?'桌面接近纸的颜色，纸边漏掉了。':'桌面变深，四条纸边都留下了。')+(shade?'斜线来自阴影。':'影子移开，斜线也消失了。')
  write($('desk-tell'),effect)
  aria(c.canvas,'label',(base==='dark'?'深色':'浅色')+'桌面上的山水画，'+(shade?'有一道斜影':'没有阴影'))
  aria(out.canvas,'label',effect)
 }
 connect('table',value=>{base=value;draw()})
 $('shadow').onclick=()=>{shade=!shade;draw()}
 draw()
}

function artLab(chelsea){
 const art=$('art'),pen=$('pen'),upload=$('upload'),status=$('art-status'),clear=$('clear')
 let image=chelsea,mode='black',job=0,frame=0
 const home='门槛越高，留下的线条越少。'
 const local='这张照片只用在本节。清除后会恢复 Chelsea。'
 function closeSave(){
  if(!$('save-fallback').hidden)write(status,image===chelsea?home:local)
  $('save-fallback').hidden=true
  $('saved-image').removeAttribute('src')
 }
 function draw(){
  cancelAnimationFrame(frame)
  closeSave()
  if(art.width!==image.w||art.height!==image.h){art.width=image.w;art.height=image.h}
  renderInk(art,image,+pen.value,mode==='blue')
  write($('pen-value'),pen.value);progress(pen)
  press('ink',mode)
  aria(art,'label',(image===chelsea?'Chelsea':'本机照片')+'的'+(mode==='blue'?'蓝晒色':'墨色')+'线稿，门槛 '+pen.value)
 }
 function reset(){
  job++;image=chelsea;clear.hidden=true;upload.value=''
  $('choose').disabled=false;write($('choose'),'试试自己的照片');write(status,home)
  mode='black';pen.value=7
  draw()
 }
 connect('ink',v=>{mode=v;draw()})
 pen.oninput=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 $('choose').onclick=()=>upload.click()
 clear.onclick=reset
 upload.onchange=async()=>{
  const file=upload.files[0]
  if(!file)return
  const task=++job
  upload.value=''
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)){
   write(status,'请选择 JPG、PNG 或 WebP 照片。');return
  }
  if(file.size>30*1024*1024){write(status,'照片过大。请换一张 30 MB 以内的图片。');return}
  closeSave()
  write(status,'正在本机读取照片…');$('choose').disabled=true;clear.hidden=false
  let url=''
  try{
   const img=new Image()
   img.src=url=URL.createObjectURL(file)
   await img.decode()
   if(task!==job)return
   const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight))
   const work=makeCanvas(Math.max(1,Math.round(img.naturalWidth*scale)),Math.max(1,Math.round(img.naturalHeight*scale)))
   const g=work.getContext('2d')
   g.fillStyle='#fff';g.fillRect(0,0,work.width,work.height)
   g.drawImage(img,0,0,work.width,work.height)
   image=canvasMap(work)
   draw()
   write($('choose'),'换一张照片')
   write(status,local)
  }catch(e){
   if(task===job){clear.hidden=image===chelsea;write(status,'没能读出这张照片。请换一张 JPG、PNG 或 WebP。')}
  }finally{
   if(url)URL.revokeObjectURL(url)
   if(task===job)$('choose').disabled=false
  }
 }
 $('save-art').onclick=()=>{
  draw()
  const png=art.toDataURL('image/png')
  const link=document.createElement('a')
  link.href=png;link.download='chongming-edges.png'
  document.body.append(link);link.click();link.remove()
  $('saved-image').src=png;$('save-fallback').hidden=false
  write(status,'若未自动下载，可长按下方图片或右键保存。')
 }
 $('hide-file').onclick=closeSave
 window.addEventListener('pagehide',()=>{if(image!==chelsea||!clear.hidden)reset()})
 reset()
}
async function edges(){
 navigation()
 const original=$('model')
 original.src=media['cat-reference']
 await original.decode()
 source=makeCanvas(W,H)
 source.getContext('2d').drawImage(original,0,0)
 const map=canvasMap(source)
 watchReveal(map)
 paperPair()
 whiskerColumn(map)
 directionPaper()
 cutExperiment(map)
 colorExperiment()
 documentExperiment()
 artLab(map)
 const dest=location.hash.slice(1)
 if(dest&&$(dest)?.matches('section'))$(dest).scrollIntoView()
 document.body.dataset.ready='1'
}
edges()

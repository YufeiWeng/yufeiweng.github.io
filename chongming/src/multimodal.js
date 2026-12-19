function lesson(){
 const {patch,merge,runs,dim,samples}=records.multimodal
 const {bridge}=records
 write($('color-question'),bridge.question)
 choose('photo','plain',k=>write($('color-reply'),'模型原答　'+bridge[k]))
 const img=pics.courtyard,whole=[0,0,img.width,img.height],gold='#ffdd65'
 const [ny,nx]=runs[0].grid,rows=ny/merge,cols=nx/merge
 function expose([x,y,r,b]){
  const c=drawScene($('camera'),img)
  c.save();c.scale(.75,.75)
  c.fillStyle='rgba(9,17,23,.78)'
  c.beginPath();c.rect(0,0,img.width,img.height);c.rect(x,y,r-x,b-y);c.fill('evenodd')
  c.lineWidth=7;c.strokeStyle=gold;c.strokeRect(x+4,y+4,r-x-8,b-y-8)
  c.restore()
 }
 let frame=whole
 write($('fixed-query'),runs[0].q)
 choose('shot',0,k=>{
  const r=runs[k],dest=r.rect||whole,from=frame
  const finish=()=>{
   write($('shot-answer'),'模型原答　'+r.a)
   write($('shot-note'),[
    '橘猫、灰白猫、黑白猫都在画面里。点「左边区域」，看看画面里还剩几只猫。',
    '黑白猫和花盆一起被裁掉了。模型这回只收到左边两只猫的图。',
    '现在画面里只剩橘猫。模型也只数到一只。'
   ][k])
  }
  if(from.every((v,i)=>v===dest[i])){stop('crop');expose(dest);finish();return}
  write($('shot-answer'),'切换取景范围……');write($('shot-note'),'')
  motion('crop',430,t=>{
   frame=from.map((x,i)=>x+(dest[i]-x)*t)
   expose(frame)
  },finish)
 })
 function grid(c,w,h,n,m,alpha){
  if(alpha<=0)return
  c.save();c.lineWidth=w>500?1.65:2;c.strokeStyle='rgba(255,255,243,'+(alpha*.68)+')'
  c.shadowColor='#1c1f28';c.shadowBlur=2;c.beginPath()
  for(let i=1;i<n;i++){const x=w*i/n;c.moveTo(x,0);c.lineTo(x,h)}
  for(let j=1;j<m;j++){const y=h*j/m;c.moveTo(0,y);c.lineTo(w,y)}
  c.stroke();c.restore()
 }
 const map=$('patch-map'),pw=map.width/cols,ph=map.height/rows
 let px=3,py=3,stage=0,fine=0,coarse=0
 function paint(){
  const c=drawScene(map,img),detail=ctx('patch-close')
  grid(c,map.width,map.height,nx,ny,fine)
  grid(c,map.width,map.height,cols,rows,coarse)
  for(const [stroke,w] of [['#141814',13],[gold,7]]){
   c.strokeStyle=stroke;c.lineWidth=w
   c.strokeRect(px*pw+3,py*ph+3,pw-6,ph-6)
  }
  detail.drawImage(img,px*img.width/cols,py*img.height/rows,img.width/cols,img.height/rows,0,0,160,160)
  grid(detail,160,160,2,2,fine)
 }
 function showVector(){
  write($('vector-pos'),'第 '+(py+1)+' 行，第 '+(px+1)+' 列 · 合并后 '+dim+' 个数中的前 8 个')
  $('samples').replaceChildren(...samples[py*cols+px].map(n=>element('span','',n.toFixed(3))))
  aria(map,'label','合影分块图，黄框在第 '+(py+1)+' 行第 '+(px+1)+' 列。可点选或用方向键移动。')
 }
 choose('grid',0,k=>{
  stage=+k
  const before=[fine,coarse],target=[[0,0],[1,0],[0,1]][stage]
  write($('patch-count'),['576 × 384 像素','36 × 24 = 864 个小块','18 × 12 = 216 个视觉词元'][stage])
  write($('patch-hint'),['黄框圈出 32 × 32 像素。','每块 16 × 16 像素。黄框里有四块。','黄框里四个小块的信息合成了一个视觉词元。'][stage])
  write($('patch-note'),[
   '这是模型处理整张图时用的尺寸。点击照片，移动黄框。',
   '模型会先处理每个小块，并结合其他位置的信息，再把相邻的四块合起来。',
   '现在每个格子都对应一串数字。点图换个位置，展开下面的数字看看。'
  ][stage])
  if(target.every((v,i)=>v===before[i])){stop('patches');paint();return}
  motion('patches',440,t=>{
   fine=before[0]*(1-t)+target[0]*t
   coarse=before[1]*(1-t)+target[1]*t
   paint()
  })
 })
 function move(x,y){
  px=clamp(x,0,cols-1);py=clamp(y,0,rows-1);paint();showVector()
 }
 map.onclick=e=>{const [x,y]=at(e,map);move(Math.floor(x*cols),Math.floor(y*rows))}
 map.onkeydown=e=>{
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(d){e.preventDefault();move(px+d[0],py+d[1])}
 }
 showVector()
 grid(drawScene($('tiny-map'),img),432,288,cols,rows,1)
 $('scene-thumb').src=media.courtyard
 let run,playing=false
 const format=v=>v>99.95?'超过 99.9%':'约为 '+v.toFixed(1)+'%'
 function pause(){
  stop('writing');playing=false;write($('play-sequence'),'播放')
 }
 function seek(n){
  const end=n===run.steps.length
  progress($('seek'),n)
  const visible=run.steps.slice(0,Math.min(n,run.steps.length-1))
  const answer=visible.map(x=>x[0]).join('')
  write($('position'),n+' / '+run.steps.length)
  write($('spoken'),answer||'……')
  $('output-words').replaceChildren(...visible.map(([s],i)=>element('span','token'+(i===n-1?' active':''),s)))
  if(end)$('output-words').append(element('span','token active','结束'))
  $('forward').disabled=end
  if(end){
   pause();write($('play-sequence'),'再播放')
   write($('token-note'),'最后一步选中了结束标记。回答到这里为止，「结束」两个字不会写进答案。')
  }else if(n){
   const [s,v]=run.steps[n-1]
   write($('token-note'),'第 '+n+' 步接上「'+s+'」。这一步，模型给这个接法的概率'+format(v)+'。')
  }else write($('token-note'),'图片和问题已经给出，模型还没写下第一个词元。')
 }
 function pick(k){
  run=runs[k]
  for(const name of ['task','replay'])press(name,k)
  write($('token-count'),'再接上 '+run.tokens.length+' 个文字词元')
  $('question-list').replaceChildren(...run.tokens.map(v=>element('span','token',v)))
  write($('joint-note'),'图片没变，216 个视觉词元也没变。'+(k==='0'?'这次问题里有「几」和「只」，问的是数量。':'这次问哪只猫在花盆后面。「花盆」拆成了两个文字词元，「后面」只占一个。'))
  write($('full-q'),run.q)
  $('seek').max=run.steps.length
  pause();seek(0)
 }
 connect('task',pick);connect('replay',pick);pick('0')
 function advance(){
  seek(+$('seek').value+1)
  if(playing)motion('writing',750,()=>{},advance)
 }
 $('play-sequence').onclick=()=>{
  if(playing){pause();return}
  if(+$('seek').value===run.steps.length)seek(0)
  playing=true;write($('play-sequence'),'暂停');advance()
 }
 $('forward').onclick=()=>{pause();advance()}
 $('rewind').onclick=()=>{pause();seek(0)}
 $('seek').oninput=()=>{pause();seek(+$('seek').value)}
 const family=runs[4],which=family.steps.findIndex(([s])=>s==='一家')
 $('family-photo').src=media.courtyard
 write($('family-question'),family.q)
 $('family-line').replaceChildren(family.steps.slice(0,which).map(t=>t[0]).join(''),element('mark','','一家'),'……')
 write($('family-prob'),'接「一家」的概率'+format(family.steps[which][1]))
 write($('family-text'),family.a)
 connect('proof',v=>{
  press('proof',v)
  $('family-full').hidden=false
  write($('meaning'),v==='1'?'对。这 91.7% 说的是模型下一步接上「一家」的概率。合影只能证明三只猫同框，无法证明亲缘关系。':'写到「这三只猫是同」时，模型给下一个词元「一家」的概率约为 91.7%。单凭合影，无法判断三只猫有没有亲缘关系。')
 })
}
startReading()

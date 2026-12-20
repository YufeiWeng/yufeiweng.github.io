function lesson(){
 const mixed=records['chi_sim+eng'],lines=mixed.text.split('\n')
 function crop(id,x,y,w,h){
  const c=ctx(id),{width,height}=c.canvas,scale=Math.min(width/w,height/h)
  c.fillStyle='#fffdf4'
  c.fillRect(0,0,width,height)
  c.drawImage($('ticket'),x,y,w,h,(width-w*scale)/2,(height-h*scale)/2,w*scale,h*scale)
 }
 function place(box,[x,y,w,h]){
  Object.assign(box.style,{left:(x-7)/4.7+'%',top:(y-7)/5.56+'%',width:(w+14)/4.7+'%',height:(h+14)/5.56+'%'})
 }
 $('reveal').onclick=()=>{
  $('reveal-actions').hidden=true
  $('answer').hidden=false
  place($('number-frame'),mixed.boxes[2])
  $('number-frame').hidden=false
  write($('pickup'),lines[2])
  $('copy-number').focus({preventScroll:true})
 }
 $('copy-number').onclick=()=>copyFrom($('pickup'),$('hero-note'),'已复制取餐号 '+lines[2]+'。')
 const outlines=mixed.boxes.map((coords,i)=>{
  const box=element('span','outline')
  place(box,coords)
  $('position-map').append(box)
  const row=element('button','',lines[i])
  row.dataset.line=i
  aria(row,'label','第 '+(i+1)+' 行，'+lines[i])
  $('rows').append(row)
  return box
 })
 $('position-map').onclick=e=>{
  const y=at(e,$('position-map'))[1]*556
  const distance=mixed.boxes.map(([,top,,h])=>Math.abs(top+h/2-y))
  selectLine(distance.indexOf(Math.min(...distance)))
 }
 const selectLine=choose('line',2,v=>{
  const i=Number(v),[x,y,w,h]=mixed.boxes[i]
  outlines.forEach((el,k)=>el.classList.toggle('selected',k===i))
  crop('cut',x-10,y-7,w+20,h+14)
  aria($('cut'),'label','原图第 '+(i+1)+' 行，'+(i===1?'取餐号':lines[i]))
  write($('transcript'),lines[i])
  write($('line-note'),[
   '第 1 行是店名。四个字都读对了。',
   '第 2 行，框的位置对了，里面的「取餐号」却被读成了三个英文字母 RES。',
   '第 3 行的号码是 118。原图和识别结果里都有两个 1。',
   '第 4 行是饮品和数量。这一行里有汉字，也有数字。',
   '第 5 行是下单时间。数字之间的冒号也读出来了。'
  ][i])
 })
 crop('strip',88,212,300,120)
 setupDecode()
 crop('original',76,121,320,225)
 choose('proof','chi_sim+eng',lang=>{
  const results=records[lang].text.split('\n')
  all('#proof-result span').forEach((el,i)=>{
   write(el,results[i+1])
   el.classList.toggle('wrong',results[i+1]!==['取餐号','118'][i])
  })
  write($('proof-note'),lang==='chi_sim'?'「取餐号」读对了，可号码成了 1L18，两个 1 之间多了一个英文字母 L。':'号码 118 读对了，上一行的「取餐号」却被读成了 RES。')
 })
 setupTool()
}

function setupDecode(){
 const scan=document.querySelector('#digit-strip i'),play=$('play')
 let elapsed=0,start=0,frame=0,paused=false
 const finish=()=>{
  cancelAnimationFrame(frame)
  frame=0
  paused=false
  scan.hidden=true
  $('stages').classList.remove('playing')
  all('#stages>div,.tiles b').forEach(x=>x.classList.remove('pending','current'))
  write(play,'再看一遍')
 }
 choose('blank','yes',state=>{
  finish()
  write(play,'分步播放')
  const blank=state==='yes',path=['1','1',blank?'空白':'1','1','1','8','8']
  const groups=[]
  for(const token of path){
   const last=groups.at(-1)
   if(last&&last.token===token)last.size++
   else groups.push({token,size:1})
  }
  for(const id of ['raw','merged']){
   const strip=$(id)
   strip.replaceChildren()
   groups.forEach(({token,size},index)=>{
    for(let j=0;j<(id==='raw'?size:1);j++){
     const block=element('b',token==='空白'?'separator':token==='8'?'eight':index===0?'one':'two',token)
     if(id==='merged')block.style.gridColumn='span '+size
     strip.append(block)
    }
   })
  }
  write($('decoded'),groups.filter(g=>g.token!=='空白').map(g=>g.token).join(''))
  write($('order-note'),blank?'先把连续相同的标记合成一个，再去掉空白，两组 1 就各留下一个。如果先去掉空白，两组 1 就会连在一起，合并后只剩一个。':'再点「第 3 格是空白」，看看 118 是怎么保留下来的。')
  write($('ctc-note'),blank?'空白把两组 1 隔开。每组留下一个 1，最后读成 118。':'五个 1 连在一起，合并后只剩一个。小票没变，这次却读成了 18。')
 })
 function paint(now){
  const t=now-start
  if(t>=4700){finish();return}
  const slot=Math.floor(t/360)
  scan.hidden=slot>=7
  if(slot<7){
   const boundaries=[16,55,94,109,150,192,239,287]
   scan.style.left=boundaries[slot]/3+'%'
   scan.style.width=(boundaries[slot+1]-boundaries[slot])/3+'%'
  }
  all('#raw b').forEach((tile,i)=>{
   tile.classList.toggle('pending',i>slot)
   tile.classList.toggle('current',i===slot)
  })
  all('#stages>div').forEach((step,i)=>step.classList.toggle('pending',t<[0,2550,3670][i]))
  frame=requestAnimationFrame(paint)
 }
 play.onclick=()=>{
  if(frame){
   cancelAnimationFrame(frame)
   frame=0
   elapsed=performance.now()-start
   paused=true
   write(play,'继续')
   return
  }
  start=performance.now()-(paused?elapsed:0)
  paused=false
  $('stages').classList.add('playing')
  write(play,'暂停')
  paint(performance.now())
 }
 const adapt=()=>{finish();play.hidden=reduced.matches}
 adapt()
 write(play,'分步播放')
 reduced.addEventListener('change',adapt)
}

async function copyFrom(el,notice,success){
 const text=el.value??el.textContent
 try{
  await navigator.clipboard.writeText(text)
  write(notice,success)
 }catch{
  el.focus()
  if(el.select)el.select()
  else{
   const range=document.createRange(),selection=getSelection()
   range.selectNodeContents(el)
   selection.removeAllRanges()
   selection.addRange(range)
  }
  write(notice,'浏览器未允许自动复制。已选中文字，请手动复制。')
 }
}
startReading()

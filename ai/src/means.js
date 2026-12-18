'use strict'
// The grid and both lines of arithmetic come from the same row-major data.
function grayMeans(){
 const rows=[[0,255,0,255],[0,0,255,255]].map((values,index)=>{
  const sum=values.reduce((a,b)=>a+b,0),mean=sum/values.length
  const el=document.createElement('div')
  el.className='blockpair'
  const name=index?'横条':'竖条'
  el.innerHTML='<div class="quad" role="img" aria-label="'+name+'，从左到右逐行读，'+values.join('、')+'">'+
    values.map(v=>'<i class="'+(v?'white':'black')+'">'+v+'</i>').join('')+'</div>'+
   '<div class="block-math"><div>'+values.map(v=>'<span>'+v+'</span>').join(' + ')+' = '+sum+'</div>'+
    '<div>'+sum+' ÷ '+values.length+' = <strong>?</strong></div></div><div class="tile">?</div>'
  $('blockstage').append(el)
  return {el,mean,rounded:Math.round(mean),digits:el.querySelectorAll('.quad i'),terms:el.querySelectorAll('.block-math span')}
 })
 let done=false
 function mark(index){
  for(const row of rows)for(const group of [row.digits,row.terms]){
   group.forEach((e,i)=>e.classList.toggle('adding',i===index))
  }
 }
 function display(v){
  mark(-1)
  $('blockstage').classList.toggle('merged',v)
  for(const {el,mean,rounded} of rows){
   write(el.querySelector('strong'),v?mean:'?')
   const tile=el.querySelector('.tile')
   write(tile,v?rounded:'?')
   tile.style.backgroundColor=v?rgb([rounded,rounded,rounded]):''
  }
  $('take5').hidden=!v
  write($('blockmessage'),v?'这里用整数记灰度，127.5 四舍五入就是 128。':'')
 }
 $('merge').onclick=()=>{
  done=!done
  stop('merge')
  aria($('merge'),'expanded',done)
  write($('merge'),done?'再试一次':'各合成一格')
  if(!done)display(false)
  else motion('merge',1220,t=>mark(Math.floor(4*t)),()=>display(true))
 }
}

function colorMeans(){
 // Use the same 4 × 4 block that contains the whisker in the opening zoom.
 const x=whisker.x-whisker.x%4,y=whisker.y-whisker.y%4
 const colors=Array.from({length:16},(_,i)=>sample({x:x+i%4,y:y+Math.floor(i/4)}))
 const channels=['红','绿','蓝']
 const sums=channels.map((_,k)=>colors.reduce((n,c)=>n+c[k],0))
 const mean=sums.map(n=>Math.round(n/colors.length))
 const crop=ctx('fur-crop')
 crop.imageSmoothingEnabled=false
 crop.drawImage(source,x-48,y-16,100,36,0,0,800,288)
 crop.strokeStyle='#231912';crop.lineWidth=10;crop.strokeRect(381,125,38,38)
 crop.strokeStyle='#ffdc61';crop.lineWidth=6;crop.strokeRect(381,125,38,38)
 const square=$('average'),panel=$('color-mean'),grid=$('sixteen')
 square.style.backgroundColor=rgb(mean)
 const tabs=channels.map((name,i)=>{
  const tab=document.createElement('button')
  tab.innerHTML='<i></i>'+name+' '+mean[i]
  aria(tab,'label',name+'色平均值 '+mean[i]+'，查看计算')
  tab.onclick=()=>select(i)
  $('mean-channels').append(tab)
  return tab
 })
 let channel=0,selected=-1,step=-1
 const cells=colors.map((v,i)=>{
  const cell=document.createElement('button')
  cell.style.backgroundColor=rgb(v)
  cell.style.color=grayOf(v)>126?'#1b1410':'#fff'
  cell.onclick=()=>{reset();selected=selected===i?-1:i;compareCell()}
  cell.onkeydown=e=>{
   const d={ArrowRight:1,ArrowLeft:-1,ArrowDown:4,ArrowUp:-4}[e.key]
   if(!d)return
   e.preventDefault()
   const next=cells[clamp(i+d,0,15)]
   next.focus();if(next!==cell)next.click()
  }
  grid.append(cell)
  return cell
 })
 function compareCell(){
  cells.forEach((cell,i)=>aria(cell,'pressed',i===selected))
  const label=$('pick-compare')
  if(selected<0){write(label,'点一格，和平均色比一比。');return}
  const swatch=v=>{
   const i=document.createElement('i')
   i.style.backgroundColor=rgb(v)
   return i
  }
  const v=colors[selected]
  label.replaceChildren('只取这格 ',swatch(v),' '+v[channel]+'　平均 ',swatch(mean),' '+mean[channel])
 }
 function formula(){
  write($('sum-name'),channels[channel]+'色总和')
  write($('mean-sum'),sums[channel])
  write($('rounded'),mean[channel])
  write($('avg-label'),channels[channel]+'色平均值')
  write($('avg-value'),mean[channel])
  aria(square,'label','平均色 RGB '+mean.join('、')+'，当前显示'+channels[channel]+'色数值 '+mean[channel])
 }
 function select(k){
  channel=k
  tabs.forEach((b,i)=>aria(b,'pressed',i===k))
  cells.forEach((cell,i)=>{
   write(cell,colors[i][channel])
   aria(cell,'label','第 '+(Math.floor(i/4)+1)+' 行第 '+(i%4+1)+' 列，'+channels[k]+'色数值 '+colors[i][k])
  })
  reset()
 }
 function reset(){
  stop('color-merge')
  step=-1
  clearCopies()
  cells.forEach(b=>b.classList.remove('summing'))
  write($('mean-again'),'看合并')
  formula();compareCell()
 }
 function clearCopies(){
  panel.querySelectorAll('.mean-copy').forEach(el=>el.remove())
  panel.classList.remove('calculating')
 }
 function highlight(row){
  if(step===row)return
  step=row
  panel.classList.add('calculating')
  cells.forEach((b,i)=>b.classList.toggle('summing',Math.floor(i/4)===row))
  const v=colors.slice(row*4,row*4+4).map(c=>c[channel])
  const rowTotal=v.reduce((n,a)=>n+a,0)
  const running=colors.slice(0,(row+1)*4).reduce((s,c)=>s+c[channel],0)
  write($('pick-compare'),'已加 '+(row+1)*4+' 格，合计 '+running)
  write($('sum-name'),'第 '+(row+1)+' 行')
  write($('mean-sum'),v.join(' + ')+' = '+rowTotal)
 }
 // The moving tiles are a visual explanation only. The result above is rounded
 // once, from all 16 original channel values, without rounding the rows first.
 function collect(){
  const target=square.getBoundingClientRect()
  const box=panel.getBoundingClientRect()
  const start=cells.map(el=>el.getBoundingClientRect())
  cells.forEach((cell,i)=>{
   const r=start[i],end=target.width/4
   const copy=document.createElement('i')
   copy.className='mean-copy'
   const a=r.x-box.x,b=r.y-box.y
   copy.style.cssText='left:'+a+'px;top:'+b+'px;width:'+r.width+'px;height:'+r.height+'px;background:'+rgb(colors[i])
   panel.append(copy)
   const transform='translate('+(target.x-r.x+end*(i%4))+'px,'+(target.y-r.y+end*Math.floor(i/4))+'px) scale('+end/r.width+','+end/r.height+')'
   copy.animate([{transform:'none'},{transform,background:rgb(colors[i]),offset:.62},{transform,background:rgb(mean)}],{duration:930,easing:'ease-in-out',fill:'forwards'})
  })
 }
 function finish(){
  reset()
  write($('pick-compare'),'总和除以 16，再四舍五入。')
 }
 $('mean-again').onclick=()=>{
  if(step>=0){
   if(!reduced.matches)finish()
   else if(step===3)finish()
   else highlight(step+1)
   return
  }
  selected=-1
  compareCell()
  highlight(0)
  if(reduced.matches){write($('mean-again'),'下一步');return}
  write($('mean-again'),'看结果')
  const start=performance.now()
  function run(now){
   const row=Math.max(0,Math.floor((now-start)/880))
   if(row<4){
    highlight(row)
    timers.set('color-merge',{frame:requestAnimationFrame(run)})
   }else{
    collect()
    motion('color-merge',970,()=>{},finish)
   }
  }
  timers.set('color-merge',{frame:requestAnimationFrame(run)})
 }
 reduced.addEventListener?.('change',()=>{if(step>=0)finish()})
 window.addEventListener('resize',()=>{if(panel.querySelector('.mean-copy'))finish()})
 select(0)
}

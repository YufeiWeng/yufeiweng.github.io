function lesson(){
 const {maps,original,scores,starts}=records.gradcam
 const names=['埃及猫','虎斑猫','斑猫']
 const colors=[[21,32,70],[25,85,139],[19,136,128],[240,128,61],[255,231,115]]
 const tile=element('canvas')
 tile.width=tile.height=13
 function photo(id){
  return drawScene($(id),pics['cnn-input'])
 }
 function peak(map){
  // Values in the exported heat grid are rounded for display.
  return map.peak
 }
 function grid(c,values,opacity,smooth,highlight){
  const pixels=tile.getContext('2d'),w=c.canvas.width,n=w/13
  values.forEach((v,i)=>{
   const t=v/25,a=Math.min(3,Math.floor(t))
   pixels.fillStyle=rgb(colors[a].map((s,j)=>Math.round(s+(colors[a+1][j]-s)*(t-a))))
   pixels.fillRect(i%13,Math.floor(i/13),1,1)
  })
  c.save()
  c.globalAlpha=opacity
  c.imageSmoothingEnabled=smooth
  c.drawImage(tile,0,0,w,w)
  c.restore()
  if(highlight==null)return
  const x=highlight%13*n,y=Math.floor(highlight/13)*n
  c.strokeStyle='#182321';c.lineWidth=7;c.strokeRect(x+4,y+4,n-8,n-8)
  c.strokeStyle='#ffe987';c.lineWidth=4;c.strokeRect(x+4,y+4,n-8,n-8)
 }
 function blank(){
  const c=photo('guess-map')
  c.save();c.setLineDash([9,7]);c.strokeStyle='white';c.shadowColor='black';c.shadowBlur=4;c.lineWidth=2
  for(const y of [149,299]){c.beginPath();c.moveTo(0,y);c.lineTo(448,y);c.stroke()}
  c.restore()
 }
 const initial=maps[0],hot=peak(initial)
 function blend(amount){
  const c=photo('guess-map')
  grid(c,initial.heat,amount/100,true,hot)
  write($('mix-val'),amount+'%')
 }
 const change=rangeControl('mix',blend)
 blank()
 prediction('spot',answer=>{
  change(72)
  write($('spot-note'),(answer==='2'?'猜中了。':'亮点比你猜的更靠下。')+'金框在下段。把叠加浓度调低，看看它落在哪里。')
  aria($('guess-map'),'label','最亮的一格在下段偏右，眼睛附近也有亮区')
 },()=>{blank();aria($('guess-map'),'label','用虚线把 Chelsea 的照片分成三段')})
 choose('smooth','off',key=>{
  const c=photo('coarse')
  grid(c,initial.heat,.77,key==='on',hot)
  aria($('coarse'),'label','热力图，峰值在第 13 行第 10 列')
  write($('grid-note'),key==='on'?'色块之间补了过渡色，原来的 169 个数没变。':'每个色块对应一个数。金框标出第 13 行第 10 列。')
 })
 choose('category',0,key=>{
  const map=maps[key],i=peak(map)
  grid(photo('combined'),map.heat,.8,true,i)
  aria($('combined'),'label',names[key]+'的热力图，最亮的是第 '+(i%13+1)+' 列最下方')
  $('units').replaceChildren(...map.channels.map(channel=>{
   const card=element('div'),thumb=element('canvas')
   thumb.width=thumb.height=130
   grid(thumb.getContext('2d'),channel.grid,1,false)
   card.append(thumb,'第 '+channel.number+' 张')
   return card
  }))
  write($('target-note'),'「'+names[key]+'」最亮的一格在最下面一行的第 '+(i%13+1)+' 列。'+(key==='0'?'试试切到「虎斑猫」。':'和「埃及猫」相比，前两张小图相同，第三张不同。'))
 })
 const impact=figures('impact',[['原图'],['遮挡后'],['变化','warn']])
 const seen=new Set()
 let index=47
 function cover(j){
  index=j
  const y=Math.floor(j/7),x=j%7,c=photo('occlude')
  const dx=starts[x]*2,dy=starts[y]*2
  c.fillStyle='#808080';c.fillRect(dx,dy,96,96)
  c.strokeStyle='#ffe778';c.lineWidth=3;c.strokeRect(dx+1.5,dy+1.5,93,93)
  const delta=Math.round(1000*(scores[j]-original))/1000
  impact(original.toFixed(3),scores[j].toFixed(3),(delta>0?'+':'')+delta.toFixed(3))
  press('patch',String(j))
  aria(c.canvas,'label','灰块在第 '+(y+1)+' 行第 '+(x+1)+' 列，方向键可移动')
  write($('mask-note'),'灰块位置 · 第 '+(y+1)+' 行 · 第 '+(x+1)+' 列。得分'+(delta>0?'上升 ':'下降 ')+Math.abs(delta).toFixed(3)+'。')
  seen.add(j)
  $('mask-take').hidden=!(seen.has(47)&&seen.has(37))
 }
 const img=$('occlude')
 img.tabIndex=0
 function move(e){
  const [x,y]=at(e,img).map(v=>clamp(Math.round((v*224-24)*6/176),0,6))
  cover(7*y+x)
 }
 img.onpointerdown=e=>{img.setPointerCapture(e.pointerId);move(e)}
 img.onpointermove=e=>{if(img.hasPointerCapture(e.pointerId))move(e)}
 img.onkeydown=e=>{
  const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
  const step=directions[e.key]
  if(!step)return
  e.preventDefault()
  cover(7*clamp(Math.floor(index/7)+step[1],0,6)+clamp(index%7+step[0],0,6))
 }
 connect('patch',n=>cover(+n))
 cover(47)
}
startReading()

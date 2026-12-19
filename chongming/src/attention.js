function lesson(){
 const {tokens,rows,top}=records.attention,atIt=tokens.indexOf('它')
 const words=tokens.slice(0,atIt+1)
 // A single row of the attention matrix. Link width encodes the contribution weight.
 function diagram(id,labels){
  const container=$(id),cards=element('div','nodes'),pathArea=document.createElementNS('http://www.w3.org/2000/svg','svg')
  pathArea.setAttribute('viewBox','0 0 700 138')
  aria(pathArea,'hidden',true)
  const items=labels.map((v,i)=>{
   const node=element('span','node',v),n=element('b')
   node.append(n);cards.append(node)
   const line=document.createElementNS(pathArea.namespaceURI,'path')
   const x=700*(i+.5)/labels.length
   line.setAttribute('d','M'+x+' 0 C'+x+' 75 350 70 350 139')
   pathArea.append(line)
   return {n,line,node}
  })
  const dest=element('div','dest')
  container.append(cards,pathArea,dest)
  return (arr,word,animate=false)=>{
   const max=Math.max(...arr)
   items.forEach(({n,line,node},i)=>{
    const v=arr[i]
    write(n,(v>0&&v<.05?'<0.1':Number(v.toFixed(1)))+'%')
    const high=v===max
    node.classList.toggle('high',high)
    line.style.stroke=high?'var(--red)':'var(--jade)'
    line.style.strokeWidth=v===0?0:1+v*.32
    if(animate&&!reduced.matches)line.animate([{strokeDasharray:'0 550'},{strokeDasharray:'550 0'}],{duration:450})
   })
   write(dest,word)
  }
 }
 const first=diagram('thread-view',words)
 first(rows[1][5][atIt],'它')
 connect('refer',s=>{
  press('refer',s)
  write($('refer-note'),s==='0'?'这里的「它」通常指小猫。前半句说小猫趴在窗台上，后半句接着说它在晒太阳。':'窗台也能晒到太阳，但「趴在」的主角是小猫。这里的「它」通常指小猫。')
 })
 $('show-wires').onclick=()=>{
  const open=$('threads').hidden
  $('threads').hidden=!open
  aria($('show-wires'),'expanded',open)
  write($('show-wires'),open?'收起连线':'看模型的连线')
  if(open)first(rows[1][5][atIt],'它',true)
 }
 const move=rangeControl('cursor',n=>{
  $('past').replaceChildren(...tokens.map((t,i)=>element('span','token'+(i===n-1?' active':i>=n?' blocked':''),i>=n?'？':t)))
  write($('cursor-label'),n+' 块')
  press('place',String(n))
  write($('mask-note'),'读到「'+tokens[n-1]+'」，能用前 '+n+' 块（包括自己）。'+(n<tokens.length?'后面还挡着 '+(tokens.length-n)+' 块。':'已经读完整句话了。'))
 })
 connect('place',v=>move(+v))
 const blend=diagram('blend-lines',['20','80'])
 rangeControl('fraction',r=>{
  const sum=20+.6*r
  blend([100-r,r],sum)
  write($('fraction-label'),r+'%')
  write($('sum'),'20 × '+(100-r)+'% ＋ 80 × '+r+'% = '+sum)
  write($('sum-note'),r===50?'两边各占一半，结果正好在中间。':r===0||r===100?'一边占了全部权重，结果就等于它送来的数。':r<50?'左边权重大，结果更靠近 20。':'右边权重大，结果更靠近 80。')
 })
 const heads=diagram('heads-view',words)
 function showHeads(l,h,animate=false){
  const row=rows[l-1][h-1][atIt],max=Math.max(...row),winners=words.filter((_,i)=>row[i]===max)
  progress($('layer'),l);progress($('head'),h)
  write($('layer-n'),l+' / 24');write($('head-n'),h+' / 14')
  press('head',l===2?String(h):'')
  heads(row,'它',animate)
  const names=winners.map(s=>s==='，'?'逗号':'「'+s+'」')
  const labels=names.length===1?names[0]:names.slice(0,-1).join('、')+'和'+names[names.length-1]
  write($('head-note'),'第 '+l+' 层第 '+h+' 个头，'+labels+'的权重'+(winners.length>1?'并列':'')+'最高'+(winners.length>1?'，各占 ':'，占 ')+max.toFixed(1)+'%。')
 }
 connect('head',v=>showHeads(2,+v,true))
 $('head').oninput=$('layer').oninput=()=>showHeads(+$('layer').value,+$('head').value)
 showHeads(2,6)
 const layers=rows.map((_,i)=>element('span','',i+1))
 $('layers').append(...layers)
 function paint(amount){
  layers.forEach((el,i)=>el.classList.toggle('lit',i<amount))
 }
 function finish(){
  stop('pass');paint(24)
  write($('next-word'),top[0][0])
  $('result').replaceChildren()
  top.forEach(([w,v],i)=>rowMeter($('result'),w,v.toFixed(1)+'%',v).classList.toggle('hot',!i))
  write($('stack-note'),'这里只列出预测概率最高的四个词元。「'+top[0][0]+'」排第一。原句接的是「在」，同一个开头可以有不同的下文。把选出的词元接到句末，再重复这一步，就能继续往下写。')
  write($('run-layers'),'再走一遍')
 }
 $('run-layers').onclick=()=>{
  $('result').replaceChildren();write($('next-word'),'……')
  write($('stack-note'),'每过一层，模型都会更新各个位置的那串数字。')
  motion('pass',2100,t=>paint(Math.ceil(t*24)),finish)
 }
 $('jump').onclick=finish
}
startReading()

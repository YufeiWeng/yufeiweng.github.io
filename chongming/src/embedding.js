function lesson(){
 const {words,ids,vectors,contexts}=records.embedding
 function score(i,j){
  const a=vectors[i],b=vectors[j]
  return a.reduce((s,x,k)=>s+x*b[k],0)/Math.hypot(...a)/Math.hypot(...b)
 }
 for(const i of [2,0,1]){
  const card=element('div','',words[i]);card.append(element('small','',ids[i]));$('pets').append(card)
 }
 connect('guess',key=>{
  press('guess',key)
  write($('answer'),(key==='1'?'猜对了。':'编号更近的是「鸟」。')+'比整串数，「狗」更像「猫」。猫和狗的相似度是 '+score(0,1).toFixed(3)+'，猫和鸟是 '+score(0,2).toFixed(3)+'。')
 })
 const scale=rows=>Math.max(...rows.flat().map(Math.abs))
 const fixed=scale(vectors.slice(0,3))
 function weave(canvas,row,limit,mark){
  const c=canvas.getContext('2d'),w=canvas.width/32,h=canvas.height/(row.length/32)
  c.clearRect(0,0,canvas.width,canvas.height)
  row.forEach((v,i)=>{
   const x=(i%32)*w,y=Math.floor(i/32)*h
   c.fillStyle=v<0?'#ce6042':'#137565'
   c.globalAlpha=Math.sqrt(Math.abs(v)/limit)
   c.fillRect(x+1,y+1,w-2,h-2);c.globalAlpha=1
   if(i===mark){
    c.strokeStyle='#232021';c.lineWidth=6;c.strokeRect(x+3,y+3,w-6,h-6)
    c.strokeStyle='#ffe16b';c.lineWidth=3;c.strokeRect(x+3,y+3,w-6,h-6)
   }
  })
 }
 let word=0
 const locate=rangeControl('position',n=>{
  write($('pos'),n);write($('row-id'),'编号 '+ids[word]+' · 896 个数')
  weave($('weave'),vectors[word],fixed,n-1)
  write($('cell'),'「'+words[word]+'」的第 '+n+' 个数约为 '+vectors[word][n-1].toFixed(6)+'。')
 })
 choose('word',0,k=>{word=+k;locate(+$('position').value)})
 $('weave').onclick=e=>{
  const [x,y]=at(e,$('weave'))
  locate(1+Math.min(27,Math.floor(y*28))*32+Math.min(31,Math.floor(x*32)))
 }
 choose('group',0,k=>{
  const i=+k,items={0:[2,3,1],4:[6,5,0],7:[6,8,3]}[i]
  const top=items.reduce((x,y)=>score(i,x)>score(i,y)?x:y)
  $('scores').replaceChildren()
  for(const j of items){
   const n=score(i,j)
   const row=rowMeter($('scores'),words[i]+' 和 '+words[j],n.toFixed(3),n*100)
   row.classList.toggle('hot',j===top)
  }
  write($('best'),'这三个候选里，和「'+words[i]+'」相似度最高的是「'+words[top]+'」。'+(i===7?'杯子常和茶一起出现。':i===4?'门和窗都能打开，也常一起说。':'猫和狗都常被人当作宠物。'))
 })
 function pair(id,data){
  const strips=data.text.map((text,i)=>{
   const box=element('div','context'),c=element('canvas')
   if(id==='pronoun'){
    box.append('这只',element('em','',text[2]),text.slice(3,-1))
   }else box.append(text.slice(0,-1))
   box.append(element('b','',text.slice(-1)),c)
   c.width=768;c.height=56;aria(c,'hidden',true)
   $(id+'-rows').append(box)
   return c
  })
  return (layer,mark)=>{
   const rows=data.samples[layer]
   strips.forEach((c,j)=>weave(c,rows[j],scale(rows),mark))
  }
 }
 const flower=pair('flower',contexts[0]),it=pair('pronoun',contexts[1])
 const depth=rangeControl('depth',n=>{
  press('depth',String(n));flower(n)
  write($('depth-label'),n?'第 '+n+' 层':'刚查表')
  write($('flower-note'),n?'两个「花」的相似度是 '+contexts[0].similarity[n].toFixed(3)+'。前面读到的内容不同，现在两串数也不同了。':'两个「花」的编号都是 '+ids[8]+'，896 个数一模一样，相似度为 1。')
 })
 connect('depth',k=>depth(+k))
 const [upper,lower]=contexts[1].samples[1],diff=upper.map((v,j)=>Math.abs(v-lower[j]))
 const m=diff.indexOf(Math.max(...diff))
 choose('stage',0,k=>{
  const n=+k,[a,b]=contexts[1].samples[n]
  it(n,n?m:undefined)
  write($('trace'),'「它」的第 '+(m+1)+' 个数\n上句 '+a[m].toFixed(6)+'　下句 '+b[m].toFixed(6))
  write($('it-note'),n?'在前 32 个数里，黄框标出的这一对相差最大。两串数仍然很像，但已经有了差别。':'上下两排各显示前 32 个数。刚查表时，两个「它」的 896 个数全部相同。')
 })
}
startReading()

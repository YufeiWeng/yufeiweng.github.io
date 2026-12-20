// Nearest class mean. Inputs are RGB samples only. Captions and class names never enter the pixel buffers.
const frames=new Map(),cols=72,rows=48
function sampleFrame(species,version,place){
 const key=[species,version,place].join('/')
 if(!frames.has(key)){
  const art=picture(species,version,place)
  const tile=document.createElement('canvas')
  tile.width=cols;tile.height=rows
  const c=tile.getContext('2d')
  c.imageSmoothingQuality='high'
  c.drawImage(art,0,0,cols,rows)
  const pixels=c.getImageData(0,0,cols,rows).data
  frames.set(key,{art,pixels})
 }
 return frames.get(key)
}
const pairs=[0,1,2,3]
const dataset=mask=>[0,1].map(label=>pairs.map(i=>sampleFrame(label,i,label^((mask>>i)&1))))
function train(groups){
 return groups.map(images=>{
  const avg=new Float32Array(4*cols*rows)
  for(const {pixels} of images)for(let i=0;i<avg.length;i++)avg[i]+=pixels[i]/images.length
  return avg
 })
}
function predict(model,example){
 const distances=model.map(mean=>{
  let sum=0
  for(let i=0;i<mean.length;i++)if(i%4!==3)sum+=(example.pixels[i]-mean[i])**2
  return Math.sqrt(sum/(3*cols*rows))
 })
 const choice=distances[0]===distances[1]?-1:Number(distances[1]<distances[0])
 return {choice,distances}
}
const exams=[0,1].map(swapped=>pairs.map(i=>{
 const label=i%2
 return {label,frame:sampleFrame(label,4+(i>>1),label^swapped)}
}))
const general=[0,1].map(label=>({label,frame:sampleFrame(label,6+label,2)}))
const countRight=(model,test)=>test.reduce((n,t)=>n+Number(predict(model,t.frame).choice===t.label),0)

function lesson(){
 const animals=['猫','兔子'],answer=k=>animals[k]||'一样近'
 const scenes=['沙发上','草地上','窗台上']
 const original=dataset(0),first=train(original)
 const paint=(canvas,img,alt)=>{
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
  aria(canvas,'label',alt)
 }
 function canvas(img,alt){
  const c=element('canvas')
  c.width=360;c.height=240;c.setAttribute('role','img')
  paint(c,img,alt);return c
 }
 function meanImage(values){
  const c=element('canvas')
  c.width=cols;c.height=rows
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(values),cols,rows),0,0)
  return c
 }
 function showMeans(id,model,labels){
  $(id).replaceChildren(...model.map((m,i)=>{
   const fig=element('figure'),name=animals[i]+'的平均图'
   const cap=element('figcaption','',name)
   if(labels)cap.append(element('strong','',labels[i]))
   fig.append(canvas(meanImage(m),name),cap)
   return fig
  }))
 }
 const hero=$('hero')
 let active=0
 function probe(k){
  const {distances,choice}=predict(first,exams[k][0].frame)
  press('probe',String(k))
  paint($('query'),exams[k][0].frame.art,'待判断的图，'+scenes[k]+'的橘猫')
  showMeans('original-means',first,distances.map(d=>'差值 '+d.toFixed(1)))
  const line=k===0?'橘猫坐在沙发上，整张图更接近猫的平均图。':'猫没变。大片草地让整张图更接近兔子的平均图。'
  write($('why'),choice===k?line:'这张图的结果是「'+answer(choice)+'」。')
 }
 function scene(k){
  press('scene',String(k))
  const ex=exams[k][0],{choice}=predict(first,ex.frame)
  const previous=exams[active][0].frame.art
  paint(hero,ex.frame.art,scenes[k]+'的橘猫')
  if(active!==k)motion('scene',300,t=>{
   const c=hero.getContext('2d')
   c.drawImage(previous,0,0);c.globalAlpha=t;c.drawImage(ex.frame.art,0,0);c.globalAlpha=1
  })
  active=k
  write($('reply'),answer(choice))
  write($('match'),choice===0?'答对了':'猜错了')
  $('match').classList.toggle('miss',choice!==0)
  write($('hero-note'),choice===0?'试试只换背景，保留同一只猫。':'同一只橘猫，怎么就被认成兔子了？去看看训练图。')
  probe(k)
 }
 connect('scene',k=>scene(+k));connect('probe',k=>probe(+k));scene(0)
 function cover(hidden){
  aria($('cover'),'pressed',hidden)
  for(const label of [0,1]){
   const board=$(label?'rabbit-train':'cat-train')
   board.replaceChildren(...original[label].map((frame,i)=>{
    const art=hidden?sampleFrame(null,0,label).art:frame.art
    return canvas(art,scenes[label]+(hidden?'，动物已隐藏':'的'+animals[label]+'，第 '+(i+1)+' 张'))
   }))
  }
  write($('cover'),hidden?'让动物回来':'藏起动物')
  write($('cover-note'),hidden?'见到沙发猜猫，见到草地猜兔子。只靠这条规则，8 张训练图就能全猜对。':'这批训练图里，背景和标签有什么关系？')
 }
 $('cover').onclick=()=>cover($('cover').getAttribute('aria-pressed')!=='true');cover(false)
 function renderExams(id,model,test){
  $(id).replaceChildren(...exams[test].map(({label,frame})=>{
   const fig=element('figure'),out=predict(model,frame).choice
   const caption=element('figcaption',out===label?'correct':'wrong',(out===label?'✓ ':'× ')+answer(out))
   aria(caption,'label','模型选'+answer(out)+(out===label?'，正确':'，错误'))
   fig.append(canvas(frame.art,scenes[label^test]+'的'+animals[label]),caption)
   return fig
  }))
 }
 function tally(model,t){return '答对 '+countRight(model,exams[t])+' / 4'}
 for(const t of [0,1]){
  const key=t?'swap':'old'
  renderExams(key+'-test',first,t)
  write($(key+'-score'),tally(first,t))
 }
 function revealRows(open){
  $('second-row').hidden=!open
  aria($('exchange'),'expanded',open)
  write($('exchange'),open?'收起第二组':'互换背景，再考一次')
  write($('exam-note'),open?'图下是模型的选择。两排动物一一对应，只有背景变了。':'图下是模型的选择。它在这组新图上拿了满分。')
 }
 $('exchange').onclick=()=>revealRows($('second-row').hidden);revealRows(false)
 const buttons=pairs.map(i=>{
  const b=element('button','swap')
  b.dataset.pair=i
  b.onclick=()=>retrain(mask^(1<<i))
  $('training').append(b)
  return b
 })
 let mask=0,trained=first,seen=false
 function retrain(next){
  const old=mask
  mask=next
  const batch=dataset(mask)
  trained=train(batch)
  press('mix',String(mask))
  buttons.forEach((b,i)=>{
   const flip=mask>>i&1
   aria(b,'pressed',Boolean(flip))
   aria(b,'label','第 '+(i+1)+' 对，猫在'+scenes[flip]+'，兔子在'+scenes[1-flip]+'，点按对调背景')
   if(b.firstChild&&(old>>i&1)===flip)return
   b.replaceChildren(canvas(batch[0][i].art,scenes[flip]+'的猫'),element('span','',flip?'↕ 已换':'↕ 对调'),canvas(batch[1][i].art,scenes[1-flip]+'的兔子'))
  })
  const n=pairs.filter(i=>mask>>i&1).length
  write($('swaps'),'已对调 '+n+' / 4 对')
  showMeans('new-means',trained)
  for(const t of [0,1]){
   renderExams(t?'current-b':'current-a',trained,t)
   write($(t?'right-b':'right-a'),tally(trained,t))
  }
  const feedback=[
   '猫都在沙发上，兔子都在草地上。试试把四对的背景全部对调。',
   '目前有一对换了背景。仍有三只猫在沙发上，三只兔子在草地上。',
   '猫图里一半是沙发，一半是草地。兔子图也一样。两张平均图的背景很接近，动物本身的差别就更能影响结果。',
   '目前有三对换了背景。多数猫在草地上，多数兔子在沙发上。',
   '背景和标签仍然一一对应，只是反了过来。试试各换一半。'
  ]
  write($('result'),feedback[n])
  revealLast(seen)
 }
 connect('mix',v=>retrain(+v))
 function mark(id,model){
  $(id).replaceChildren(...general.map(({frame,label})=>{
   const choice=predict(model,frame).choice
   const tag=element('b',choice===label?'correct':'wrong',(choice===label?'✓ ':'× ')+answer(choice))
   aria(tag,'label',(label?'右图':'左图')+'选'+answer(choice)+(choice===label?'，正确':'，错误'))
   return tag
  }))
 }
 function revealLast(open){
  seen=open
  const n=pairs.filter(i=>mask>>i&1).length
  const current=n===0?'原样':n===2?'各换一半':n===4?'全部对调':'对调 '+n+' 对'
  $('last-result').hidden=!open
  aria($('reveal'),'expanded',open)
  write($('reveal'),open?'收起结果':'看两个模型怎么选')
  mark('before',first);mark('after',trained)
  write($('current-label'),'第 04 节 · '+current)
  write($('last-note'),!open?'第 04 节的选择是「'+current+'」。':
   (n===0?'你保留了原来的训练图，两行结果相同。':('你训练的模型答对 '+countRight(trained,general)+' / 2。'))+'两张插画说明不了它在真实照片上的表现。')
 }
 $('windows').replaceChildren(...general.map(({frame,label})=>canvas(frame.art,'窗台上的'+animals[label])))
 $('reveal').onclick=()=>revealLast(!seen)
 retrain(0)
}
startReading()

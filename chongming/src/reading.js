// The page contains fixed observations, not model weights. Controls work offline.
const records=/*records*/{}
function choose(key,initial,show){
 const select=v=>{press(key,String(v));show(String(v))}
 connect(key,select);select(initial)
 return select
}
function rangeControl(id,fn){
 const el=$(id)
 const set=v=>{progress(el,v);fn(Number(v))}
 el.oninput=()=>set(el.value)
 set(el.value)
 return set
}
function element(tag,cls,txt){
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(txt!=null)write(el,txt)
 return el
}
function rowMeter(parent,label,value,pct){
 const row=element('div','meter'),track=element('div','track'),fill=element('i')
 fill.style.width=clamp(pct,0,100)+'%'
 track.append(fill);aria(track,'hidden',true)
 row.append(element('span','',label),track,element('b','',value))
 parent.append(row)
 return row
}
function drawScene(canvas,img){
 const c=canvas.getContext('2d')
 c.drawImage(img,0,0,canvas.width,canvas.height)
 return c
}
function sceneMarker(c,x,y,label,shade='#ffdf68'){
 c.save();c.font='bold 38px sans-serif';c.lineWidth=5;c.strokeStyle='#fffefa'
 c.beginPath();c.arc(x,y,33,0,Math.PI*2);c.fillStyle=shade;c.fill();c.stroke()
 c.fillStyle='#182622';c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y+2)
 c.restore()
}
async function startReading(){
 navigation()
 await Promise.all(Object.entries(media).map(async ([key,src])=>{
  const img=new Image()
  img.src=src;await img.decode();pics[key]=img
 }))
 lesson()
 function openSection(){
  const dest=$(location.hash.slice(1))
  if(dest===$('sources'))dest.open=true
  if(dest?.matches('section,details'))dest.scrollIntoView()
 }
 all('a[href="#sources"]').forEach(a=>a.onclick=()=>{$('sources').open=true})
 addEventListener('hashchange',openSection);openSection()
 document.body.dataset.ready='1'
}

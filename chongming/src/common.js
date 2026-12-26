'use strict'
const $=id=>document.getElementById(id)
const all=sel=>[...document.querySelectorAll(sel)]
const ctx=id=>$(id).getContext('2d')
const clamp=(value,lo,hi)=>Math.min(hi,Math.max(lo,value))
const ease=x=>x*x*(3-2*x)
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
const media=/*samples*/{}
const pics={}
const W=448,H=288,whisker={x:102,y:227}
const aria=(e,name,v)=>e.setAttribute('aria-'+name,String(v))
const write=(e,v)=>{if(e.textContent!==String(v))e.textContent=String(v)}
const press=(k,v)=>all('[data-'+k+']').forEach(b=>aria(b,'pressed',b.dataset[k]===v))
const connect=(k,fn)=>all('[data-'+k+']').forEach(b=>b.onclick=()=>fn(b.dataset[k]))
const rgb=v=>'rgb('+v.join(',')+')'
const grayOf=([r,g,b])=>Math.round(.299*r+.587*g+.114*b)
let source,pixels,selection={...whisker}
const sample=({x,y})=>Array.from(pixels.subarray((y*W+x)*4,(y*W+x)*4+3))
function progress(e,v=e.value){
 if(Number(e.value)!==v)e.value=v
 const pct=(Number(e.value)-Number(e.min))/(Number(e.max)-Number(e.min))
 e.style.setProperty('--pos',pct*100+'%')
}
function at(e,el){
 const r=el.getBoundingClientRect()
 return [clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1)]
}
const timers=new Map()
function stop(id){
 const timer=timers.get(id)
 if(timer)cancelAnimationFrame(timer.frame)
 timers.delete(id)
}
function motion(id,ms,paint,after){
 stop(id)
 if(reduced.matches){paint(1);after?.();return}
 const timer={start:performance.now()}
 timers.set(id,timer)
 function run(t){
   const a=clamp((t-timer.start)/ms,0,1)
   paint(ease(a))
   if(a<1)timer.frame=requestAnimationFrame(run)
   else{timers.delete(id);after?.()}
 }
 timer.frame=requestAnimationFrame(run)
}
function navigation(){
 const dark=window.matchMedia('(prefers-color-scheme: dark)')
 const useTheme=v=>{
   document.documentElement.dataset.theme=v
   aria($('theme'),'label',v==='dark'?'切换到浅色':'切换到深色')
 }
 const themeKey='chongming:theme'
 function restoreTheme(){
  let saved
  try{saved=localStorage.getItem(themeKey)}catch{}
  useTheme(saved==='light'||saved==='dark'?saved:dark.matches?'dark':'light')
 }
 restoreTheme()
 addEventListener('pageshow',e=>{if(e.persisted)restoreTheme()})
 addEventListener('storage',e=>{if(e.key===themeKey)restoreTheme()})
 $('theme').onclick=()=>{
  const next=document.documentElement.dataset.theme==='dark'?'light':'dark'
  useTheme(next)
  try{localStorage.setItem(themeKey,next)}catch{}
 }
 const toc=$('toc'),toggle=$('contents'),book=$('book'),items=all('#toc a[href^="#"]'),chapter=$('location').textContent
 const sections=toc.querySelector('.toc-sections')
 const wide=matchMedia('(min-width: 1200px)')
 const readingKey='chongming:reading',page=$('reading-map').dataset.page
 let positionToSave='',saveTimer,reading
 function savePosition(){
  clearTimeout(saveTimer)
  if(!positionToSave)return
  try{localStorage.setItem(readingKey,positionToSave)}catch{}
  positionToSave=''
 }
 function remember(link,now){
  reading=link
  clearTimeout(saveTimer)
  positionToSave=page+link.hash
  if(now)savePosition()
  else saveTimer=setTimeout(savePosition,700)
 }
 addEventListener('pagehide',savePosition)
 document.querySelector('main').addEventListener('click',e=>{
  if(e.isTrusted)remember(toc.querySelector('[aria-current]'),true)
 })
 function showResume(current){
  let saved
  try{saved=localStorage.getItem(readingKey)}catch{return}
  if(!saved||saved===page+current.hash)return
  const [file,id]=saved.split('#')
  const entry=JSON.parse($('reading-map').textContent)[file]
  if(!Array.isArray(entry)||saved!==file+'#'+id)return
  const index=entry[1].findIndex(([key])=>key===id)
  if(index<0)return
  const link=$('resume-template').content.firstElementChild.cloneNode(true)
  link.href=saved
  write(link.querySelector('strong'),entry[0])
  write(link.querySelector('small'),String(index+1).padStart(2,'0')+'　'+entry[1][index][1])
  toc.querySelector('.book-heading').append(link)
 }
 function reveal(link){
  const top=toc.querySelector('.menu-title').offsetHeight
  if(link.offsetTop<toc.scrollTop+top)toc.scrollTop=link.offsetTop-top
  else if(link.offsetTop+link.offsetHeight>toc.scrollTop+toc.clientHeight)
   toc.scrollTop=link.offsetTop+link.offsetHeight-toc.clientHeight
 }
 function centerChapter(){
  const row=toc.querySelector('.current-chapter').getBoundingClientRect()
  const top=toc.querySelector('.book-heading').getBoundingClientRect().bottom
  toc.scrollTop+=(row.top+row.bottom-top-toc.getBoundingClientRect().bottom)/2
 }
 function menu(open,whole=false){
  const overlay=open&&!wide.matches
  // Reflowing the experiments beside the sidebar can move the current section.
  const current=toc.querySelector('[aria-current]'),section=$(current.hash.slice(1))
  const top=section.getBoundingClientRect().top
  document.documentElement.classList.toggle('toc-overlay',overlay)
  document.documentElement.classList.toggle('toc-docked',open&&wide.matches)
  all('main,footer').forEach(el=>el.inert=overlay)
  toc.hidden=!open
  sections.hidden=whole
  aria(book,'expanded',whole)
  aria(toggle,'expanded',open)
  aria(toggle,'label',open?'收起目录':'展开目录')
  $('resume')?.remove()
  if(whole){
   showResume(current)
   centerChapter()
  }
  else if(open)reveal(current)
  const shift=section.getBoundingClientRect().top-top
  if(shift)scrollBy(0,shift)
 }
 wide.addEventListener('change',()=>{if(!toc.hidden)menu(true,sections.hidden)})
 addEventListener('resize',()=>{if(sections.hidden)centerChapter()})
 toggle.onclick=()=>menu(toc.hidden)
 book.onclick=()=>{
  if(sections.hidden)return menu(false)
  menu(true,true)
  $('to-section').focus({preventScroll:true})
 }
 $('to-section').onclick=()=>{
  toc.scrollTop=0
  menu(true)
  toc.querySelector('[aria-current]').focus({preventScroll:true})
 }
 toc.onclick=e=>{
  const link=e.target.closest('a')
  if(!link)return
  if(items.includes(link))remember(link,true)
  menu(false)
 }
 function dismiss(e){
  if(!toc.hidden&&!wide.matches&&!toc.contains(e.target)&&!toggle.contains(e.target)&&!book.contains(e.target))menu(false)
 }
 document.addEventListener('click',dismiss)
 document.addEventListener('focusin',dismiss)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!toc.hidden){
   const opener=sections.hidden?book:toggle
   menu(false)
   opener.focus({preventScroll:true})
  }
 })
 let pending=false
 function update(){
  const length=document.documentElement.scrollHeight-innerHeight
  $('progress').style.transform='scaleX('+clamp(scrollY/Math.max(1,length),0,1)+')'
  let index=0
  items.forEach((a,i)=>{
   const section=$(a.hash.slice(1)),top=section.getBoundingClientRect().top
   // The pixel picker leaves the photo in view above its heading.
   if(top<Math.min(innerHeight*.32,240) || (a.hash===location.hash &&
      top<=parseFloat(getComputedStyle(section).scrollMarginTop)+parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)+1))index=i
  })
  // On a tall tablet the final section may never reach the top of the viewport.
  if(length>0&&scrollY>=length-1)index=items.length-1
  if(!items[index].hasAttribute('aria-current')){
   toc.querySelector('[aria-current]')?.removeAttribute('aria-current')
   aria(items[index],'current','location')
   if(!toc.hidden&&!sections.hidden)reveal(items[index])
  }
  // Wait for an anchor, a scroll or an interaction before replacing a previous bookmark.
  const direct=items[index].hash===location.hash
  if(items[index]!==reading&&(reading||index||direct||scrollY>120))remember(items[index],direct)
  const position=String(index+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0')
  write($('location'),chapter+'　'+position)
  write($('menu-count'),position)
  pending=false
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(update)}}
 addEventListener('scroll',queue,{passive:true})
 addEventListener('hashchange',queue)
 addEventListener('resize',queue,{passive:true})
 new ResizeObserver(queue).observe(document.body)
 update()
}
// Chapter 1's closing preview and chapter 2 use the same two comparisons.
function differenceMap(rgba,w,h,channel=-1){
 const gray=new Uint8Array(w*h),dx=new Uint8Array(w*h),dy=new Uint8Array(w*h),strength=new Uint8Array(w*h)
 for(let i=0;i<gray.length;i++){
  const j=i*4
  const v=gray[i]=channel<0?Math.round(.299*rgba[j]+.587*rgba[j+1]+.114*rgba[j+2]):rgba[j+channel]
  if(i%w)dx[i]=Math.abs(v-gray[i-1])
  if(i>=w)dy[i]=Math.abs(v-gray[i-w])
  strength[i]=Math.max(dx[i],dy[i])
 }
 return {gray,dx,dy,strength,w,h}
}
function renderInk(canvas,map,cut=7,blue=false){
 const c=canvas.getContext('2d'),out=c.createImageData(map.w,map.h)
 const paper=blue?[23,56,93]:[248,244,231],ink=blue?[248,243,223]:[32,36,32]
 for(let i=0;i<map.strength.length;i++){
  const shade=Math.min(1,Math.max(0,(map.strength[i]-cut+1)/32))
  for(let k=0;k<3;k++)out.data[4*i+k]=paper[k]+(ink[k]-paper[k])*shade
  out.data[4*i+3]=255
 }
 c.putImageData(out,0,0)
 return out.data
}

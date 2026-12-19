function setRange(slider,n,desc){
 progress(slider,n)
 aria(slider,'valuetext',desc)
}
// A bounded illustration can be scrubbed, stepped through, or interrupted.
// The animation advances only while its controls are in view.
function player({button,slider,render,ms,startText,replay,auto=false,idleLabel}){
 const end=()=>Number(slider.max)
 let step=Number(slider.value),playing=false,frame,started=0,from=0,seen=false
 function name(){
  if(playing)return write(button,'暂停')
  if(idleLabel)return write(button,idleLabel(step===end(),reduced.matches))
  write(button,step===end()?replay:step&&!reduced.matches?'继续':startText)
 }
 function pause(){
  cancelAnimationFrame(frame);playing=false;name()
 }
 function paint(v){
  step=clamp(v,0,end())
  render(step);name()
 }
 function seek(v){seen=true;pause();paint(v)}
 function tick(now){
  if(!playing)return
  const next=Math.min(end(),from+Math.floor(Math.max(0,now-started)/ms))
  if(next!==step)paint(next)
  if(step===end())pause()
  else frame=requestAnimationFrame(tick)
 }
 function toggle(){
  seen=true
  if(playing){pause();return}
  if(reduced.matches){seek(step===end()?0:end());return}
  if(step===end())paint(0)
  started=performance.now();from=step;playing=true;name()
  frame=requestAnimationFrame(tick)
 }
 slider.oninput=()=>seek(Number(slider.value))
 button.onclick=toggle
 new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting)pause()
  else if(auto&&!seen&&!reduced.matches&&!document.hidden)toggle()
 },{threshold:.2}).observe(slider)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 reduced.addEventListener?.('change',()=>{if(reduced.matches)pause();else if(idleLabel)name()})
 paint(step)
 return {seek}
}

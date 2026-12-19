// A local teaching surface, derived only from the 23 reviewed 96 x 96 crops.
// Coordinates are pixel centers. Layer spacing is 1 mm, in-plane spacing 0.78125 mm.
function teachingVolume(stack){
 const n=33,area=n*n,size=area*stack.length,spacing=.78125
 const raw=new Float32Array(size)
 stack.forEach(({crop},z)=>{
  for(let y=0;y<n;y++)raw.set(crop.subarray((32+y)*96+32,(32+y)*96+32+n),z*area+y*n)
 })
 function smooth(v){
  for(const step of [1,n,area]){
   const src=v.slice()
   for(let i=area;i<size-area;i++){
    if(i%n>0&&i%n<n-1&&i%area>=n&&i%area<area-n)
     v[i]=(src[i-step]+2*src[i]+src[i+step])/4
   }
  }
 }
 smooth(raw)
 // Break narrow attachments by opening with a 1.8 mm ball. Keep just the
 // eroded component at the public center, then restore its outer layer.
 const ball=[]
 for(let dz=-1;dz<=1;dz++)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)
  if((dx*dx+dy*dy)*spacing**2+dz*dz<=1.8**2)ball.push(dx+n*dy+area*dz)
 const core=new Uint8Array(size),field=new Float32Array(size)
 for(let z=1;z<stack.length-1;z++)for(let y=2;y<n-2;y++)for(let x=2;x<n-2;x++){
  const i=z*area+y*n+x
  if(raw[i]>=-325&&ball.every(d=>raw[i+d]>=-325))core[i]=1
 }
 const seed=11*area+16*n+16,queue=core[seed]?[seed]:[]
 core[seed]=0
 const adjacent=[1,-1,n,-n,area,-area]
 while(queue.length){
  const i=queue.pop()
  for(const d of ball)field[i+d]=1
  for(const d of adjacent)if(core[i+d]){core[i+d]=0;queue.push(i+d)}
 }
 smooth(field);smooth(field)
 // Trilinear interpolation in physical space around zero-based crop pixel (48,48) on slice 12.
 function density(x,y,z){
  x=x/spacing+16;y=y/spacing+16;z+=11
  if(x<0||y<0||z<0||x>=32||y>=32||z>=22)return 0
  const a=x|0,b=y|0,c=z|0,i=c*area+b*n+a
  x-=a;y-=b;z-=c
  const j=i+area
  const lo=(field[i]*(1-x)+field[i+1]*x)*(1-y)+(field[i+n]*(1-x)+field[i+n+1]*x)*y
  const hi=(field[j]*(1-x)+field[j+1]*x)*(1-y)+(field[j+n]*(1-x)+field[j+n+1]*x)*y
  return lo*(1-z)+hi*z
 }
 return density
}

// Orthographic ray casting. Cache the lit surface and its physical height so
// changing slices only composites a plane, even on browsers without WebGL.
function sliceView(stack){
 const density=teachingVolume(stack),stage=$('volume'),cut=$('crosscut')
 const g=stage.getContext('2d'),face=cut.getContext('2d')
 const w=stage.width,h=stage.height,scale=h/31.5,side=20
 const sin=.33,cos=Math.sqrt(1-sin*sin)
 const texture=document.createElement('canvas'),screen=texture.getContext('2d')
 const section=face.createImageData(cut.width,cut.height)
 let angle=-26,layer=0,ca,sa,pixels,depth
 function surface(dragging){
  ca=Math.cos(angle*Math.PI/180);sa=-Math.sin(angle*Math.PI/180)
  const step=dragging?2:1
  texture.width=w/step;texture.height=h/step
  pixels=screen.createImageData(texture.width,texture.height)
  const colors=pixels.data
  depth=new Float32Array(colors.length/4).fill(-99)
  for(let row=0;row<texture.height;row++){
   const v=((row+.5)*step-h/2)/scale
   if(Math.abs(v)>12)continue
   for(let col=0;col<texture.width;col++){
    const u=((col+.5)*step-w/2)/scale
    if(u*u+v*v>144)continue
    const x0=u*ca+v*sin*sa,y0=v*sin*ca-u*sa,z0=-v*cos
    const dx=cos*sa,dy=cos*ca
    let prev=0
    for(let d=12;d>=-12;d-=.6){
     const value=density(x0+d*dx,y0+d*dy,z0+d*sin)
     if(value<.5){prev=value;continue}
     const at=d+.6*(value-.5)/(value-prev)
     const x=x0+at*dx,y=y0+at*dy,z=z0+at*sin
     const nx=density(x-.55,y,z)-density(x+.55,y,z)
     const ny=density(x,y-.55,z)-density(x,y+.55,z)
     const nz=density(x,y,z-.55)-density(x,y,z+.55)
     const length=Math.sqrt(nx*nx+ny*ny+nz*nz)||1
     const right=(nx*ca-ny*sa)/length,along=(nx*sa+ny*ca)/length
     const up=nz*cos/length-along*sin,front=Math.max(0,along*cos+nz*sin/length)
     const diffuse=Math.max(0,-.52*right+.72*up+.45*front)
     const gloss=70*Math.max(0,-.34*right+.47*up+.81*front)**24
     const rim=(1-front)**2*(.7+.3*right)
     const i=row*texture.width+col
     depth[i]=z
     colors[4*i]=15+94*diffuse+gloss+89*rim
     colors[4*i+1]=90+130*diffuse+gloss+127*rim
     colors[4*i+2]=90+115*diffuse+gloss+126*rim
     break
    }
   }
  }
 }
 // The gold area is sampled on the selected CT plane. Use the very same
 // texture in the oblique view and the face-on view (the latter stays in CT orientation).
 function crosscut(z){
  const size=cut.width,a=section.data
  let hit=false
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
   const x=((col+.5)/size-.5)*side,y=((row+.5)/size-.5)*side
   const value=density(x,y,z),i=4*(row*size+col)
   if(value>=.5)hit=true
   const rim=Math.max(0,1-Math.abs(value-.5)*8)
   a[i]=255;a[i+1]=193-2*y+56*rim;a[i+2]=76-3*y+126*rim
   a[i+3]=255*clamp((value-.5)*26+.5,0,1)
  }
  face.putImageData(section,0,0)
  return hit
 }
 function draw(){
  g.clearRect(0,0,w,h)
  const z=layer-11
  for(let i=0;i<depth.length;i++){
   if(depth[i]===-99)continue
   // Fade the part above the cut so the face stays visible.
   pixels.data[4*i+3]=!hit||depth[i]<=z?255:171
  }
  screen.putImageData(pixels,0,0)
  const body=()=>g.drawImage(texture,0,0,w,h)
  const inFront=hit||z>0
  if(inFront)body()
  g.save()
  g.translate(w/2,h/2-z*scale*cos)
  g.scale(scale,scale*sin)
  g.rotate(-angle*Math.PI/180)
  g.translate(-side/2,-side/2)
  g.fillStyle='rgba(255,207,93,.16)';g.fillRect(0,0,side,side)
  g.beginPath()
  for(let i=1;i<8;i++){
   const t=side*i/8
   g.moveTo(t,0);g.lineTo(t,side)
   g.moveTo(0,t);g.lineTo(side,t)
  }
  g.lineWidth=.1;g.strokeStyle='#ffedac6b';g.stroke()
  g.lineWidth=.32;g.strokeStyle='#ffda75';g.strokeRect(0,0,side,side)
  if(hit){
   g.shadowBlur=9;g.shadowColor='#ffc7508c'
   g.drawImage(cut,0,0,side,side)
  }
  g.restore()
  if(!inFront)body()
 }
 let hit=false,drag=null,frame
 function turn(a,moving){
  angle=clamp(Math.round(a),-180,180)
  aria(stage,'valuenow',angle)
  aria(stage,'valuetext',angle+' 度')
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{surface(moving);draw()})
 }
 stage.onpointerdown=e=>{
  if(e.button!==0||drag)return
  drag={x:e.clientX,angle,id:e.pointerId}
  stage.setPointerCapture(e.pointerId)
 }
 stage.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const a=drag.angle+(e.clientX-drag.x)*240/stage.clientWidth
  turn(a-360*Math.floor((a+180)/360),true)
 }
 stage.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId){drag=null;turn(angle,false)}
 }
 stage.onkeydown=e=>{
  const next={ArrowLeft:angle-10,ArrowRight:angle+10,ArrowUp:angle+10,ArrowDown:angle-10,Home:-180,End:180}[e.key]
  if(next!==undefined){e.preventDefault();turn(next,false)}
 }
 surface(false)
 return index=>{
  layer=index
  hit=crosscut(index-11)
  draw()
  $('no-cut').hidden=hit
  aria(cut,'label','第 '+(index+1)+' 层，'+(hit?'金色区域是模型的横截面':'平面没有切到模型'))
  return hit
 }
}

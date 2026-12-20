// The tensors, in PyTorch order, come from tools/mnist.py. No samples or
// scores for the reader's drawing are stored in the model.
const digitData=/*mnist*/{}
function digitModel(encoded){
 const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0))
 const view=new DataView(bytes.buffer)
 const weights=Float32Array.from({length:bytes.length/4},(_,i)=>view.getFloat32(i*4,true))
 let offset=0
 function take(length){
  offset+=length
  return weights.subarray(offset-length,offset)
 }
 // 3 × 3 cross-correlation with one zero outside each border, then ReLU.
 function layer(size,inputs,outputs){
  const kernels=take(9*inputs*outputs),bias=take(outputs),side=size+2
  const area=size*size
  return input=>{
   const maps=new Float32Array(area*outputs)
   const padded=new Float32Array(inputs*side*side)
   for(let c=0;c<inputs;c++)for(let y=0;y<size;y++){
    const i=c*area+y*size
    padded.set(input.subarray(i,i+size),c*side*side+(y+1)*side+1)
   }
   for(let c=0;c<outputs;c++){
    const start=c*area
    maps.fill(bias[c],start,start+area)
    for(let d=0;d<inputs;d++){
     const k=(c*inputs+d)*9
     for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=d*side*side+y*side+x
      let sum=0
      for(let row=0;row<3;row++){
       const a=i+row*side,b=k+row*3
       sum+=padded[a]*kernels[b]+padded[a+1]*kernels[b+1]+padded[a+2]*kernels[b+2]
      }
      maps[start+y*size+x]+=sum
     }
    }
   }
   for(let i=0;i<maps.length;i++)maps[i]=Math.max(0,maps[i])
   return maps
  }
 }
 function pool(maps,width){
  const out=new Float32Array(maps.length/4)
  let next=0
  for(let row=0;row<maps.length;row+=width*2)for(let i=row;i<row+width;i+=2){
   out[next++]=Math.max(maps[i],maps[i+1],maps[i+width],maps[i+width+1])
  }
  return out
 }
 const first=layer(28,1,8),second=layer(14,8,16)
 const dense=take(10*16*7*7),bias=take(10)
 if(offset!==weights.length)throw new Error('Unexpected MNIST model size')
 return input=>{
  const a=first(input),small=pool(a,28),b=second(small),last=pool(b,14)
  const logits=Array.from(bias,(v,i)=>{
   for(let j=0;j<last.length;j++)v+=last[j]*dense[i*last.length+j]
   return v
  })
  const max=Math.max(...logits),exp=logits.map(v=>Math.exp(v-max))
  const total=exp.reduce((a,b)=>a+b,0)
  const scores=exp.map(v=>100*v/total)
  const rank=scores.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a])
  return {maps:[input,a,small,b,last],scores,rank}
 }
}

// The screen's paper grid, guide and ink colors never enter the model.
// Fit the actual ink in a 20 × 20 box, center by ink mass, and average
// supersampled coverage for each of 28 × 28 pixels.
const penWidth=18
function drawInk(c,stroke){
 c.beginPath()
 c.lineCap=c.lineJoin='round'
 c.lineWidth=penWidth
 c.moveTo(...stroke[0])
 for(const pt of stroke)c.lineTo(...pt)
 c.stroke()
}
function digitInput(strokes,buffer){
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
 for(const stroke of strokes)for(const [x,y] of stroke){
  left=Math.min(left,x);right=Math.max(right,x)
  top=Math.min(top,y);bottom=Math.max(bottom,y)
 }
 const length=Math.max(right-left,bottom-top)
 if(length<10)return null
 const c=buffer.getContext('2d',{willReadFrequently:true})
 const scale=160/(length+penWidth)
 c.resetTransform()
 c.clearRect(0,0,224,224)
 c.translate(112,112)
 c.scale(scale,scale)
 c.translate(-(left+right)/2,-(top+bottom)/2)
 for(const stroke of strokes)drawInk(c,stroke)
 const data=c.getImageData(0,0,224,224).data
 let mass=0,xSum=0,ySum=0
 for(let i=0;i<224*224;i++){
  const v=data[4*i+3]
  mass+=v;xSum+=i%224*v;ySum+=Math.floor(i/224)*v
 }
 if(!mass)return null
 const dx=Math.round(111.5-xSum/mass),dy=Math.round(111.5-ySum/mass)
 const grid=new Float32Array(784)
 for(let i=0;i<224*224;i++){
  const x=i%224+dx,y=Math.floor(i/224)+dy
  if(x>=0&&x<224&&y>=0&&y<224)grid[(y>>3)*28+(x>>3)]+=data[4*i+3]
 }
 for(let i=0;i<784;i++)grid[i]/=255*64
 return grid
}

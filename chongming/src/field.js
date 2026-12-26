// Images are embedded in the lesson. Pixel values, not the paper grid, enter the network.
function digitPixels(data){
 return Float32Array.from(atob(data),c=>c.charCodeAt(0)/255)
}
function shifted(sample,dx){
 const pixels=digitPixels(sample.data),img=new Float32Array(784)
 for(let y=0;y<20;y++)img.set(pixels.subarray(y*20,y*20+20),(y+4)*28+4+dx)
 return img
}
function paper(canvas,img,label){
 const c=canvas.getContext('2d'),n=canvas.width/28
 c.fillStyle='#153940';c.fillRect(0,0,canvas.width,canvas.height)
 c.fillStyle='#ffdf98'
 img.forEach((v,i)=>{
  if(v){c.globalAlpha=v;c.fillRect(i%28*n,Math.floor(i/28)*n,n,n)}
 })
 c.globalAlpha=1
 c.fillStyle='#faf9e614'
 for(let i=1;i<28;i++){
  c.fillRect(i*n,0,1,canvas.height)
  c.fillRect(0,i*n,canvas.width,1)
 }
 aria(canvas,'label',label)
}
function offsetLabel(n){return n?(n>0?'右移 ':'左移 ')+Math.abs(n)+' 格':'居中'}
function grade(n,count=10000){return (100*n/count).toFixed(2)+'%'}
function performanceBar(id,label,n,count=10000){
 const row=rowMeter($(id),label,grade(n,count),100*n/count)
 row.title=n+' / '+count
}

'use strict'
// A feature for teaching: a bright center across the stroke, a run along it.
// The same code is used on Chelsea, her rotated crop, and the drawing pad.
const gap=15
function runsOf({w,h,data},dx,dy){
 const hits=new Uint8Array(w*h),lengths=new Uint16Array(w*h),runs=[]
 const step=dy*w+dx,side=dx*w-dy
 for(let y=Math.abs(dx);y<h-Math.abs(dx);y++)for(let x=Math.abs(dy);x<w-Math.abs(dy);x++){
  const i=y*w+x
  hits[i]=data[i]-Math.max(data[i-side],data[i+side])>=gap?1:0
 }
 function inside(x,y){return x>=0&&x<w&&y>=0&&y<h}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x
  if(!hits[i]||(inside(x-dx,y-dy)&&hits[i-step]))continue
  let size=1
  while(inside(x+dx*size,y+dy*size)&&hits[i+step*size])size++
  for(let j=0;j<size;j++)lengths[i+j*step]=size
  runs.push({x,y,size,dx,dy})
 }
 return {hits,lengths,runs}
}
function turnRight({w,h,data}){
 const rotated=new Uint8Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)rotated[x*h+(h-1-y)]=data[y*w+x]
 return {w:h,h:w,data:rotated}
}
function centeredCrop(field,x,y,r){
 const w=2*r+1,data=new Uint8Array(w*w)
 for(let j=0;j<w;j++){
  const i=(y-r+j)*field.w+x-r
  data.set(field.data.subarray(i,i+w),j*w)
 }
 return {w,h:w,data}
}

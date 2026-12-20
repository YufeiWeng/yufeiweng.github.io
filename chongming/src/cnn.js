function arrowKeys(el,move){
 el.addEventListener('keydown',e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
  if(!delta)return
  e.preventDefault()
  move(...delta)
 })
}
async function startCNN(){
 navigation()
 const photo=new Image()
 pics.input=$('reference')
 photo.src=media['cat-reference']
 pics.input.src=media['cnn-input']
 await Promise.all([photo.decode(),pics.input.decode()])
 source=document.createElement('canvas');source.width=W;source.height=H
 source.getContext('2d').drawImage(photo,0,0)
 digitLab();bandExperiment();exercise();testPhoto();windowDemo();fieldDemo()
 layerExplorer();classification();squareExperiment()
 const el=$(location.hash.slice(1))
 if(el?.matches('section,details'))el.scrollIntoView()
 document.body.dataset.ready='1'
}
startCNN()

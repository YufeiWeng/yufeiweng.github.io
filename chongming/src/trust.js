// Keep the result and the next controls out of the reading order until a choice is made.
function prediction(id,show,reset=()=>{}){
 const prompts=$(id+'-ask'),result=$(id+'-answer')
 for(const button of prompts.querySelectorAll('button'))button.onclick=()=>{
  prompts.hidden=true
  result.hidden=false
  show(button.value)
  result.querySelector('button,input').focus({preventScroll:true})
 }
 $(id+'-retry').onclick=()=>{
  result.hidden=true
  prompts.hidden=false
  reset()
  prompts.querySelector('button').focus({preventScroll:true})
 }
}
function figures(parent,labels){
 const items=labels.map(([label,tone])=>{
  const cell=element('span',tone,label),num=element('b')
  cell.append(num);$(parent).append(cell)
  return num
 })
 return (...values)=>items.forEach((num,i)=>write(num,values[i]))
}

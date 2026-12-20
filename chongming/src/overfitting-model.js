// Illustrative measurements. Every pet has a different ear height.
// The classifier sees only the height. True labels are used to evaluate its guesses.
const pets=rows=>rows.map(([height,species,coat])=>({height,species,coat}))
const practice=pets([[12,'猫',2],[17,'猫',1],[22,'兔子',3],[26,'猫',0],[30,'猫',4],[35,'兔子',2],[39,'兔子',1],[43,'猫',3],[52,'兔子',0]])
const validation=pets([[14,'猫',1],[18,'猫',3],[20,'猫',2],[21,'猫',0],[31,'兔子',4],[36,'兔子',0],[40,'兔子',1],[42,'兔子',3],[48,'兔子',2]])
const finalSet=pets([[15,'猫',3],[16,'猫',0],[23,'猫',4],[27,'兔子',0],[29,'猫',1],[33,'兔子',3],[38,'兔子',1],[44,'兔子',4],[50,'兔子',2]])
const sizes=[1,3,9]
function nearest(height,k){
 const votes=practice.map(pet=>({pet,gap:Math.abs(pet.height-height)}))
  .sort((a,b)=>a.gap-b.gap||a.pet.height-b.pet.height).slice(0,k)
 const cats=votes.filter(v=>v.pet.species==='猫').length
 return {votes,cats,rabbits:k-cats,guess:cats>k/2?'猫':'兔子'}
}
function score(list,k){
 const answers=list.map(pet=>{
  const plan=nearest(pet.height,k)
  return {...plan,pet,ok:plan.guess===pet.species}
 })
 return {answers,correct:answers.filter(a=>a.ok).length}
}

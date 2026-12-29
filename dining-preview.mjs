import {diningNeighbors,buffet,diningFull,DINER,put} from './lineup-cards.mjs?v=83'

// Pick teammates directly. The saved move still identifies the one spared,
// so choosing a pair is local and a single placement commits the whole meal.
export function diningPreview(team,slot,rules){
 const row=put(team,slot,DINER)
 const choices=diningFull(row,slot,rules)?[]:diningNeighbors(row,slot,rules)
 const manual=choices.length===3
 let picked=manual?[]:choices
 return {
  choices,manual,
  picked:s=>picked.includes(s),
  toggle(s){
   if(!manual||!choices.includes(s))return
   picked=picked.includes(s)?picked.filter(k=>k!==s):[...picked.slice(-1),s]
  },
  get keep(){return choices.find(s=>!picked.includes(s))},
  get meal(){return manual&&picked.length!==2?null:buffet(row,slot,this.keep,rules)},
  get title(){
   if(manual&&picked.length<2)return picked.length?'Choose one more':'Choose two to eat'
   const count=this.meal?.meal
   return count?`Eat ${count} card${count===1?'':'s'}?`:''
  }
 }
}

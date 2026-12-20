import {countSteps,scoreFormula} from './score-count.mjs?v=55'
import {pancakeId} from './lineup-cards.mjs?v=83'

// Keep the example on the same scoring rules as the table being played.
export function scoringExample(cards,dreamArt,rules){
 const row=[6,4,8,14,13,15]
 const steps=countSteps(row.map(id=>id===13?{id:pancakeId(2)}:cards[id]),rules)
 const reasons=[
  (cards[6].stars?'Inside Rail adds 2★ in the left column.':'Jockey gets 1★ for each of two adjacent cards.')+(steps[0].count>1?' Ref doubles it to 6★ and Captain doubles it again to 12★.':' Ref and Captain both qualify, so double just once.'),
  'Ref doubles Jockey and Pickle. Ref keeps his own star.',
  'Ref is directly left of Pickle, so double Pickle’s printed 3.',
  'Captain doubles Jockey above him. Captain keeps his own 2.',
  'Two Chefs share this spot. The first scores 2 and the extra adds 2.',
  'Hiker gets 2 for each adjacent card with 0 or 1 printed star. Chef and Pickle both have more.'
 ]
 const example=row.map((id,s)=>[id,steps[s].points,scoreFormula(steps[s]),reasons[s]])
 const names=example.map(([id])=>cards[id].name.replace(/ Des$/,'')+(id===13?' ×2':''))
 const sum=example.reduce((n,[,points])=>n+points,0)
 return `<section class="scoreLesson" aria-label="Scoring example">
  <div class="lessonHint">Choose a Des. <strong>Mint</strong> marks adjacent cards.</div>
  <div class="lessonGrid" role="radiogroup" aria-label="Choose a Des to score">
   ${example.map(([id],s)=>`<label>
    <input type="radio" name="scoreLesson" value="${s}" aria-label="${names[s]}, ${cards[id].stars} printed stars" aria-describedby="scoreFor${s}" ${s===0?'checked':''}>
    <img alt="" loading="lazy" src="${dreamArt(id)}">
    <span>${names[s]} <b>${cards[id].stars}★</b></span>
   </label>`).join('')}
  </div>
  <div class="lessonMath" aria-live="polite">
   ${example.map(([,,math,why],s)=>`<div id="scoreFor${s}">
    <div><strong>${names[s]}</strong><b>${math}</b></div>
    ${why}
   </div>`).join('')}
  </div>
  <div class="lessonSum"><strong>Team</strong><span>${example.map(([,points],s)=>`<b data-score="${s}">${points}</b>`).join(' + ')} = <strong>${sum} ★</strong></span></div>

 </section>`
}

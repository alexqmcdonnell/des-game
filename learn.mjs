// Each example describes the score of one card in this exact arrangement.
// Native radio inputs support touch and arrow keys, even in the offline game.
const example=[
 [4,1,'1 ★','Ref doubles both Jockey and Pickle. Ref keeps his own printed star.'],
 [6,6,'(0 + 3) × 2 = 6 ★','Jockey gets 1 for each of three adjacent cards. The stack counts as one. Ref and Captain both double Jockey, so double just once.'],
 [13,4,'2 + 2 = 4 ★','Two Chefs share this spot. The first scores 2 and the extra adds 2. The stack counts as an adjacent card with 2 printed stars.'],
 [8,6,'3 × 2 = 6 ★','Ref is directly above Pickle, so double Pickle’s printed 3.'],
 [14,2,'2 ★','Captain doubles Jockey above him. Captain keeps his own 2. Two Captains in the same column would each score 4.'],
 [15,1,'1 ★','Hiker gets 2 for each adjacent card with 0 or 1 printed star. Both Chef and Captain show 2, so neither adds a bonus.']
]
export function scoringExample(cards,dreamArt){
 const names=example.map(([id])=>cards[id].name.replace(/ Des$/,'')+(id===13?' ×2':''))
 const sum=example.reduce((n,[,points])=>n+points,0)
 return `<section class="scoreLesson" aria-label="Scoring example">
  <div class="lessonHint">Choose a Des. <strong>Mint</strong> marks adjacent cards.</div>
  <div class="lessonGrid" role="radiogroup" aria-label="Choose a Des to score">
   ${example.map(([id],s)=>`<label>
    <input type="radio" name="scoreLesson" value="${s}" aria-label="${names[s]}, ${cards[id].stars} printed stars" aria-describedby="scoreFor${s}" ${s===1?'checked':''}>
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

// Each example describes the score of one card in this exact arrangement.
// Native radio inputs support touch and arrow keys, even in the offline game.
const example=[
 [4,1,'1 ★','Ref doubles both Jockey and Pickleball. Ref keeps his own printed star.'],
 [6,8,'(1 + 3) × 2 = 8 ★','Jockey gets 1 for each of his three neighbors. The stack counts as one. Ref and Captain both double Jockey, so double just once.'],
 [13,3,'1 + 2 = 3 ★','Two Chefs share this spot. The first scores 1 and the extra adds 2. The stack counts as one neighbor with 1 printed star.'],
 [8,6,'3 × 2 = 6 ★','Ref is directly above Pickleball, so double Pickleball’s printed 3.'],
 [14,2,'2 ★','Captain doubles Jockey above him. Captain keeps his own 2. Two Captains in the same column would each score 4.'],
 [15,3,'1 + 2 = 3 ★','Hiker gets 2 for each neighbor with 0 or 1 printed star. The Chef stack above counts once. Captain has 2 stars.']
]
export function scoringExample(cards,dreamArt){
 const names=example.map(([id])=>cards[id].name.replace(/ Des$/,'')+(id===13?' ×2':''))
 const sum=example.reduce((n,[,points])=>n+points,0)
 return `<section class="scoreLesson" aria-label="Scoring example">
  <div class="lessonHint">Choose a Des. <strong>Mint</strong> marks his neighbors.</div>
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

// Each example describes the score of one card in this exact arrangement.
// Native radio inputs support touch and arrow keys, even in the offline game.
const example=[
 [4,0,'0 ★','Ref doubles Jockey. Curling is two spots away. Ref keeps his own printed zero.'],
 [6,10,'(2 + 3) × 2 = 10 ★','Jockey gets 1 for each of his three neighbors. Ref and Cruise both double him, so apply the double just once.'],
 [10,3,'3 ★','Curling keeps his printed 3. Ref is too far away to double him. His 3 helps Hiker below.'],
 [13,3,'1 + 2 = 3 ★','Pancake earns 2 for each neighbor with 0 or 1 printed star. Ref qualifies with 0. Cruise has 2.'],
 [14,2,'2 ★','Cruise doubles Jockey above him. Cruise keeps his own 2. Two Cruises in the same column would each score 4.'],
 [15,4,'2 + 2 = 4 ★','Hiker gets 2 for each neighbor with 3 printed stars. Curling has 3. Cruise has 2.']
]
export function scoringExample(cards,dreamArt){
 const names=example.map(([id])=>cards[id].name.replace(/ Des$/,''))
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
  <div class="lessonAudit">Two correct Audit guesses add 4 for <strong>${sum+4} ★</strong>.</div>
 </section>`
}

// Use public rhythms only. Never consult the selected move, the contents of
// a hand or the seeded game RNG when deciding how long a seat thinks.
export function decisionTime(q,speed,variation=Math.random()){
 const prize=q.type==='target'&&q.c===8&&q.j>0
 if(speed==='Fast')return prize?750:250
 const base={
  play:q.extra?1650:2450,place:880,remix:2150,finalSwap:3350,
  target:prize?2200:1610,tradeOut:1480,block:1540,inspect:1830,
  // Give the last result time to roll out before the next calculation.
  recover:1900,guess:3000,rps:920,gift:1350,offer:1260,endTurn:850
 }[q.type]??1230
 return Math.round(base*(.8+.4*variation)*(speed==='Learn'?1.45:1))
}

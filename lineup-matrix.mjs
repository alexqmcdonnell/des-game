// Run with node lineup-matrix.mjs. No random inputs or external dependencies.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {cards, localScore, score, plus, doubles, blockSpots, tally, bonuses} from './lineup-cards.mjs'

const ids=cards.map(c=>c.id)
const n=ids.length
const copies=cards.reduce((total,c)=>total+c.count,0)
assert(cards.every((c,i)=>c.id===i&&Number.isInteger(c.count)&&c.count>=2))
// Count legal layouts independently of the optimizer. Each reflection fixes
// single cells or swaps pairs, which must then contain identical cards.
function fixed(singles,pairs){
 const choose=(n,k)=>k===0?1:choose(n-1,k-1)*n/k
 const memo=new Map()
 function count(i,a,b){
  if(!a&&!b)return 1
  if(i===n)return 0
  const key=i*100+a*10+b
  if(memo.has(key))return memo.get(key)
  let total=0
  for(let x=0;x<=a;x++)for(let y=0;y<=b;y++){
   if(x+2*y<=cards[i].count)total+=choose(a,x)*choose(b,y)*count(i+1,a-x,b-y)
  }
  memo.set(key,total)
  return total
 }
 return count(0,singles,pairs)
}
const assignments=fixed(6,0)
const classes=(assignments+fixed(2,2)+2*fixed(0,3))/4
const name=i=>cards[i].name.replace(/ Des$/,'')
const tags=['Doc','DJ','Cos','Dis','Ref','Def','Joc','Ins','Pic','Din','Cur','Bar','Aud','Pan','Cru','Hik']
assert.equal(n,tags.length)
const table=(head,rows)=>[head,head.map(()=> '---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')
const matrix=f=>table(['↓ / →',...tags],ids.map(i=>[tags[i],...ids.map(j=>f(i,j))]))
const sign=n=>n>0?'+'+n:n<0?'−'+(-n):'0'
const center=(x,a=null,b=null,c=null)=>[a,x,b,null,c,null]
const pair=(i,j,v)=>score(v?center(i,null,null,j):center(i,j))-score(center(i))-score(center(j))
const fixture=(x,support)=>score(center(x,...support))-score(center(null,...support))
const value=ids.map(i=>fixture(i,[]))
assert.deepEqual(value,cards.map(c=>c.stars))

// Top center touches both top corners and bottom center. In isolation these three supports never touch
// each other. Reflecting left to right preserves verticality.
const ranges=ids.map(()=>({min:Infinity,max:-Infinity,example:null,layouts:0}))
for(const a of ids)for(const b of ids.slice(a))for(const c of ids){
 const support=[a,b,c]
 for(const x of ids){
  const used=[x,...support]
  if(used.some(id=>used.filter(c=>id===c).length>cards[id].count))continue
  const n=fixture(x,support),r=ranges[x]
  r.layouts++
  if(n>r.max){r.max=n;r.example=support}
  r.min=Math.min(n,r.min)
 }
}
const verbs={8:'duel',10:'cut',11:'swap',12:'audit'}
const attacks=Object.keys(verbs).map(Number)
const fields=new Set([4,6,13,14,15])
// Only scoring applies to a gift.
const gifts=[
 'No recovery. The displaced card stays in the discard pile.',
 'No rearrangement. The gift stays in the target’s spot.',
 'No extra draw. Check for Pancake nearby.',
 'No extra play.',
 'Double each eligible neighbor once, even if Ref arrives as a gift.',
 'Zero printed stars. A Defender already on the team cannot block.',
 'Count every occupied neighbor. With three neighbors, Jockey earns three bonus stars.',
 'No inspection or hand transfer.',
 'No Rally. Three printed stars can still help Hiker or benefit from Ref.',
 'No request for a card.',
 'No removal. Ref can still double Curling.',
 'No second gift.',
 'No guesses or theft. Check for a neighboring Pancake.',
 'Count neighbors with zero or one printed star. Two adjacent Pancakes score each other.',
 'Double the card in the opposite row of the same column if it has no other double.',
 'Gain two stars per neighboring three. Use printed values, even beside a doubled card.'
]
assert.equal(gifts.length,n)
function bonus(i,j,v){
 const row=v?center(i,null,null,j):center(i,j)
 return doubles(i,j,v)?value[j]+plus(row,v?4:0):plus(row,1)
}
function ally(i,j){
 const side=bonus(i,j,false),vertical=bonus(i,j,true)
 const codes=[]
 if(side)codes.push('+'+side)
 if(side!==vertical)codes.push('↕+'+vertical)
 if(i===5)codes.push('hand')
 if(i===0)codes.push('revive')
 if(i===1&&(fields.has(j)||[8,10].includes(j)))codes.push('move')
 if(i===2)codes.push(j===11?'supply':'dig')
 if(i===3)codes.push(j===3?'cap':'play')
 if(i===7&&j===9)codes.push('scout')
 if(i===7&&j===12)codes.push('count')
 if(i===8&&j===5)codes.push('hedge')
 if(i===9&&j===12)codes.push('track')
 if(i===10&&j===0)codes.push('seed')
 if(i===11){
  if(j===0)codes.push('seed')
  codes.push(fields.has(j)?'live':'skip')
 }
 if(i===12&&j===0)codes.push('repeat')
 return codes.join(' ')||'·'
}
for(const i of ids)for(const j of ids)for(const v of [true,false])assert.equal(bonus(i,j,v)+bonus(j,i,v),pair(i,j,v))
function rival(i,j){
 const out=[]
 if(i===0&&[5,10,11].includes(j))out.push('recover')
 if(i===5&&attacks.includes(j))out.push('block')
 if(i===7||i===9)out.push((i===7?'see':'ask')+(j===5?'!':''))
 if(attacks.includes(i)){
  out.push(verbs[i]+ranges[j].max)
  if(j===5)out.push('placed')
 }
 if(i===12&&[0,2,3,5,7,8,9,11,12].includes(j))out.push('track')
 // When the rival is the active attacker, show exposure on the row card.
 if(attacks.includes(j))out.push('↓'+ranges[i].max)
 if((j===7||j===9)&&i===5)out.push('exposed')
 return out.join(' ')||'·'
}
const context=[4,6,13]
const costs=ids.map(i=>fixture(i,context))
assert.equal(costs[5],costs[12]-value[12])
// This four-card fixture has two empty corners, but neither touches the target.
for(const id of ids)assert.deepEqual(blockSpots(center(id,...context),1),[])
const label=row=>row.map(i=>i==null?'–':tags[i]).join(' ')
const show=row=>label(row.slice(0,3))+' / '+label(row.slice(3))
const example=(title,before,after,why)=>[title,show(before),show(after),score(before)+' → '+score(after)+' ('+sign(score(after)-score(before))+')',why]
const remove=(row,s)=>row.map((x,k)=>k===s?null:x)
const openTeam=[4,6,0,null,null,null]
const fullTeam=[4,6,0,13,14,12]
const boxedIn=[5,6,4,null,5,null]
assert.deepEqual(blockSpots(openTeam,1),[4])
assert.deepEqual([...blockSpots(fullTeam,1)].sort(),[0,2,4])
assert.deepEqual(blockSpots(boxedIn,1),[])
function block(row,target,slot){
 assert(blockSpots(row,target).includes(slot))
 return row.map((id,k)=>k===slot?5:id)
}
const cases=[
 example('Ref at the hub',center(null,6,8,10),center(4,6,8,10),'One new body feeds Jockey. Ref doubles three local subtotals.'),
 example('Second whistle',[4,6,null,null,null,null],[4,6,4,null,null,null],'Another occupied neighbor matters to Jockey. Another multiplier does not.'),
 example('Two Cruises',center(14),center(14,null,null,14),'Facing Cruises double one another. Put them side by side instead and both stay at two.'),
 example('Pancake chain',center(13,13,13),center(13,13,13,13),'Each end of the new edge scores. A single added Pancake earns its printed star and creates four bonus stars.'),
 example('Hiker threshold',center(15,13,null,14),center(15,13,8,14),'Pickleball gives Hiker +2. Cruise doubles Hiker’s whole subtotal.'),
 example('Remix with blanks',[6,null,4,1,null,8],[6,4,8,1,null,null],'Use DJ’s 30 seconds to place Ref between two athletes. No play powers repeat.'),
 example('Perfect Audit',center(6,4,15),center(null,4,15),'Get all three counts right. Without a block, Jockey leaves the rival team and goes into your hand. Two correct counts would leave the team unchanged.'),
 example('Unblocked Rally theft',center(6,4,15),center(null,4,15),'Jockey goes to the Rally winner’s hand. Doctor cannot retrieve him there. The winner must play him later to score him.'),
 example('Pass with a full team',fullTeam,fullTeam,'Keep all six teammates and draw one card. You can pass even if a card in your hand could replace a teammate.'),
 example('No legal block',boxedIn,remove(boxedIn,1),'Curling targets Jockey. Both gaps are diagonal. Neither Defender on the team can block.'),
 example('Block into a gap',openTeam,block(openTeam,1,4),'Play Defender from hand below Jockey. Defender scores zero but gives doubled Jockey another neighbor.'),
 example('Full team • replace Doctor',fullTeam,block(fullTeam,1,2),'To save Jockey, discard Doctor and play Defender from hand in the same spot.'),
 example('Full team • replace Ref',fullTeam,block(fullTeam,1,0),'Pancake still counts Defender after he replaces Ref. Cruise still doubles Jockey.'),
 example('Expensive gift',center(2,...context),center(6,...context),'Giving away Jockey beside Ref can hand the game to a rival.'),
 example('Gifted Spreadsheet',center(6,...context),center(12,...context),'No Audit occurs. Spreadsheet can still help a neighboring Pancake.')
]

// Reflection across either axis preserves scoring. Index each three-card row in base n.
// Evaluate one canonical representative under both reflections.
function census(){
 const tests=['Printed copy limits','No duplicates','Without Jockey','Without Jockey or Pancake','Unique names, no Jockey','At most one Jockey','At most two Jockeys','Includes Defender']
 const best=tests.map(()=>({points:-1,row:null}))
 let legal=0
 const seen=new Set()
 const row=[0,0,0,0,0,0]
 const used=new Uint8Array(n)
 const triples=ids.flatMap(a=>ids.flatMap(b=>ids.map(c=>[a,b,c])))
 const mirrors=triples.map(([a,b,c])=>(c*n+b)*n+a)
 for(let top=0;top<triples.length;top++){
  const [a,b,c]=triples[top]
  if(a>c)continue
  row[0]=a;row[1]=b;row[2]=c
  for(let bot=top;bot<triples.length;bot++){
   const mirror=mirrors[bot]
   if(mirror<top||(a===c&&mirror<bot))continue
   const [d,e,f]=triples[bot]
   row[3]=d;row[4]=e;row[5]=f
   used.fill(0)
   let possible=true
   for(const id of row)if(++used[id]>cards[id].count){possible=false;break}
   if(!possible)continue
   legal++
   const points=score(row)
   if(best.every(x=>points<=x.points))continue
   seen.clear()
   for(const id of row)seen.add(id)
   const unique=seen.size===6,noJ=!seen.has(6)
   const jockeys=row.filter(x=>x===6).length
   const hits=[true,unique,noJ,noJ&&!seen.has(13),unique&&noJ,jockeys<=1,jockeys<=2,seen.has(5)]
   for(let k=0;k<hits.length;k++)if(hits[k]&&points>best[k].points)best[k]={points,row:row.slice()}
  }
 }
 assert.equal(legal,classes)
 return table(['Constraint','Best ★','Example, top row / bottom row'],best.map(({points,row},i)=>[tests[i],points,label(row.slice(0,3))+' / '+label(row.slice(3))]))
}

const peak=[6,4,6,10,6,10]
// Check each explanation against both the card-by-card result and the
// score breakdown.
// Derive the examples independently, using the live printed values.
function worked(row,expected){
 const extra=bonuses(row)
 const result=row.map((id,k)=>id==null?0:cards[id].stars+extra[k])
 assert.deepEqual(result,expected)
 const {base,boost,addition}=tally(row)
 assert.equal(score(row),base+boost+addition)
 return score(row)
}
const ref=value[4],jockey=value[6],pickle=value[8],curl=value[10],pancake=value[13],cruise=value[14],hiker=value[15]
const overlap=worked(center(6,4,null,14),[ref,(jockey+2)*2,0,0,cruise,0])
const refHub=worked(center(4,6,8,10),[(jockey+1)*2,ref,pickle*2,0,curl*2,0])
const cruises=worked(center(14,null,null,14),[0,cruise*2,0,0,cruise*2,0])
const pancakes=worked(center(13,13,2),[pancake+2,pancake+4,value[2],0,0,0])
const summit=(hiker+4)*2
const hikers=worked(center(15,8,8,14),[pickle,summit,pickle,0,cruise,0])
const pad=[4,6,8,13,14,15],individual=[ref,(jockey+3)*2,pickle,pancake+2,cruise,hiker+2]
const padTotal=worked(pad,individual)
function checkOrders(left,sum=0){
 if(!left.length){
  assert.equal(sum,padTotal)
  return 1
 }
 let count=0
 for(const slot of left){
  const points=localScore(pad,slot)
  assert.equal(points,individual[slot])
  count+=checkOrders(left.filter(k=>k!==slot),sum+points)
 }
 return count
}
const orders=checkOrders(pad.map((_,k)=>k))
assert.equal(orders,720)
const document=`# Dream Team · matchup guide

[Unlimited hands](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=20) · [Six-card trial](https://alexqmcdonnell.github.io/des-game/?game=lineup&limit=6&ui=20) · [Rules](lineup.md) · [Scoring engine](lineup-cards.mjs) · [Generate this report](lineup-matrix.mjs)

The deck has **${n} types and ${copies} cards**. The tables below cover all ${n*n} ordered pairs.

## Which bonuses stack?

**Score each card in any order. Add its own neighbor bonuses to its printed stars, then double the subtotal at most once.** Check neighbors using their printed stars only. Each Jockey, Pancake and Hiker counts its own qualifying neighbors. Two cards can both score from the same neighbor. Count shared edges only and recalculate when a card moves or leaves.

| Power | How often it counts |
| --- | --- |
| Ref · Official Ruling | Each adjacent Jockey, Pickleball or Curling doubles its own subtotal. One Ref may help all three. |
| Cruise · All Aboard | Double the Des directly above or below. If Ref already doubles that Des, Cruise adds nothing. Two Refs also give only one double. |
| Jockey · Photo Finish | +1 to this Jockey per occupied edge. Two adjacent Jockeys each gain one. |
| Pancake · Breakfast Stack | +2 to this Pancake per neighbor with zero or one printed star. A pair of Pancakes each earns two from the shared edge. |
| Hiker · Summit | +2 to this Hiker per neighbor with three printed stars. Check printed stars even when a neighbor has been doubled. |

### The same total in every scoring order

| Left | Center | Right |
| --- | --- | --- |
| Ref **${individual[0]}** | Jockey **${individual[1]}** | Pickleball **${individual[2]}** |
| Pancake **${individual[3]}** | Cruise **${individual[4]}** | Hiker **${individual[5]}** |

Jockey has three neighbors. Ref and Cruise both reach him, so he scores **(${jockey} + 3) × 2 = ${individual[1]}**. Pancake gains two beside Ref. Hiker gains two beside Pickleball’s printed three. Ref and Pickleball are two spots apart.

The generator checks all **${orders}** scoring orders for this layout. Every order gives **${individual.join(' + ')} = ${padTotal} stars**.

| Arrangement | How to count | Team ★ |
| --- | --- | ---: |
| Ref between Jockey and Pickleball, with Curling below Ref | Jockey gets (${jockey} + 1) × 2 = ${(jockey+1)*2}. Pickleball and Curling each double their printed stars. Add Ref’s ${ref}. | ${refHub} |
| Ref left of Jockey, Cruise below him, no other cards | Jockey scores (${jockey} + 2) × 2 = ${(jockey+2)*2}. Add Ref and Cruise. | ${overlap} |
| Cruise directly above Cruise | They double each other once each. Both score 2 × 2 = 4. | ${cruises} |
| Pancake, Pancake, Costco in one row | Left Pancake scores 1 + 2 = 3. Middle Pancake scores 1 + 2 + 2 = 5. Costco scores ${value[2]}. | ${pancakes} |
| Hiker between two Pickleballs, with Cruise below Hiker | Hiker scores (${hiker} + 2 + 2) × 2 = ${summit}. Both Pickleballs add three each, Cruise two. | ${hikers} |

**Play powers only trigger when you play a Des from your hand onto your own team.** A card taken into hand waits for that play. A gift scores normally. A gifted Defender cannot block. Moving Costco with DJ gives no extra draw. If Doctor later recovers Costco and you play him onto your own team, draw three extra cards. A perfect Audit lets you take a teammate into hand if the rival cannot block. No guesses score stars. Once the deck runs out and the current turn ends, skip all play powers while filling the remaining spots.

## How to use the 3 × 2 layout

- **Reserve the two middle spots for a third neighbor.** Each corner has two possible neighbors. Each middle spot has three. Try Ref in one middle spot with eligible teammates on three sides, or Pancake with several low cards.
- **Check both rows before using Cruise.** If Ref already doubles Jockey, place Cruise across from a different high card. DJ gives you 30 seconds to swap positions. When time runs out, the current layout locks.
- **Attack the middle of the formation.** Against Jockey–Ref–Jockey over Curling–Jockey–Curling, Curling removes ${score(peak)-score(remove(peak,4))} stars by discarding the lower Jockey, ${score(peak)-score(remove(peak,1))} by discarding Ref and ${score(peak)-score(remove(peak,0))} by discarding the upper left Jockey. Count what the survivors lose.
- **Make a gift count.** With Ref, Jockey and Pancake around the target, replacing Jockey with Costco costs the rival ${costs[6]-costs[2]} stars. Costco gives them no draw. Curling removes ${costs[6]} stars and opens a spot.
- **Choose between Curling and Pickleball.** Curling discards the target, so Doctor can recover it. Pickleball puts the prize into the winner’s hand, but a lost Rally exposes your own team. Either attack can be blocked.
- **Time your Audit.** Track how Costco, FastPass, Defender and passes change hands. Name all three counts before the reveal. Three exact guesses let you choose a Des from any rival team. They may block the theft. Even two correct guesses give no steal.
- **Leave room to block.** If you hold Defender, keep a gap beside a key scorer. Filling its last adjacent gap while other spots remain open can leave that scorer exposed. A full team may replace a neighbor to block.

## Full teams

${census()}

Each example is a possible arrangement of the physical cards. The search covers all ${assignments.toLocaleString('en-US')} layouts allowed by the copy counts below. Left-right and top-bottom reflections share a score. The script checks one representative of each of the ${classes.toLocaleString('en-US')} reflection classes. A quarter-turn would change Cruise, so vertical and horizontal pairs stay distinct.

These ceilings measure scoring potential only. Getting these exact cards while three rivals compete for them is a separate problem. Run [the simulation script](lineup-test.mjs) for bot game outcomes.

## Card key

${table(['Key','Des','Copies','★','Ability','Effect'],ids.map(i=>[tags[i],name(i),cards[i].count,value[i],cards[i].power,cards[i].condition]))}

## 1 · Allies

Read from the **row ability** toward the **column teammate**. A number is the extra score that the row ability creates in an isolated pair. Add the reverse cell to count both abilities, including the diagonal twice for two copies. A vertical arrow restricts the bonus to the same column. A dot means no special interaction in that direction. Every occupied slot still contributes printed stars.

For example, Jockey → Ref earns +1 for an occupied edge. Ref → Jockey adds the same subtotal again, +${jockey+1}. Their pair scores ${score(center(6,4))}. With more neighbors, recompute the whole subtotal before applying one double. Pair bonuses cannot simply be summed across a full team. The generator checks both orientations of every pair against the live scorer.

${matrix(ally)}

The words describe timing and options. A sequence can take several turns.

- **hand** means a Defender in hand could save the column teammate if there is a legal spot. **hedge** means holding Defender gives you the same option after a lost Rally.
- **revive** takes that Des from discard into hand. **seed** means a displaced card can become Doctor’s next pickup. **repeat** means Doctor can reclaim a discarded Spreadsheet and playing it again allows another attempt at all three guesses.
- **move** lets DJ reposition a scorer, multiplier or recipient without triggering a play power. **play** lets Disney play that teammate immediately from hand. **cap** means a second Disney cannot authorize a third play.
- **dig** draws three extra chances to find that Des. **supply** gives Bartender more gift options. In Bartender’s row, **live** marks gifts with ongoing scoring bonuses. **skip** means the gift cannot activate a play power or block an attack. Every gift contributes its printed stars and counts as a neighbor. Check the gift table before choosing.
- **scout** lets Home Inspector identify a second card for Dinner to request later. **count** gives an exact snapshot for a future Audit. **track** requires adjusting the count after a transfer. Intervening plays can spoil both plans.

## 2 · Rivals

Read the **row as your Des** and the **column as a rival’s Des**. A move may need the rival card in hand, on the team or already discarded. A dot means neither direction has a specific interaction modeled here. Passive scoring still affects the race.

- **see** and **ask** target a card in hand. Home Inspector sees the whole hand and chooses one. Dinner must name it first. **!** and **exposed** flag a way to take a hidden Defender before attacking.
- **cut** discards the column teammate. **duel** requires winning Rally first and sends the target to hand. Losing lets the rival choose one of yours. **audit** requires guessing all three hand sizes correctly, then lets you take any rival teammate into your hand. **swap** discards the target and places the gift there. The gift scores normally without triggering a play power.
- The number after these verbs is the **largest removal loss in the neighborhood test below**, before blocks or a replacement. **↓** shows the reverse exposure if the rival attacks your row card. Two labels describe different plays. Never add them. A theft also gives its winner a card to use later.
- **block** means play Defender from hand in an empty spot sharing an edge with the target. If other spots are empty but none touch the target, no block is possible. Only a full team may discard a neighbor and put Defender in its place. He stays for zero printed stars with no replacement draw. **placed** means the targeted Defender is already on the team and cannot block. A new block always requires a Defender from hand.
- **recover** points to Doctor reclaiming a discard left by a block or attack. **track** marks a power that can alter hand counts beyond the usual play and draw.

${matrix(rival)}

### How much can a target cost?

Put the target at top center. Fill both top corners and the spot directly below the target, leaving both lower corners empty. Compare the engine score before and after clearing the target across every legal neighborhood, folding left-right mirrors and respecting the deck’s copy counts. The examples hit the high end. The low end applies only to this test with three occupied neighbors. A lone Jockey is worth ${jockey}. Extra support elsewhere can make a removed multiplier redundant.

${table(['Target','Layouts','Alone','Low','High','Left, right and below at high'],ids.map(i=>[name(i),ranges[i].layouts.toLocaleString('en-US'),value[i],ranges[i].min,ranges[i].max,label(ranges[i].example)]))}

## 3 · Bartender’s gift table

The **row is your gift**. The **column is their displaced teammate**. The target sits at top center, with Ref to the left, Jockey to the right and Pancake directly below. The lower corners are empty. Numbers show **stars taken from the rival**. Positive helps you. Negative helps them. In this layout the two open spots are diagonal to the target, so a block is impossible. The numbers include changes to every neighbor. No gift uses its play power.

**Resolve in order.** In other layouts, check for a legal Defender placement before moving either card. A successful block adds Defender beside the target, leaves the target in place and keeps the gift in the giver’s hand. Otherwise discard the target and place the gift there. Recount the team. A gifted Bartender cannot start a second exchange.

${matrix((gift,target)=>sign(costs[target]-costs[gift]))}

Giving Ref instead of Costco costs the rival ${costs[4]-costs[2]} fewer stars here. Ref doubles the neighboring Jockey. If that Jockey already has a boost, recheck the board before choosing. A gift that preserves an occupied edge also preserves Jockey’s bonus for that edge.

### How each Des works as a gift

${table(['Gift','Effect on the rival team'],ids.map(i=>[name(i),gifts[i]]))}

- **A gift can help two neighbors.** In this position, gifted Spreadsheet cannot steal a teammate. Jockey gains one for the occupied spot and Pancake gains two for a low neighbor. The rival loses ${costs[6]-costs[12]} stars if Spreadsheet replaces Jockey.
- **A gifted Defender cannot block.** In this layout Defender and Costco both count as neighbors for Jockey and Pancake. Only a Defender kept in hand can stop an attack.
- **Steal now, play later.** Taking a gifted Costco into hand after a Rally or Audit grants no draw. Playing that Costco from your hand onto your team later grants three extra cards.

## 4 · Reproduce at the table

Read each row left to right, top row first. A slash separates the rows. A dash marks an empty slot. Changes isolate the team score, excluding anyone’s hand value, play powers and permanent stars.

${table(['Situation','Before','After','Team ★','Why'],cases)}

## Playtest decisions

1. **Give Jockey a stress test.** Keep the deck and starter piles fixed. Compare the current rules with a limit of one Jockey per team. Record the first player to get Jockey, the number each player kept, final standings and how often the limit strands a card. Compare the +1 rule against the former +2 rule in a separate trial with the same starting hands. The ceiling alone cannot establish a dominant strategy.
2. **Test whether Audit rewards memory or arithmetic.** Everyone starts with three. Playing one card and drawing one preserves that count. Passing with a full team adds one card. Costco adds three, Disney usually spends one extra, and a successful hand transfer changes two counts. Ask one group to track public actions and another to play casually. Compare perfect guesses, attacks blocked and successful thefts. Run \`node lineup-limit.mjs 768\` to compare the same 768 starting deals with unlimited hands and the six-card trial. A forced discard can narrow the next guess or give Doctor a new target.
3. **Measure the cost of attacking.** Log blocked and unblocked attacks separately, actual team stars lost on both sides, which teammate was replaced and whether stolen cards were ever played. Compare Pickleball and Curling on sparse and crowded teams. Count how often a stolen Des is played later, and how often Doctor recovers Curling’s target. For Rally, record who won the duel separately from whether Defender prevented the theft.
4. **Check gift choices.** Record the score change from each replacement. Track how often a gift helps a neighboring scorer. Count blocked attempts separately.
5. **Test a comeback from an empty hand.** After a hand theft or a surprise block, check that a player starting empty draws one and can act. Track how often this leaves exactly one legal choice of Des and whether the choice of slot still feels meaningful.

Regenerate with \`node lineup-matrix.mjs\`. Scores are deterministic engine comparisons. Timing notes interpret the rules. This report assigns no probabilities or win rates to individual matchups.
`
writeFileSync(new URL('./LINEUP-MATRIX.md',import.meta.url),document)

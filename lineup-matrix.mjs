// Run with node lineup-matrix.mjs. No random inputs or external dependencies.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {getCard,pancakeId,stackSize,cards, localScore, score, plus, doubles, isProtected, blockSpots, tally, bonuses} from './lineup-cards.mjs'

const ids=cards.map(c=>c.id)
const n=ids.length
const copies=cards.reduce((total,c)=>total+c.count,0)
assert(cards.every((c,i)=>c.id===i&&Number.isInteger(c.count)&&c.count>=1))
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
const tags=['Doc','DJ','Cos','Dis','Ref','Def','Joc','Con','Pic','Din','Ski','Bar','Aud','Chf','Cap','Hik']
assert.equal(n,tags.length)
const table=(head,rows)=>[head,head.map(()=> '---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')
const matrix=f=>table(['↓ / →',...tags],ids.map(i=>[tags[i],...ids.map(j=>i===j&&cards[i].count===1?'N/A':f(i,j))]))
const sign=n=>n>0?'+'+n:n<0?'−'+(-n):'0'
const center=(x,a=null,b=null,c=null)=>[a,x,b,null,c,null]
const pair=(i,j,v)=>score(v?center(i,null,null,j):center(i,j))-score(center(i))-score(center(j))
const fixture=(x,support)=>score(center(x,...support))-score(center(null,...support))
const value=ids.map(i=>fixture(i,[]))
assert.deepEqual(value,cards.map(c=>c.stars))

// Top center touches both top corners and bottom center. In isolation these three supports never touch
// each other. Reflecting left to right preserves verticality.
function removalRanges(allowProtected){
const ranges=ids.map(()=>({min:Infinity,max:-Infinity,example:null,layouts:0}))
for(const a of ids)for(const b of ids.slice(a))for(const c of ids){
 const support=[a,b,c]
 for(const x of ids){
  const used=[x,...support]
  if(used.some(id=>used.filter(c=>id===c).length>cards[id].count))continue
  if(!allowProtected&&isProtected(center(x,...support),1))continue
  const n=fixture(x,support),r=ranges[x]
  r.layouts++
  if(n>r.max){r.max=n;r.example=support}
  r.min=Math.min(n,r.min)
 }
}
return ranges
}
const ranges=removalRanges(false),auditRanges=removalRanges(true)
const exposure=(role,target)=>(role===12?auditRanges:ranges)[target].max
const attacks=ids.filter(i=>cards[i].attack)
assert.deepEqual(attacks,[1,7,8,9,10,11])
const verbs={1:'trade',8:'duel',10:'cut',11:'swap',12:'audit'}
const boardActions=Object.keys(verbs).map(Number)
const fields=new Set([4,6,13,14,15])
// Gifts retain ongoing effects without triggering play powers.
const gifts=[
 'No recovery. The displaced card stays in the discard pile.',
 'No trade or rearrangement. The gift stays in the target’s spot.',
 'No extra draw. Check for Hiker nearby.',
 'No extra play or draw.',
 'Double each eligible adjacent card once, even if Ref arrives as a gift.',
 'Zero printed stars. Protect adjacent teammates except Defenders.',
 'Count every occupied adjacent card. With three adjacent cards, Jockey earns three bonus stars.',
 'No inspection or hand transfer.',
 'No Rally. Three printed stars can still benefit from Ref.',
 'No request for a card.',
 'No removal. Ref can still double Skipper.',
 'No second gift.',
 'No guesses or theft. Check for an adjacent Hiker.',
 'Two printed stars. The gift replaces the target, even a stack. A later Chef play can build on it.',
 'Double the card in the opposite row of the same column if it has no other double.',
 'Gain two stars per adjacent card showing zero or one. Use printed values, even beside a doubled card.'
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
 if(i===5&&j!==5)codes.push('guard')
 if(i===0)codes.push('revive')
 if(i===1)codes.push('offer','move')
 if(i===2)codes.push(j===11?'supply':'dig')
 if(i===3&&j!==5)codes.push(j===3?'chain':'play')
 if(i===7&&j===9)codes.push('scout')
 if(i===7&&j===12)codes.push('count')
 if(i===9&&j===12)codes.push('track')
 if(i===10&&j===0)codes.push('seed')
 if(i===11){
  if(j===0)codes.push('seed')
  codes.push(fields.has(j)||j===5?'live':'skip')
 }
 if(i===12&&j===0)codes.push('repeat')
 return codes.join(' ')||'·'
}
for(const i of ids)for(const j of ids)for(const v of [true,false])assert.equal(bonus(i,j,v)+bonus(j,i,v),pair(i,j,v))
function rival(i,j){
 const out=[]
 if(i===0&&[10,11].includes(j))out.push('recover')
 if(i===5&&attacks.includes(j))out.push('block')
 if(i===7||i===9)out.push(i===7?'see':'ask')
 if(boardActions.includes(i)){
  out.push(verbs[i]+exposure(i,j))
  if(j===5&&i!==12)out.push('placed')
 }
 if(i===12&&[0,1,2,3,5,7,8,9,11,12].includes(j))out.push('track')
 // When the rival is the active attacker, show exposure on the row card.
 if(boardActions.includes(j))out.push('↓'+exposure(j,i))
 return out.join(' ')||'·'
}
const context=[4,6,15]
const costs=ids.map(i=>fixture(i,context))
assert.equal(costs[5],costs[12]-value[12])
// This four-card fixture has two empty corners, but neither touches the target.
for(const id of ids)assert.deepEqual(blockSpots(center(id,...context),1),[3,5])
const label=row=>row.map(i=>i==null?'–':stackSize(i)>1?'Chf×'+stackSize(i):tags[i]).join(' ')
const show=row=>label(row.slice(0,3))+' / '+label(row.slice(3))
const example=(title,before,after,why)=>[title,show(before),show(after),score(before)+' → '+score(after)+' ('+sign(score(after)-score(before))+')',why]
const remove=(row,s)=>row.map((x,k)=>k===s?null:x)
const openTeam=[4,6,0,null,null,null]
const fullTeam=[4,6,0,15,14,12]
const boxedIn=[0,6,4,null,2,null]
const guarded=[6,5,5,13,15,14]
assert.deepEqual(guarded.map((_,slot)=>isProtected(guarded,slot)),[true,false,false,false,true,true])
assert(!isProtected(remove(guarded,1),0))
assert.deepEqual(blockSpots(openTeam,1),[3,4,5])
assert.deepEqual(blockSpots(openTeam,null),[3,4,5])
assert.deepEqual(blockSpots(fullTeam,null),[])
assert.deepEqual(blockSpots(fullTeam,1),[])
assert.deepEqual(blockSpots(boxedIn,1),[3,5])
function block(row,target,slot){
 assert(!isProtected(row,target))
 assert(blockSpots(row,target).includes(slot))
 return row.map((id,k)=>k===slot?5:id)
}
const cases=[
 example('Ref at the hub',center(null,6,8,10),center(4,6,8,10),'One new body feeds Jockey. Ref doubles three local subtotals.'),
 example('Second whistle',[4,6,null,null,null,null],[4,6,4,null,null,null],'Another occupied adjacent card matters to Jockey. Another multiplier does not.'),
 example('Two Captains',center(14),center(14,null,null,14),'Facing Captains double one another. Put them side by side instead and both stay at two.'),
 example('Chef stack',center(13,15,null,14),center(pancakeId(2),15,null,14),'On a later turn, add one Chef for two more stars, doubled by Captain. Chef has two printed stars, so Hiker gets no bonus.'),
 example('Doctor fills a gap',[0,4,null,null,null,null],[0,4,8,null,null,null],'Recover Pickle from discard into the spot beside Ref. Pickle scores six without starting a Rally.'),
 example('Hiker threshold',center(15,13,null,14),center(15,13,5,14),'Block an attack beside Hiker to give him +2. Captain doubles Hiker’s whole subtotal.'),
 example('Remix trade',[4,8,null,null,null,null],[4,2,null,null,null,null],'After rearranging your team, take the rival’s Pickle into hand. Put Costco from your hand in his spot. Nobody draws or starts a Rally.'),
 example('Remix with blanks',[6,null,4,1,null,8],[6,4,8,1,null,null],'Use DJ to place Ref between two athletes. No play powers repeat.'),
 example('Audit through protection',guarded,remove(guarded,0),'A correct guess lets Spreadsheet take Jockey from beside Defender. Audit cannot be blocked.'),
 example('Unblocked Rally theft',center(6,4,15),center(null,4,15),'Jockey goes to the Rally winner’s hand. Doctor cannot retrieve him there. The winner must play him later to score him.'),
 example('Final replacement',[4,6,pancakeId(2),8,14,15],[4,6,2,8,14,15],'Discard both Chefs to put Costco in their spot. Costco gives no draw. His one printed star adds two to Hiker.'),
 example('Pass with a full team',fullTeam,fullTeam,'Start with one card, draw one and pass to keep both. If you still have a full team and two cards next turn, skip that draw.'),
 example('Open a path',guarded,remove(guarded,1),'Skipper can target the middle Defender even beside another Defender. Removing him exposes Jockey and Hiker. Captain stays protected.'),
 example('Block from a corner',boxedIn,block(boxedIn,1,3),'Skipper targets Jockey. Play a fresh Defender from hand in either open corner, even diagonally. This stops the attack, but Jockey is still a legal target next time.'),
 example('Block into a gap',openTeam,block(openTeam,1,4),'Play Defender from hand below Jockey. Defender now protects Jockey and adds an adjacent card to his doubled score.'),
 example('Full team • no block',fullTeam,remove(fullTeam,1),'Skipper targets Jockey. With no open spot you cannot block, even with Defender in hand. The attack opens a spot for a future block.'),
 example('Expensive gift',center(2,...context),center(6,...context),'Giving away Jockey beside Ref can hand the game to a rival.'),
 example('Gifted Spreadsheet',center(6,...context),center(12,...context),'No Audit occurs. Spreadsheet can still help an adjacent Hiker.')
]

// Reflection across either axis preserves scoring. Index each three-card row in base n.
// Evaluate one canonical representative under both reflections.
function census(){
 const tests=['Single cards only','No duplicates','Without Jockey','Without Jockey or Chef','Unique names, no Jockey','At most one Jockey','At most two Jockeys','Includes Defender']
 const stackTests=Array.from({length:cards[13].count},(_,i)=>({cap:i+1,points:-1,row:null}))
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
   // Extra Chefs never change a neighbor bonus. Put all available
   // extras on a doubled stack if present, otherwise on any Chef.
   const count=used[13]
   if(count){
    let slot=row.indexOf(13)
    for(let i=0;i<6;i++)if(row[i]===13&&row[(i+3)%6]===14){slot=i;break}
    const gain=row[(slot+3)%6]===14?4:2
    for(let i=count-1;i<stackTests.length;i++){
     const t=stackTests[i],extra=t.cap-count,total=points+gain*extra
     if(total<=t.points)continue
     t.row=row.slice()
     t.row[slot]=pancakeId(1+extra)
     t.points=total
     assert.equal(score(t.row),total)
    }
   }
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
 return table(['Constraint','Best ★','Example, top row / bottom row'],best.map(({points,row},i)=>[tests[i],points,label(row.slice(0,3))+' / '+label(row.slice(3))]))+'\n\n**Allow stacks.** Here the first column counts every physical Chef on the team, including singles. Each extra adds 2, or 4 across from Captain. No adjacent card changes its bonus when a stack grows. For each layout, putting all extra cards in one doubled stack if available gives the highest score. Chf×3 means three in one spot, built over three separate turns.\n\n'+table(['Chefs used','Best ★','Example, top row / bottom row'],stackTests.map(({cap,points,row})=>[cap,points,show(row)]))
}

const peak=[6,4,6,10,6,10]
// Check each explanation against both the card-by-card result and the
// score breakdown.
// Derive the examples independently, using the live printed values.
function worked(row,expected){
 const extra=bonuses(row)
 const result=row.map((id,k)=>id==null?0:getCard(id).stars+extra[k])
 assert.deepEqual(result,expected)
 const {base,boost,addition}=tally(row)
 assert.equal(score(row),base+boost+addition)
 return score(row)
}
const ref=value[4],jockey=value[6],pickle=value[8],curl=value[10],pancake=value[13],captain=value[14],hiker=value[15]
const overlap=worked(center(6,4,null,14),[ref,(jockey+2)*2,0,0,captain,0])
const refHub=worked(center(4,6,8,10),[(jockey+1)*2,ref,pickle*2,0,curl*2,0])
const captains=worked(center(14,null,null,14),[0,captain*2,0,0,captain*2,0])
const pancakes=worked(center(pancakeId(3),null,null,14),[0,(pancake+4)*2,0,0,captain,0])
const summit=(hiker+4)*2
const hikers=worked(center(15,0,2,14),[value[0],summit,value[2],0,captain,0])
const pad=[4,6,pancakeId(2),8,14,15],individual=[ref,(jockey+3)*2,pancake+2,pickle*2,captain,hiker]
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
const document=`# Des of All Trades · v32 matchup guide

[Unlimited hands](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=32) · [Six-card trial](https://alexqmcdonnell.github.io/des-game/?game=lineup&limit=6&ui=32) · [Rules](lineup.md) · [Scoring engine](lineup-cards.mjs) · [Generate this report](lineup-matrix.mjs)

The deck has **${n} types and ${copies} cards**. The pair tables use one card per spot and cover all ${n*n} ordered pairs. N/A marks the impossible Spreadsheet pair, as the deck contains just one.

## Which bonuses stack?

**Score each spot in any order. Add its own stack or adjacent card bonus to its printed stars, then double the subtotal at most once.** Check adjacent cards using their printed stars only. Each Jockey and Hiker counts its own qualifying adjacent cards. A Chef stack is an adjacent card with two printed stars. Two cards can both score from the same adjacent card. Count shared edges only and recalculate when a card moves or leaves.

| Power | How often it counts |
| --- | --- |
| Ref · Official Ruling | Each adjacent Jockey, Pickle or Skipper doubles its own subtotal. One Ref may help all three. |
| Captain · All Aboard | Double ★ for the Des directly above or below. If Ref already doubles that Des, Captain adds nothing. Two Refs also give only one double. |
| Jockey · Photo Finish | +1 to this Jockey per occupied edge. Two adjacent Jockeys each gain one. |
| Chef · Pancake Stack | +2 per extra Chef in this spot. Start with one Chef. On a later turn, add one Chef as your play, even with open spots. |
| Hiker · Summit | +2 to this Hiker per adjacent card with zero or one printed star. Check printed stars even when an adjacent card has been doubled. |

### The same total in every scoring order

| Left | Center | Right |
| --- | --- | --- |
| Ref **${individual[0]}** | Jockey **${individual[1]}** | Chef ×2 **${individual[2]}** |
| Pickle **${individual[3]}** | Captain **${individual[4]}** | Hiker **${individual[5]}** |

Jockey has three adjacent cards. Ref and Captain both reach him, so he scores **(${jockey} + 3) × 2 = ${individual[1]}**. The extra Chef adds two. Hiker gains nothing because both Chef and Captain show two printed stars. Ref also doubles Pickle.

The generator checks all **${orders}** scoring orders for this layout. Every order gives **${individual.join(' + ')} = ${padTotal} stars**.

| Arrangement | How to count | Team ★ |
| --- | --- | ---: |
| Ref between Jockey and Pickle, with Skipper below Ref | Jockey gets (${jockey} + 1) × 2 = ${(jockey+1)*2}. Pickle and Skipper each double their printed stars. Add Ref’s ${ref}. | ${refHub} |
| Ref left of Jockey, Captain below him, no other cards | Jockey scores (${jockey} + 2) × 2 = ${(jockey+2)*2}. Add Ref and Captain. | ${overlap} |
| Captain directly above Captain | They double each other once each. Both score 2 × 2 = 4. | ${captains} |
| Three Chefs stacked above Captain | The stack scores (${pancake} + 2 + 2) × 2 = ${(pancake+4)*2}. Add Captain’s two. | ${pancakes} |
| Hiker between Doctor and Costco, with Captain below Hiker | Hiker scores (${hiker} + 2 + 2) × 2 = ${summit}. Doctor and Costco add one each, Captain two. | ${hikers} |

**Draw one at the start of a regular turn unless your team is full and you hold at least two cards.** With zero or one card, always draw one on a regular turn. Powers still work normally.

**Defender plays like any Des.** Play him as your regular Des, with FastPass or as a final replacement, or keep him to block. You need an empty spot to block. If your hand holds only Defenders, you may pass even with gaps. Bartender can still give him as a gift, and DJ can put him on a rival team and Doctor can place him from discard into a gap.

**Play powers trigger when you play a Des on your own team during a regular turn, including FastPass.** A card taken into hand waits for a later play or reaction. A gift scores normally. A gifted Defender protects new adjacent cards. Moving Costco with DJ gives no extra draw. Doctor can recover a discarded Costco straight to an empty spot for no draw, or into hand for a later play that draws two. If there are no discards, Doctor gives nothing. Each correct Audit guess lets you take one teammate into hand from that rival if their team has a card, even a protected one. No guesses score stars.

**Refill once during regular play.** When a draw needs another card and the deck is empty, shuffle the discards into a new draw pile, even between Costco’s two draws. Finish the turn with whatever cards are available. If all teams are full at turn end, go straight to Final swap. Otherwise, use the refill at turn end if the deck is empty and the refill is still available. If the deck remains empty, fill remaining gaps with any card, even Defender, without stacking or play powers.

**Final swap.** When a turn ends with every team full, start to the left of the player whose turn just ended. Go clockwise once. Each player can swap two of their teammates, replace one with a card from hand, add one Chef from hand to a Chef stack, or keep their layout. Swap stacks intact. A replacement discards the entire outgoing spot. Stacking a Chef counts as the final play. No draws or play powers. Apply scoring effects after everyone decides.

## How to use the 3 × 2 layout

- **Reserve the two middle spots for a third adjacent card.** Each corner has two possible adjacent cards. Each middle spot has three. Try Ref in one middle spot with eligible teammates on three sides, or Hiker with several low cards.
- **Check both rows before using Captain.** If Ref already doubles Jockey, place Captain across from a different high card. DJ lets you swap positions as often as you like. Finish when ready.
- **Attack the middle of the formation.** Against Jockey–Ref–Jockey over Skipper–Jockey–Skipper, Skipper removes ${score(peak)-score(remove(peak,4))} stars by discarding the lower Jockey, ${score(peak)-score(remove(peak,1))} by discarding Ref and ${score(peak)-score(remove(peak,0))} by discarding the upper left Jockey. Count what the survivors lose.
- **Make a gift count.** With Ref, Jockey and Hiker around the target, replacing Jockey with Costco costs the rival ${costs[6]-costs[2]} stars. Costco gives them no draw. Skipper removes ${costs[6]} stars and opens a spot.
- **Choose between Skipper and Pickle.** Skipper discards the target, so Doctor can recover it. Pickle puts the prize into the winner’s hand, but a lost Rally exposes your own team. Block Skipper when the target is named. Block Rally before the first throw or accept the result.
- **Use FastPass to fill two gaps.** Play Disney, then another Des from hand. Resolve the second power and any blocks before drawing one for FastPass. For example, starting with four cards after your opening draw, play Disney and Costco, draw two for Costco and one for Disney, and finish with five. Each extra Disney can extend the chain. Resolve all extra plays, then draw once per extra play made. Skip a play to skip that Disney’s draw.
- **Time your Audit.** Watch for skipped draws and track how Costco, FastPass and Defender change hand sizes. Guess each rival’s hand size, then reveal all counts together. Resolve hits in guess order using those original counts. Take one Des from each correctly guessed rival’s team. Skip empty teams. Defender cannot block Audit. A miss affects only that rival.
- **Protect a key teammate.** Use Defender to block, or bring him onto your team with Doctor. Rivals must choose an unprotected teammate for DJ’s trade, Skipper, Bartender and Rally thefts. Audit bypasses protection. Defenders can always be targeted. Remove one to open a path to a valuable adjacent card.
- **Use a block to improve your team.** Play Defender into any gap beside Hiker for two extra stars before doubling. On a full team, you cannot block.

## Full teams

${census()}

The first table uses one card per spot. The second allows stacks. Both start with all ${assignments.toLocaleString('en-US')} layouts allowed by the copy counts below. Left-right and top-bottom reflections share a score. The script checks one representative of each of the ${classes.toLocaleString('en-US')} reflection classes. A quarter-turn would change Captain, so vertical and horizontal pairs stay distinct.

These ceilings measure scoring potential only. Getting these exact cards while rivals compete for them is a separate problem. The [historical v29 balance report](BALANCE-29.md) predates the changes to DJ, Doctor, Disney and Spreadsheet.

## Card key

${table(['Key','Des','Copies','★','Ability','Effect'],ids.map(i=>[tags[i],name(i),cards[i].count,value[i],cards[i].power,cards[i].condition.replace(' (Apply multiplication last.)','<br><small>(Apply multiplication last.)</small>')]))}

## 1 · Allies

Read from the **row ability** toward the **column teammate**. A number is the extra score that the row ability creates in an isolated pair. Add the reverse cell to count both abilities, including the diagonal twice for two copies. A vertical arrow restricts the bonus to the same column. A dot means no special interaction in that direction. Every occupied slot still contributes printed stars.

For example, Jockey → Ref earns +1 for an occupied edge. Ref → Jockey adds the same subtotal again, +${jockey+1}. Their pair scores ${score(center(6,4))}. With more adjacent cards, recompute the whole subtotal before applying one double. Pair bonuses cannot simply be summed across a full team. The generator checks both orientations of every pair against the live scorer.

${matrix(ally)}

The words describe timing and options. A sequence can take several turns.

- **guard** means a Defender on the team shields the column teammate from Attacks while they share an edge. Audit ignores this protection. This also applies to a gifted Defender. Two Defenders cannot protect each other.
- **hand** means a Defender kept in hand can block an attack on the column teammate if you have an empty spot. Decide whether to block a Rally before anyone throws.
- **revive** takes that Des from discard into hand or an empty spot on your team. Direct placement never stacks or triggers a play power. **seed** means a displaced card can become Doctor’s next pickup. **repeat** means Doctor can return a discarded Spreadsheet to hand so you can play him later for another Audit.
- **move** lets DJ rearrange your team first. **offer** means you can then place this card from hand on a rival’s team in exchange for an unprotected teammate or stack that goes into your hand. Neither transfer fires a play power. **play** lets Disney play that Des from hand. **chain** lets another Disney continue FastPass.
- **dig** draws two extra chances to find that Des. **supply** gives Bartender more gift options. In Bartender’s row, **live** marks gifts with ongoing scoring bonuses or protection. **skip** means the gift cannot activate a play power or block an attack. Every gift contributes its printed stars and counts as an adjacent card. Check the gift table before choosing.
- **scout** lets Contractor identify a second card for Diner to request later. **count** gives an exact snapshot for a future Audit. **track** requires adjusting the count after a transfer. Intervening plays can spoil both plans.

## 2 · Rivals

**Only DJ, Contractor, Pickle, Diner, Skipper and Bartender have Attacks.** Spreadsheet’s Audit bypasses all protection.

Read the **row as your Des** and the **column as a rival’s Des**. A move may need the rival card in hand, on the team or already discarded. A dot means neither direction has a specific interaction modeled here. Passive scoring still affects the race.

- **see** and **ask** target a card in hand. Block Contractor before revealing your hand. Otherwise Contractor sees the whole hand and chooses one card. Diner asks a rival with a nonempty hand for a Des by name. Block before answering. Otherwise give one copy if you have it, or a card of your choice if you don’t.
- **trade** puts a card from your hand into the column teammate’s spot. Take that teammate into hand. **cut** discards the column teammate. **duel** requires winning Rally first and sends the target to hand. Losing lets the rival choose one of yours. **audit** takes one teammate into hand from a rival whose hand size you guessed correctly. Defender cannot block Audit or protect a teammate against it. Each number here measures one team’s loss. **swap** discards the target and places the gift there. The gift scores normally without triggering a play power.
- The number after these verbs is the **largest removal loss in the adjacency test below**, before blocks or a replacement. **↓** shows the reverse exposure if the rival targets your row card. Two labels describe different plays. Never add them. A theft also gives its winner a card to use later.
- **block** means play Defender from hand into any empty spot. Full teams cannot block. Stop Rally before the first throw. Neither player may block the result. Stop DJ’s trade before the exchange. The rearrangement stands. Stop Skipper when the attacker chooses a teammate. For Bartender, wait until the attacker names the target and shows the replacement, then block before either card moves. Defender stays for zero printed stars without a replacement draw. **placed** means the targeted Defender is already on the team. He can always be targeted. Only a different Defender from hand can block.
- **recover** points to Doctor reclaiming a discard left by Skipper or Bartender. **track** marks a power that can alter hand counts beyond the usual draw and play.

${matrix(rival)}

### How much can a target cost?

Use one card per spot. Put the target at top center. Fill both top corners and the spot directly below the target, leaving both lower corners empty. Compare the engine score before and after clearing the target across every legal layout with an unprotected target, folding left-right mirrors and respecting the deck’s copy counts. The last column also checks protected targets because Audit can take them. The examples hit the high end for an unprotected target. The low end applies only to this test with three occupied adjacent cards. A lone Jockey is worth ${jockey}. Extra support elsewhere can make a removed multiplier redundant.

${table(['Target','Layouts','Alone','Low','High','Left, right and below at high','Audit high'],ids.map(i=>[name(i),ranges[i].layouts.toLocaleString('en-US'),value[i],ranges[i].min,ranges[i].max,label(ranges[i].example),auditRanges[i].max]))}

## 3 · Bartender’s gift table

Count single cards here. Replacing an actual stack removes every card in it. DJ moves stacks intact. Split them into individual cards only in a hand or discard pile.

The **row is your gift**. The **column is their displaced teammate**. The target sits at top center, with Ref to the left, Jockey to the right and Hiker directly below. The lower corners are empty. Numbers show **stars taken from the rival**. Positive helps you. Negative helps them. Assume no block. A rival holding Defender can use either empty corner. The numbers include changes to every adjacent card. No gift uses its play power.

**Resolve in order.** Choose a rival teammate to discard, then show the replacement from your hand. Let the rival block before moving either card. A block places Defender on their team, leaves the target in place and keeps the gift in the giver’s hand. Otherwise discard the target and place the gift there. Recount the team. A gifted Bartender cannot start a second exchange.

${matrix((gift,target)=>sign(costs[target]-costs[gift]))}

Giving Ref instead of Costco costs the rival ${costs[4]-costs[2]} fewer stars here. Ref doubles the adjacent Jockey. If that Jockey already has a boost, recheck the board before choosing. A gift that preserves an occupied edge also preserves Jockey’s bonus for that edge.

### How each Des works as a gift

${table(['Gift','Effect on the rival team'],ids.map(i=>[name(i),gifts[i]]))}

- **A gift can help two adjacent cards.** In this position, gifted Spreadsheet cannot steal a teammate. Jockey gains one for the occupied spot and Hiker gains two for a low adjacent card. The rival loses ${costs[6]-costs[12]} stars if Spreadsheet replaces Jockey.
- **A gifted Defender protects all three adjacent cards from Attacks.** In this layout he shields Ref, Jockey and Hiker immediately. Rivals can still target Defender himself. Audit can take any of them.
- **Steal now, play later.** Taking a gifted Costco into hand after a Rally or Audit grants no draw. Playing Costco on a later regular turn grants two extra cards. A final replacement grants none.

## 4 · Reproduce at the table

Read each row left to right, top row first. A slash separates the rows. A dash marks an empty slot. Changes isolate the team score, excluding anyone’s hand value, play powers and permanent stars.

${table(['Situation','Before','After','Team ★','Why'],cases)}

## Playtest decisions

1. **Give Jockey a stress test.** Use the same shuffled deck order and first player in both runs. Compare the current rules with a limit of one Jockey per team. Record the first player to get Jockey, the number each player kept, final standings and how often the limit strands a card. Compare the +1 rule against the former +2 rule in a separate trial with the same starting hands. The ceiling alone cannot establish a dominant strategy.
2. **Test whether Audit rewards memory or arithmetic.** Shuffle all 72 cards once. Starting with the first player, deal one card at a time clockwise until everyone has three. Drawing one card and playing one preserves that count. A full team with at least two cards in hand skips the draw, so passing keeps the count steady and replacing a teammate costs one card before powers. With a full team and one card, draw one and pass to keep two. Starting empty, draw only one. Costco adds two. FastPass spends one extra card and draws one back if a card is available after any refill. Count each extra Des’s power separately. Diner and Contractor change two hand counts. DJ trades one card for one, unless he takes a stack. Ask one group to track public actions and another to play casually. Compare correct guesses per rival and successful thefts. The [v22 playtests](LINEUP-BALANCE.md) required every guess to be right before any theft. Keep those results separate. Run \`node lineup-limit.mjs 768\` to compare the same 768 starting deals with unlimited hands and the six-card trial. A forced discard can narrow the next guess or give Doctor a new target.
3. **Measure the cost of attacking.** Log blocked and unblocked attacks separately, actual team stars lost on both sides, which teammate was replaced and whether stolen cards were ever played. Compare Pickle and Skipper on sparse and crowded teams. Count how often a stolen Des is played later, and how often Doctor recovers Skipper’s target. For Audit, record how many rival teams lost a card. For Rally, distinguish a blocked challenge from an accepted duel and record who won each duel.
4. **Check gift choices.** Record the score change from each replacement. Track how often a gift helps an adjacent scorer. Count blocked attempts separately.
5. **Test a comeback from an empty hand.** After a hand theft or a surprise block, check that a player starting empty draws one and can play or must pass with Defender. Track how often this leaves exactly one legal choice of Des and whether the choice of slot still feels meaningful.

Regenerate with \`node lineup-matrix.mjs\`. Scores are deterministic engine comparisons. Timing notes interpret the rules. This report assigns no probabilities or win rates to individual matchups.
`
writeFileSync(new URL('./LINEUP-MATRIX.md',import.meta.url),document)

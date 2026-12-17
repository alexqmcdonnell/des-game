// Run with node lineup-matrix.mjs. No random inputs or external dependencies.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {cards, score, plus, doubles, protectors} from './lineup-cards.mjs'

const ids=cards.map(c=>c.id)
const n=ids.length
assert(cards.every((c,i)=>c.id===i&&c.count===5))
const classes=(n**6+n**4+2*n**3)/4-n
const name=i=>cards[i].name.replace(/ Des$/,'')
const tags=['Doc','DJ','Cos','Dis','Ref','Def','Joc','Ins','Pic','Din','Cur','Bar','Aud','Pan','Cru','Hik','Pir']
assert.equal(n,tags.length)
const table=(head,rows)=>[head,head.map(()=> '---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n')
const matrix=f=>table(['↓ / →',...tags],ids.map(i=>[tags[i],...ids.map(j=>f(i,j))]))
const sign=n=>n>0?'+'+n:n<0?'−'+(-n):'0'
const center=(x,a=null,b=null,c=null)=>[a,x,b,null,c,null]
const pair=(i,j,v)=>score(v?center(i,null,null,j):center(i,j))-score(center(i))-score(center(j))
const fixture=(x,support)=>score(center(x,...support))-score(center(null,...support))
const value=ids.map(i=>fixture(i,[]))
assert.deepEqual(value,cards.map(c=>c.stars))

// A2 touches A1, A3 and B2. In isolation these three supports never touch
// each other. Reflecting left to right preserves verticality.
const ranges=ids.map(()=>({min:Infinity,max:-Infinity,example:null}))
let sets=0
for(const a of ids)for(const b of ids.slice(a))for(const c of ids){
 const support=[a,b,c]
 sets++
 for(const x of ids){
  const n=fixture(x,support),r=ranges[x]
  if(n>r.max){r.max=n;r.example=support}
  r.min=Math.min(n,r.min)
 }
}
const verbs={8:'duel',10:'cut',11:'swap',16:'take'}
const attacks=Object.keys(verbs).map(Number)
const fields=new Set([4,5,6,13,14,15])
const bonus=(i,j,v)=>doubles(i,j,v)?value[j]:plus(v?center(i,null,null,j):center(i,j),1)
function ally(i,j){
 const row=center(i,j)
 const side=bonus(i,j,false),vertical=bonus(i,j,true)
 const codes=[]
 if(side)codes.push('+'+side)
 if(side!==vertical)codes.push('↕+'+vertical)
 if(protectors(row,0).includes(1))codes.push('guard')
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
  if([2,12,16].includes(j))codes.push('gift')
 }
 if(i===16&&j===11)codes.push('supply')
 if(i===16&&j===12)codes.push('track')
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
  if(j===5)out.push('strip')
  if(j===12)out.push('bank')
 }
 if(i===12&&[0,2,3,5,7,8,9,11,16].includes(j))out.push('track')
 if(i===12&&attacks.includes(j))out.push('safe')
 // When the rival is the active attacker, show exposure on the row card.
 if(attacks.includes(j))out.push('↓'+ranges[i].max)
 if((j===7||j===9)&&i===5)out.push('exposed')
 return out.join(' ')||'·'
}
const context=[4,6,13]
const costs=ids.map(i=>fixture(i,context))
const label=row=>row.map(i=>i==null?'–':tags[i]).join(' ')
const example=(title,before,after,why)=>[title,label(before),label(after),score(before)+' → '+score(after)+' ('+sign(score(after)-score(before))+')',why]
const remove=(row,s)=>row.map((x,k)=>k===s?null:x)
const defense=[5,6,4,null,5,null]
const cases=[
 example('Ref at the hub',center(null,6,8,10),center(4,6,8,10),'One new body feeds Jockey. Ref also doubles three printed values.'),
 example('Second whistle',[4,6,null,null,null,null],[4,6,4,null,null,null],'Another occupied neighbor matters to Jockey. Another multiplier does not.'),
 example('Two Cruises',center(14),center(14,null,null,14),'Facing Cruises double one another. Put them side by side instead and both stay at two.'),
 example('Pancake chain',center(13,13,13),center(13,13,13,13),'Each end of the new edge scores. A second Pancake is not just a cheap filler.'),
 example('Hiker threshold',center(15,13,null,14),center(15,13,6,14),'Cruise doubles Hiker’s printed stars. Jockey triggers Summit because its printed three beats two.'),
 example('Remix with blanks',[6,null,4,1,null,8],[6,4,8,1,null,null],'Move the same cards. Ref can double two teammates once it moves to the middle. No one replays an entry power.'),
 example('Unblocked Pirate',center(6,4,15),center(null,4,15),'Jockey goes to the attacker’s hand. Doctor cannot retrieve him there. The attacker needs a later play to score him.'),
 example('Pirate on your team',center(null,13,6),center(16,13,6),'Pirate adds zero printed stars. Pancake and Jockey both count him, even if the theft is blocked.'),
 example('Let Takeout land',defense,remove(defense,1),'Lose the middle Jockey. Both Defenders survive.'),
 example('Block with A1',defense,remove(defense,0),'Pay the actual lost team score, including Jockey’s lost neighbor. A hand block instead preserves the whole team.'),
 example('Expensive gift',center(2,...context),center(6,...context),'Overwriting a zero with Jockey can hand the game to a rival.'),
 example('Silent zero',center(6,...context),center(12,...context),'Audit never fires on a gift. The replacement still feeds its neighbors.')
]

// Reflection across either axis preserves scoring. Index each three-card row in base n.
// Evaluate one canonical representative under both reflections.
function census(){
 const tests=['All five copies allowed','No duplicates','Without Jockey','Without Jockey or Pancake','Unique names, no Jockey','At most one Jockey','At most two Jockeys','Includes Pirate']
 const best=tests.map(()=>({points:-1,row:null}))
 let legal=0
 const seen=new Set()
 const row=[0,0,0,0,0,0]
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
   if(a===b&&a===c&&a===d&&a===e&&a===f)continue
   row[3]=d;row[4]=e;row[5]=f
   legal++
   const points=score(row)
   if(best.every(x=>points<=x.points))continue
   seen.clear()
   for(const id of row)seen.add(id)
   const unique=seen.size===6,noJ=!seen.has(6)
   const jockeys=row.filter(x=>x===6).length
   const hits=[true,unique,noJ,noJ&&!seen.has(13),unique&&noJ,jockeys<=1,jockeys<=2,seen.has(16)]
   for(let k=0;k<hits.length;k++)if(hits[k]&&points>best[k].points)best[k]={points,row:row.slice()}
  }
 }
 assert.equal(legal,classes)
 return table(['Constraint','Best ★','Example A1 A2 A3 / B1 B2 B3'],best.map(({points,row},i)=>[tests[i],points,label(row.slice(0,3))+' / '+label(row.slice(3))]))
}

const peak=[6,4,6,15,6,15]
const stack=[6,4,6,6,6,6]
const document=`# Dream Team · matchup guide

[Rules](lineup.md) · [Scoring engine](lineup-cards.mjs) · [Generate this report](lineup-matrix.mjs)

## What changes a decision?

- **Attack the middle of the formation.** Against Jockey–Ref–Jockey over Hiker–Jockey–Hiker, Curling removes ${score(peak)-score(remove(peak,4))} stars by discarding B2, ${score(peak)-score(remove(peak,1))} by discarding the zero-star Ref and ${score(peak)-score(remove(peak,0))} by discarding A1. Count what the survivors lose.
- **Spread the boosts around.** Ref beside Jockey adds ${pair(4,6,false)} stars beyond their printed values. Cruise under that same Jockey adds only ${score(center(6,4,null,14))-score(center(6,4))} stars total. Cruise brings two printed stars. Filling an edge adds ${bonus(6,14,true)} more for Jockey. The printed three can double only once.
- **Make a gift count.** With Ref, Jockey and Pancake around the target, replacing Jockey with Costco costs the rival ${costs[6]-costs[2]} stars. Curling removes ${costs[6]}. Bartender leaves the slot filled, which can preserve a game-ending full table.
- **Time the theft.** Pirate and Curling can both remove the rival’s B2 Jockey. Pirate keeps him in hand, out of Doctor’s reach, and Curling contributes two printed stars. With no turn left to use the stolen card, check the points your own placement creates before choosing.
- **Protect the right score.** A block can cost more stars than the attack. Removing Spreadsheet never erases its Audit points. A Defender beside it might be worth more alive.

## Full teams

${census()}

Each example is a possible arrangement of the physical cards. The search covers all ${n}⁶ assignments except the ${n} that need six identical cards. Left-right and top-bottom reflections share a score. The script checks one representative of each of the ${classes.toLocaleString('en-US')} reflection classes. A quarter-turn would change Cruise, so vertical and horizontal pairs stay distinct.

These ceilings exclude permanent Audit points. They measure scoring potential only. Five Jockeys with a Ref in A2 score ${score(stack)}. Replacing both lower corners with Hikers brings that to ${score(peak)}. Each Hiker gains two stars from each neighboring Jockey, while Jockey still scores for a filled slot. Getting these exact cards while three rivals compete for them is a separate problem. Run [the simulation script](lineup-test.mjs) for bot game outcomes.

## Card key

${table(['Key','Des','★','Ability','Effect'],ids.map(i=>[tags[i],name(i),value[i],cards[i].power,cards[i].condition]))}

## 1 · Allies

Read from the **row ability** toward the **column teammate**. A number is the extra score that the row ability creates in an isolated pair. Add the reverse cell to count both abilities, including the diagonal twice for two copies. A vertical arrow restricts the bonus to the same column. A dot means no special interaction in that direction. Every occupied slot still contributes printed stars.

For example, Ref → Jockey gives +3 to Jockey. Jockey → Ref earns another +${bonus(6,4,false)} for an occupied edge. Their pair scores ${score(center(6,4))}. When several cards try to double one teammate, count the printed bonus only once. The generator checks both orientations of every pair against the live scorer.

${matrix(ally)}

The words describe timing and options. A sequence can take several turns.

- **guard** means an adjacent Defender can discard himself to stop one board attack. **hedge** means a spare Defender can cover a lost Rally.
- **revive** takes that Des from discard into hand. **seed** means a displaced card can become Doctor’s next pickup. **repeat** means Doctor can reclaim a discarded Spreadsheet and a later play can bank another Audit.
- **move** lets DJ reposition a scorer, multiplier, recipient or guard without triggering another entry effect. **play** lets Disney play that teammate immediately from hand. **cap** means a second Disney cannot authorize a third play.
- **dig** draws three extra chances to find that Des. **supply** gives Bartender more gift options. **gift** marks three zero-star cards with no passive scoring ability. They may still feed other scorers.
- **scout** lets Home Inspector identify a second card for Dinner to request later. **count** gives an exact snapshot for a future Audit. **track** requires adjusting the count after a transfer. Intervening plays can spoil both plans.

## 2 · Rivals

Read the **row as your Des** and the **column as a rival’s Des**. A move may need the rival card in hand, on the team or already discarded. A dot means neither direction has a specific interaction modeled here. Passive scoring still affects the race.

- **see** and **ask** target a card in hand. Home Inspector sees the whole hand and chooses one. Dinner must name it first. **!** and **exposed** flag a way to take a hidden Defender before attacking.
- **cut** discards the column teammate. **take** moves that teammate into your hand without a duel. Both can be blocked. **duel** requires winning Rally first and sends the target to hand. Losing lets the rival choose one of yours. **swap** replaces the target with a gift and discards the displaced card.
- The number after these verbs is the **largest removal loss in the neighborhood test below**, before blocks or a replacement. **↓** shows the reverse exposure if the rival attacks your row card. Two labels describe different plays. Never add them. A theft also gives its winner a card to use later.
- **block** requires a Defender in hand or beside the chosen target. **strip** targets Defender himself. Another Defender may intervene. A board block sacrifices its own slot. A hand block spends a card without a replacement.
- **recover** points to Doctor reclaiming a discard left by a block or attack. **bank** and **safe** mark permanent Audit stars, which survive attacks. **track** marks a power that can alter hand counts beyond the usual play and draw.

${matrix(rival)}

### How much can a target cost?

Put the target at A2. Fill A1, A3 and B2, leaving both lower corners empty. Compare the engine score before and after clearing A2 across ${sets.toLocaleString('en-US')} distinct neighborhoods per target, folding left-right mirrors. The examples hit the high end. The low end applies only to this test with three occupied neighbors. A lone Jockey is worth three. Extra support elsewhere can make a removed multiplier redundant.

${table(['Target','Alone','Low','High','A1 A3 B2 at high'],ids.map(i=>[name(i),value[i],ranges[i].min,ranges[i].max,label(ranges[i].example)]))}

## 3 · Bartender’s gift table

The **row is your gift**. The **column is their displaced teammate**. In this one position A1 is Ref, A3 is Jockey, B2 is Pancake and A2 is the target. The lower corners are empty. Numbers show **stars taken from the rival**. Positive helps you. Negative helps them. No entry power fires on a gift. This assumes they decline or cannot block.

${matrix((gift,target)=>sign(costs[target]-costs[gift]))}

Giving a zero-star Ref instead of a zero-star Costco costs the rival ${costs[4]-costs[2]} fewer stars here. Ref doubles the neighboring Jockey. If that Jockey already has a boost, recheck the board before choosing. A gift that preserves an occupied edge also preserves Jockey’s bonus for that edge.

## 4 · Reproduce at the table

Each layout lists A1 A2 A3 followed by B1 B2 B3. A dash marks an empty slot. Changes isolate the team score, excluding anyone’s hand value, entry powers and permanent stars.

${table(['Situation','Before','After','Team ★','Why'],cases)}

## Playtest decisions

1. **Give Jockey a stress test.** Keep the deck and starter piles fixed. Compare the current rules with a limit of one Jockey per team. Record the first player to get Jockey, the number each player kept, final standings and how often the limit strands a card. Compare the +1 rule against the former +2 rule in a separate trial with the same starting hands. The ceiling alone cannot establish a dominant strategy.
2. **Test whether Audit rewards memory or arithmetic.** Everyone starts with three. An ordinary turn preserves that count. Costco adds three, Disney usually spends one extra, and a successful hand transfer changes two counts. Ask one group to track public actions and another to play casually. Count hits and repeated Audits. If accurate tracking reliably produces six stars, decide whether the family game should reward that bookkeeping.
3. **Measure the cost of attacking.** Log blocked and unblocked attacks separately, actual team stars lost on both sides, whether a replacement ended the game and whether stolen cards were ever played. Compare Pirate and Curling early and in the last round. Count how often a Pirate theft becomes a later play, and how often Doctor recovers Curling’s target. For Rally, record who won the duel separately from whether Defender prevented the theft.
4. **Test a comeback from an empty hand.** After a hand theft or a surprise block, check that a player starting empty draws one and can act. Track how often this leaves exactly one legal choice of Des and whether the choice of slot still feels meaningful.

Regenerate with \`node lineup-matrix.mjs\`. Scores are deterministic engine comparisons. Timing notes interpret the rules. This report assigns no probabilities or win rates to individual matchups.
`
writeFileSync(new URL('./LINEUP-MATRIX.md',import.meta.url),document)

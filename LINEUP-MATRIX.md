# Dream Team · matchup guide

[Rules](lineup.md) · [Scoring engine](lineup-cards.mjs) · [Generate this report](lineup-matrix.mjs)

## Which bonuses stack?

**Score each card in any order. Add its own neighbor bonuses to its printed stars, then double the subtotal at most once.** Check neighbors using their printed stars only. Each Jockey, Pancake and Hiker counts its own qualifying neighbors. Two cards can both score from the same neighbor. Count shared edges only and recalculate when a card moves or leaves.

| Power | How often it counts |
| --- | --- |
| Ref · Official Ruling | Each adjacent Jockey, Pickleball or Curling doubles its own subtotal. One Ref may help all three. |
| Cruise · All Aboard | Double the Des directly above or below. If Ref already doubles that Des, Cruise adds nothing. Two Refs also give only one double. |
| Jockey · Photo Finish | +1 to this Jockey per occupied edge. Two adjacent Jockeys each gain one. |
| Pancake · Breakfast Stack | +2 to this Pancake per neighbor with zero or one printed star. A pair of Pancakes each earns two from the shared edge. |
| Hiker · Summit | +2 to this Hiker per neighbor with three printed stars. Jockey still has two printed stars even when he scores ten. |

### The same total in every scoring order

| Left | Center | Right |
| --- | --- | --- |
| Ref **0** | Jockey **10** | Curling **3** |
| Pancake **3** | Cruise **2** | Hiker **4** |

Jockey has three neighbors. Ref and Cruise both reach him, so he scores **(2 + 3) × 2 = 10**. Pancake gains two beside Ref’s printed zero. Hiker gains two beside Curling’s printed three. Ref and Curling are two spots apart.

The generator checks all **720** scoring orders for this layout. Every order gives **0 + 10 + 3 + 3 + 2 + 4 = 22**. Two Audit hits add four permanent stars for **26**. Audit stars never double.

| Arrangement | How to count | Team ★ |
| --- | --- | ---: |
| Ref between Jockey and Pickleball, with Curling below Ref | Jockey gets (2 + 1) × 2 = 6. Pickleball and Curling each get 3 × 2 = 6. | 18 |
| Ref left of Jockey, Cruise below him, no other cards | Jockey has two neighbors and scores (2 + 2) × 2 = 8. Cruise adds two. | 10 |
| Cruise directly above Cruise | They double each other once each. Both score 2 × 2 = 4. | 8 |
| Pancake, Pancake, Costco in one row | Left Pancake scores 1 + 2 = 3. Middle Pancake scores 1 + 2 + 2 = 5. Costco scores zero. | 8 |
| Hiker between Curling and Pickleball, with Cruise below Hiker | Hiker scores (2 + 2 + 2) × 2 = 12. Curling and Pickleball add three each, Cruise two. | 20 |

**Play powers only trigger when you play a Des from your hand onto your own team.** A card taken into hand waits for that play. A gift scores normally. A gifted Defender cannot block. Moving Costco with DJ gives no extra draw. If Doctor later recovers Costco and you play him onto your own team, draw three extra cards. Audit stars survive movement and removal. Once the deck runs out and the current turn ends, skip all play powers while filling the remaining spots.

## How to use the 3 × 2 layout

- **Reserve the two middle spots for a third neighbor.** Each corner has two possible neighbors. Each middle spot has three. Try Ref in one middle spot with eligible teammates on three sides, or Pancake with several low cards.
- **Check both rows before using Cruise.** If Ref already doubles Jockey, place Cruise across from a different high card. DJ gives you 30 seconds to swap positions. When time runs out, the current layout locks.
- **Attack the middle of the formation.** Against Jockey–Ref–Jockey over Curling–Jockey–Curling, Curling removes 10 stars by discarding the lower Jockey, 16 by discarding the zero-star Ref and 8 by discarding the upper left Jockey. Count what the survivors lose.
- **Make a gift count.** With Ref, Jockey and Pancake around the target, replacing Jockey with Costco costs the rival 8 stars. Costco gives them no draw. Curling removes 11 stars and opens a spot.
- **Time Officer’s Protect.** Officer and Curling can both remove the rival’s lower Jockey. Officer keeps him in hand, out of Doctor’s reach, and Curling contributes three printed stars. Compare the value of a later play with the stars Curling contributes immediately.
- **Leave room to block.** If you hold Defender, keep a gap beside a key scorer. Filling its last adjacent gap while other spots remain open can leave that scorer exposed. A full team may replace a neighbor to block.

## Full teams

| Constraint | Best ★ | Example, top row / bottom row |
| --- | --- | --- |
| All five copies allowed | 36 | Ref Joc Joc / Joc Joc Ref |
| No duplicates | 30 | Ref Joc Cru / Pic Hik Cur |
| Without Jockey | 30 | Doc Pan Pan / Pan Pan Pan |
| Without Jockey or Pancake | 30 | Pic Ref Pic / Hik Pic Hik |
| Unique names, no Jockey | 26 | Pic Ref Pan / Hik Cur Cru |
| At most one Jockey | 30 | Doc Pan Pan / Pan Pan Pan |
| At most two Jockeys | 32 | Ref Joc Pic / Pic Joc Ref |
| Includes Officer | 30 | Joc Ref Joc / Joc Joc Off |

Each example is a possible arrangement of the physical cards. The search covers all 17⁶ assignments except the 17 that need six identical cards. Left-right and top-bottom reflections share a score. The script checks one representative of each of the 6,057,712 reflection classes. A quarter-turn would change Cruise, so vertical and horizontal pairs stay distinct.

These ceilings exclude permanent Audit points. They measure scoring potential only. Five Jockeys with a Ref at top center score 34. Four Jockeys with Refs in opposite corners score 36. Each middle Jockey scores (2 + 3) × 2 = 10 and each corner Jockey scores (2 + 2) × 2 = 8. Getting these exact cards while three rivals compete for them is a separate problem. Run [the simulation script](lineup-test.mjs) for bot game outcomes.

## Card key

| Key | Des | ★ | Ability | Effect |
| --- | --- | --- | --- | --- |
| Doc | Doctor | 1 | Resuscitate | Take a discard into hand. If none, draw 1. |
| DJ | DJ | 1 | Remix | You have 30 seconds to rearrange your team. |
| Cos | Costco | 0 | Buy in Bulk | Draw 3 extra cards. |
| Dis | Disney | 1 | FastPass | Play one more Des. No extra FastPass. |
| Ref | Ref | 0 | Official Ruling | Double adjacent Jockey, Pickleball and Curling. |
| Def | Defender | 0 | Not Today | Play beside the target to block once. Stay there. |
| Joc | Jockey | 2 | Photo Finish | +1 per adjacent teammate. |
| Ins | Home Inspector | 1 | Inspection | See a rival’s hand. Take 1 card. |
| Pic | Pickleball | 3 | Rally | Rock, paper, scissors. Win twice to steal. |
| Din | Dinner | 2 | Gluten-free Menu | Ask a rival for a Des. Take 1 if they have it. |
| Cur | Curling | 3 | Takeout | Discard 1 rival teammate. |
| Bar | Bartender | 1 | On the House | Replace a rival Des with a gift. No play power. |
| Aud | Spreadsheet | 0 | Audit | Guess each rival’s hand size. Bank +2 per hit. |
| Pan | Pancake | 1 | Breakfast Stack | +2 per adjacent Des worth 0 or 1. |
| Cru | Cruise | 2 | All Aboard | Double the Des directly above or below. |
| Hik | Hiker | 2 | Summit | +2 per adjacent 3-star Des. |
| Off | Officer | 0 | Protect | Steal a rival teammate into your hand. |

## 1 · Allies

Read from the **row ability** toward the **column teammate**. A number is the extra score that the row ability creates in an isolated pair. Add the reverse cell to count both abilities, including the diagonal twice for two copies. A vertical arrow restricts the bonus to the same column. A dot means no special interaction in that direction. Every occupied slot still contributes printed stars.

For example, Jockey → Ref earns +1 for an occupied edge. Ref → Jockey adds the same subtotal again, +3. Their pair scores 6. With more neighbors, recompute the whole subtotal before applying one double. Pair bonuses cannot simply be summed across a full team. The generator checks both orientations of every pair against the live scorer.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Ins | Pic | Din | Cur | Bar | Aud | Pan | Cru | Hik | Off |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive |
| DJ | · | · | · | · | move | · | move | · | move | · | move | · | · | move | move | move | · |
| Cos | dig | dig | dig | dig | dig | dig | dig | dig | dig | dig | dig | supply | dig | dig | dig | dig | dig |
| Dis | play | play | play | cap | play | play | play | play | play | play | play | play | play | play | play | play | play |
| Ref | · | · | · | · | · | · | +3 | · | +3 | · | +3 | · | · | · | · | · | · |
| Def | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand |
| Joc | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 |
| Ins | · | · | · | · | · | · | · | · | · | scout | · | · | count | · | · | · | · |
| Pic | · | · | · | · | · | hedge | · | · | · | · | · | · | · | · | · | · | · |
| Din | · | · | · | · | · | · | · | · | · | · | · | · | track | · | · | · | · |
| Cur | seed | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Bar | seed skip | skip | skip | skip | live | skip | live | skip | skip | skip | skip | skip | skip | live | live | live | skip |
| Aud | repeat | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Pan | +2 | +2 | +2 | +2 | +2 | +2 | · | +2 | · | · | · | +2 | +2 | +2 | · | · | +2 |
| Cru | ↕+1 | ↕+1 | · | ↕+1 | · | · | ↕+3 | ↕+1 | ↕+3 | ↕+2 | ↕+3 | ↕+1 | · | ↕+1 | ↕+2 | ↕+2 | · |
| Hik | · | · | · | · | · | · | · | · | +2 | · | +2 | · | · | · | · | · | · |
| Off | · | · | · | · | · | · | · | · | · | · | · | supply | track | · | · | · | · |

The words describe timing and options. A sequence can take several turns.

- **hand** means a Defender in hand could save the column teammate if there is a legal spot. **hedge** means holding Defender gives you the same option after a lost Rally.
- **revive** takes that Des from discard into hand. **seed** means a displaced card can become Doctor’s next pickup. **repeat** means Doctor can reclaim a discarded Spreadsheet and a later play can bank another Audit.
- **move** lets DJ reposition a scorer, multiplier or recipient without triggering a play power. **play** lets Disney play that teammate immediately from hand. **cap** means a second Disney cannot authorize a third play.
- **dig** draws three extra chances to find that Des. **supply** gives Bartender more gift options. In Bartender’s row, **live** marks gifts with ongoing scoring bonuses. **skip** means the gift’s play power is skipped. Every gift contributes its printed stars and counts as a neighbor. Check the gift table before choosing.
- **scout** lets Home Inspector identify a second card for Dinner to request later. **count** gives an exact snapshot for a future Audit. **track** requires adjusting the count after a transfer. Intervening plays can spoil both plans.

## 2 · Rivals

Read the **row as your Des** and the **column as a rival’s Des**. A move may need the rival card in hand, on the team or already discarded. A dot means neither direction has a specific interaction modeled here. Passive scoring still affects the race.

- **see** and **ask** target a card in hand. Home Inspector sees the whole hand and chooses one. Dinner must name it first. **!** and **exposed** flag a way to take a hidden Defender before attacking.
- **cut** discards the column teammate. **take** moves that teammate into your hand without a duel. Both can be blocked. **duel** requires winning Rally first and sends the target to hand. Losing lets the rival choose one of yours. **swap** discards the target and places the gift there. The gift scores normally without triggering a play power.
- The number after these verbs is the **largest removal loss in the neighborhood test below**, before blocks or a replacement. **↓** shows the reverse exposure if the rival attacks your row card. Two labels describe different plays. Never add them. A theft also gives its winner a card to use later.
- **block** means play Defender from hand in an empty spot sharing an edge with the target. If other spots are empty but none touch the target, no block is possible. Only a full team may discard a neighbor and put Defender in its place. He stays for zero printed stars with no replacement draw. **placed** means the targeted Defender is already on the team and cannot block. A new block always requires a Defender from hand.
- **recover** points to Doctor reclaiming a discard left by a block or attack. **bank** and **safe** mark permanent Audit stars, which survive attacks. **track** marks a power that can alter hand counts beyond the usual play and draw.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Ins | Pic | Din | Cur | Bar | Aud | Pan | Cru | Hik | Off |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | · | · | · | · | · | recover | · | · | ↓7 | · | recover ↓7 | recover ↓7 | · | · | · | · | ↓7 |
| DJ | · | · | · | · | · | · | · | · | ↓7 | · | ↓7 | ↓7 | · | · | · | · | ↓7 |
| Cos | · | · | · | · | · | · | · | · | ↓6 | · | ↓6 | ↓6 | · | · | · | · | ↓6 |
| Dis | · | · | · | · | · | · | · | · | ↓7 | · | ↓7 | ↓7 | · | · | · | · | ↓7 |
| Ref | · | · | · | · | · | · | · | · | ↓12 | · | ↓12 | ↓12 | · | · | · | · | ↓12 |
| Def | · | · | · | · | · | · | · | exposed | block ↓6 | exposed | block ↓6 | block ↓6 | · | · | · | · | block ↓6 |
| Joc | · | · | · | · | · | · | · | · | ↓12 | · | ↓12 | ↓12 | · | · | · | · | ↓12 |
| Ins | see | see | see | see | see | see! | see | see | see ↓7 | see | see ↓7 | see ↓7 | see | see | see | see | see ↓7 |
| Pic | duel7 | duel7 | duel6 | duel7 | duel12 | duel6 placed | duel12 | duel7 | duel10 ↓10 | duel6 | duel10 ↓10 | duel7 ↓10 | duel6 bank | duel14 | duel8 | duel12 | duel6 ↓10 |
| Din | ask | ask | ask | ask | ask | ask! | ask | ask | ask ↓6 | ask | ask ↓6 | ask ↓6 | ask | ask | ask | ask | ask ↓6 |
| Cur | cut7 | cut7 | cut6 | cut7 | cut12 | cut6 placed | cut12 | cut7 | cut10 ↓10 | cut6 | cut10 ↓10 | cut7 ↓10 | cut6 bank | cut14 | cut8 | cut12 | cut6 ↓10 |
| Bar | swap7 | swap7 | swap6 | swap7 | swap12 | swap6 placed | swap12 | swap7 | swap10 ↓7 | swap6 | swap10 ↓7 | swap7 ↓7 | swap6 bank | swap14 | swap8 | swap12 | swap6 ↓7 |
| Aud | track | · | track | track | · | track | · | track | track safe ↓6 | track | safe ↓6 | track safe ↓6 | · | · | · | · | track safe ↓6 |
| Pan | · | · | · | · | · | · | · | · | ↓14 | · | ↓14 | ↓14 | · | · | · | · | ↓14 |
| Cru | · | · | · | · | · | · | · | · | ↓8 | · | ↓8 | ↓8 | · | · | · | · | ↓8 |
| Hik | · | · | · | · | · | · | · | · | ↓12 | · | ↓12 | ↓12 | · | · | · | · | ↓12 |
| Off | take7 | take7 | take6 | take7 | take12 | take6 placed | take12 | take7 | take10 ↓6 | take6 | take10 ↓6 | take7 ↓6 | take6 bank | take14 | take8 | take12 | take6 ↓6 |

### How much can a target cost?

Put the target at top center. Fill both top corners and the spot directly below the target, leaving both lower corners empty. Compare the engine score before and after clearing the target across 2,601 distinct neighborhoods per target, folding left-right mirrors. The examples hit the high end. The low end applies only to this test with three occupied neighbors. A lone Jockey is worth two. Extra support elsewhere can make a removed multiplier redundant.

| Target | Alone | Low | High | Left, right and below at high |
| --- | --- | --- | --- | --- |
| Doctor | 1 | 1 | 7 | Pan Pan Pan |
| DJ | 1 | 1 | 7 | Pan Pan Pan |
| Costco | 0 | 0 | 6 | Pan Pan Pan |
| Disney | 1 | 1 | 7 | Pan Pan Pan |
| Ref | 0 | 0 | 12 | Joc Joc Joc |
| Defender | 0 | 0 | 6 | Pan Pan Pan |
| Jockey | 2 | 5 | 12 | Ref Joc Joc |
| Home Inspector | 1 | 1 | 7 | Pan Pan Pan |
| Pickleball | 3 | 3 | 10 | Ref Hik Hik |
| Dinner | 2 | 2 | 6 | Joc Joc Cru |
| Curling | 3 | 3 | 10 | Ref Hik Hik |
| Bartender | 1 | 1 | 7 | Pan Pan Pan |
| Spreadsheet | 0 | 0 | 6 | Pan Pan Pan |
| Pancake | 1 | 1 | 14 | Pan Pan Cru |
| Cruise | 2 | 2 | 8 | Joc Joc Joc |
| Hiker | 2 | 2 | 12 | Pic Pic Cru |
| Officer | 0 | 0 | 6 | Pan Pan Pan |

## 3 · Bartender’s gift table

The **row is your gift**. The **column is their displaced teammate**. The target sits at top center, with Ref to the left, Jockey to the right and Pancake directly below. The lower corners are empty. Numbers show **stars taken from the rival**. Positive helps you. Negative helps them. In this layout the two open spots are diagonal to the target, so a block is impossible. The numbers include changes to every neighbor. No gift uses its play power.

**Resolve in order.** In other layouts, check for a legal Defender placement before moving either card. A successful block adds Defender beside the target, leaves the target in place and keeps the gift in the giver’s hand. Otherwise discard the target and place the gift there. Recount the team. A gifted Bartender cannot start a second exchange.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Ins | Pic | Din | Cur | Bar | Aud | Pan | Cru | Hik | Off |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | 0 | 0 | −1 | 0 | +2 | −1 | +7 | 0 | +3 | −1 | +3 | 0 | −1 | +4 | 0 | −1 | −1 |
| DJ | 0 | 0 | −1 | 0 | +2 | −1 | +7 | 0 | +3 | −1 | +3 | 0 | −1 | +4 | 0 | −1 | −1 |
| Cos | +1 | +1 | 0 | +1 | +3 | 0 | +8 | +1 | +4 | 0 | +4 | +1 | 0 | +5 | +1 | 0 | 0 |
| Dis | 0 | 0 | −1 | 0 | +2 | −1 | +7 | 0 | +3 | −1 | +3 | 0 | −1 | +4 | 0 | −1 | −1 |
| Ref | −2 | −2 | −3 | −2 | 0 | −3 | +5 | −2 | +1 | −3 | +1 | −2 | −3 | +2 | −2 | −3 | −3 |
| Def | +1 | +1 | 0 | +1 | +3 | 0 | +8 | +1 | +4 | 0 | +4 | +1 | 0 | +5 | +1 | 0 | 0 |
| Joc | −7 | −7 | −8 | −7 | −5 | −8 | 0 | −7 | −4 | −8 | −4 | −7 | −8 | −3 | −7 | −8 | −8 |
| Ins | 0 | 0 | −1 | 0 | +2 | −1 | +7 | 0 | +3 | −1 | +3 | 0 | −1 | +4 | 0 | −1 | −1 |
| Pic | −3 | −3 | −4 | −3 | −1 | −4 | +4 | −3 | 0 | −4 | 0 | −3 | −4 | +1 | −3 | −4 | −4 |
| Din | +1 | +1 | 0 | +1 | +3 | 0 | +8 | +1 | +4 | 0 | +4 | +1 | 0 | +5 | +1 | 0 | 0 |
| Cur | −3 | −3 | −4 | −3 | −1 | −4 | +4 | −3 | 0 | −4 | 0 | −3 | −4 | +1 | −3 | −4 | −4 |
| Bar | 0 | 0 | −1 | 0 | +2 | −1 | +7 | 0 | +3 | −1 | +3 | 0 | −1 | +4 | 0 | −1 | −1 |
| Aud | +1 | +1 | 0 | +1 | +3 | 0 | +8 | +1 | +4 | 0 | +4 | +1 | 0 | +5 | +1 | 0 | 0 |
| Pan | −4 | −4 | −5 | −4 | −2 | −5 | +3 | −4 | −1 | −5 | −1 | −4 | −5 | 0 | −4 | −5 | −5 |
| Cru | 0 | 0 | −1 | 0 | +2 | −1 | +7 | 0 | +3 | −1 | +3 | 0 | −1 | +4 | 0 | −1 | −1 |
| Hik | +1 | +1 | 0 | +1 | +3 | 0 | +8 | +1 | +4 | 0 | +4 | +1 | 0 | +5 | +1 | 0 | 0 |
| Off | +1 | +1 | 0 | +1 | +3 | 0 | +8 | +1 | +4 | 0 | +4 | +1 | 0 | +5 | +1 | 0 | 0 |

Giving a zero-star Ref instead of a zero-star Costco costs the rival 3 fewer stars here. Ref doubles the neighboring Jockey. If that Jockey already has a boost, recheck the board before choosing. A gift that preserves an occupied edge also preserves Jockey’s bonus for that edge.

### How each Des works as a gift

| Gift | Effect on the rival team |
| --- | --- |
| Doctor | No recovery. The displaced card stays in the discard pile. |
| DJ | No rearrangement. The gift stays in the target’s spot. |
| Costco | Zero printed stars and no extra draw. Check for Pancake nearby. |
| Disney | No extra play. |
| Ref | Double each eligible neighbor once. A zero can restore a lot of lost stars here. |
| Defender | Zero printed stars. A Defender already on the team cannot block. |
| Jockey | Count every occupied neighbor. With three neighbors, Jockey earns three bonus stars. |
| Home Inspector | No inspection or hand transfer. |
| Pickleball | No Rally. Three printed stars can still help Hiker or benefit from Ref. |
| Dinner | No request for a card. |
| Curling | No removal. Ref can still double Curling. |
| Bartender | No second gift. |
| Spreadsheet | No new Audit checks. Earlier checks stay banked. |
| Pancake | Count neighbors with zero or one printed star. Two adjacent Pancakes score each other. |
| Cruise | Double the card in the opposite row of the same column if it has no other double. |
| Hiker | Gain two stars per neighboring three. Use printed values, even beside a doubled card. |
| Officer | Protect does not trigger. Zero printed stars can still help Pancake. |

- **A zero still helps two neighbors.** In this position, gifted Spreadsheet earns no Audit checks. Jockey gains one for the occupied spot and Pancake gains two for a low neighbor. The rival loses 8 stars if Spreadsheet replaces Jockey.
- **A gifted Defender cannot block.** In this layout Defender and Costco score the same as gifts. Both have zero printed stars and count as neighbors. Only a Defender kept in hand can stop an attack.
- **Steal now, play later.** Taking a gifted Costco into hand with Officer grants no draw. Playing that Costco from your hand onto your team later grants three extra cards.

## 4 · Reproduce at the table

Read each row left to right, top row first. A slash separates the rows. A dash marks an empty slot. Changes isolate the team score, excluding anyone’s hand value, play powers and permanent stars.

| Situation | Before | After | Team ★ | Why |
| --- | --- | --- | --- | --- |
| Ref at the hub | Joc – Pic / – Cur – | Joc Ref Pic / – Cur – | 8 → 18 (+10) | One new body feeds Jockey. Ref doubles three local subtotals. |
| Second whistle | Ref Joc – / – – – | Ref Joc Ref / – – – | 6 → 8 (+2) | Another occupied neighbor matters to Jockey. Another multiplier does not. |
| Two Cruises | – Cru – / – – – | – Cru – / – Cru – | 2 → 8 (+6) | Facing Cruises double one another. Put them side by side instead and both stay at two. |
| Pancake chain | Pan Pan Pan / – – – | Pan Pan Pan / – Pan – | 11 → 16 (+5) | Each end of the new edge scores. A single added Pancake earns its printed star and creates four bonus stars. |
| Hiker threshold | Pan Hik – / – Cru – | Pan Hik Cur / – Cru – | 7 → 14 (+7) | Curling gives Hiker +2. Cruise doubles Hiker’s whole subtotal. |
| Remix with blanks | Joc – Ref / DJ – Pic | Joc Ref Pic / DJ – – | 10 → 15 (+5) | Use DJ’s 30 seconds to place Ref between two athletes. No play powers repeat. |
| Unblocked Officer | Ref Joc Hik / – – – | Ref – Hik / – – – | 10 → 2 (−8) | Jockey goes to the attacker’s hand. Doctor cannot retrieve him there. The attacker needs a later play to score him. |
| Officer on your team | Pan – Joc / – – – | Pan Off Joc / – – – | 3 → 6 (+3) | Officer adds zero printed stars. Pancake and Jockey both count him, even if Protect is blocked. |
| No legal block | Def Joc Ref / – Def – | Def – Ref / – Def – | 10 → 0 (−10) | Curling targets Jockey. Both gaps are diagonal. Neither Defender on the team can block. |
| Block into a gap | Ref Joc Doc / – – – | Ref Joc Doc / – Def – | 9 → 11 (+2) | Play Defender from hand below Jockey. Defender scores zero but gives doubled Jockey another neighbor. |
| Full team • replace Doctor | Ref Joc Doc / Pan Cru Aud | Ref Joc Def / Pan Cru Aud | 16 → 15 (−1) | To save Jockey, discard Doctor and play Defender from hand in the same spot. |
| Full team • replace Ref | Ref Joc Doc / Pan Cru Aud | Def Joc Doc / Pan Cru Aud | 16 → 16 (0) | Pancake counts Defender’s zero in place of Ref’s zero. Cruise still doubles Jockey. |
| Expensive gift | Ref Cos Joc / – Pan – | Ref Joc Joc / – Pan – | 6 → 14 (+8) | Overwriting a zero with Jockey can hand the game to a rival. |
| Gifted Spreadsheet | Ref Joc Joc / – Pan – | Ref Aud Joc / – Pan – | 14 → 6 (−8) | No Audit occurs. Earlier Audit checks stay banked. |

## Playtest decisions

1. **Give Jockey a stress test.** Keep the deck and starter piles fixed. Compare the current rules with a limit of one Jockey per team. Record the first player to get Jockey, the number each player kept, final standings and how often the limit strands a card. Compare the +1 rule against the former +2 rule in a separate trial with the same starting hands. The ceiling alone cannot establish a dominant strategy.
2. **Test whether Audit rewards memory or arithmetic.** Everyone starts with three. An ordinary turn preserves that count. Costco adds three, Disney usually spends one extra, and a successful hand transfer changes two counts. Ask one group to track public actions and another to play casually. Count hits and repeated Audits. If accurate tracking reliably produces six stars, decide whether the family game should reward that bookkeeping.
3. **Measure the cost of attacking.** Log blocked and unblocked attacks separately, actual team stars lost on both sides, which teammate was replaced and whether stolen cards were ever played. Compare Officer and Curling on sparse and crowded teams. Count how often a stolen Des is played later, and how often Doctor recovers Curling’s target. For Rally, record who won the duel separately from whether Defender prevented the theft.
4. **Check gift choices.** Record the score change from each replacement. Track how often a gift helps a neighboring scorer. Count blocked attempts separately.
5. **Test a comeback from an empty hand.** After a hand theft or a surprise block, check that a player starting empty draws one and can act. Track how often this leaves exactly one legal choice of Des and whether the choice of slot still feels meaningful.

Regenerate with `node lineup-matrix.mjs`. Scores are deterministic engine comparisons. Timing notes interpret the rules. This report assigns no probabilities or win rates to individual matchups.

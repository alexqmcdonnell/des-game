# Dream Team · matchup guide

[Unlimited hands](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=19) · [Six-card trial](https://alexqmcdonnell.github.io/des-game/?game=lineup&limit=6&ui=19) · [Rules](lineup.md) · [Scoring engine](lineup-cards.mjs) · [Generate this report](lineup-matrix.mjs)

The deck has **16 types and 80 cards**. The tables below cover all 256 ordered pairs.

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
| Ref **1** | Jockey **8** | Pickleball **3** |
| Pancake **3** | Cruise **2** | Hiker **4** |

Jockey has three neighbors. Ref and Cruise both reach him, so he scores **(1 + 3) × 2 = 8**. Pancake gains two beside Ref. Hiker gains two beside Pickleball’s printed three. Ref and Pickleball are two spots apart.

The generator checks all **720** scoring orders for this layout. Every order gives **1 + 8 + 3 + 3 + 2 + 4 = 21 stars**.

| Arrangement | How to count | Team ★ |
| --- | --- | ---: |
| Ref between Jockey and Pickleball, with Curling below Ref | Jockey gets (1 + 1) × 2 = 4. Pickleball and Curling each double their printed stars. Add Ref’s 1. | 15 |
| Ref left of Jockey, Cruise below him, no other cards | Jockey scores (1 + 2) × 2 = 6. Add Ref and Cruise. | 9 |
| Cruise directly above Cruise | They double each other once each. Both score 2 × 2 = 4. | 8 |
| Pancake, Pancake, Costco in one row | Left Pancake scores 1 + 2 = 3. Middle Pancake scores 1 + 2 + 2 = 5. Costco scores 1. | 9 |
| Hiker between two Pickleballs, with Cruise below Hiker | Hiker scores (2 + 2 + 2) × 2 = 12. Both Pickleballs add three each, Cruise two. | 20 |

**Play powers only trigger when you play a Des from your hand onto your own team.** A card taken into hand waits for that play. A gift scores normally. A gifted Defender cannot block. Moving Costco with DJ gives no extra draw. If Doctor later recovers Costco and you play him onto your own team, draw three extra cards. A perfect Audit lets you take a teammate into hand if the rival cannot block. No guesses score stars. Once the deck runs out and the current turn ends, skip all play powers while filling the remaining spots.

## How to use the 3 × 2 layout

- **Reserve the two middle spots for a third neighbor.** Each corner has two possible neighbors. Each middle spot has three. Try Ref in one middle spot with eligible teammates on three sides, or Pancake with several low cards.
- **Check both rows before using Cruise.** If Ref already doubles Jockey, place Cruise across from a different high card. DJ gives you 30 seconds to swap positions. When time runs out, the current layout locks.
- **Attack the middle of the formation.** Against Jockey–Ref–Jockey over Curling–Jockey–Curling, Curling removes 8 stars by discarding the lower Jockey, 14 by discarding Ref and 6 by discarding the upper left Jockey. Count what the survivors lose.
- **Make a gift count.** With Ref, Jockey and Pancake around the target, replacing Jockey with Costco costs the rival 7 stars. Costco gives them no draw. Curling removes 11 stars and opens a spot.
- **Choose between Curling and Pickleball.** Curling discards the target, so Doctor can recover it. Pickleball puts the prize into the winner’s hand, but a lost Rally exposes your own team. Either attack can be blocked.
- **Time your Audit.** Track how Costco, FastPass, Defender and passes change hands. Name all three counts before the reveal. Three exact guesses let you choose a Des from any rival team. They may block the theft. Even two correct guesses give no steal.
- **Leave room to block.** If you hold Defender, keep a gap beside a key scorer. Filling its last adjacent gap while other spots remain open can leave that scorer exposed. A full team may replace a neighbor to block.

## Full teams

| Constraint | Best ★ | Example, top row / bottom row |
| --- | --- | --- |
| Printed copy limits | 32 | Ref Joc Pan / Joc Pan Pan |
| No duplicates | 29 | Ref Joc Cru / Pic Hik Din |
| Without Jockey | 31 | Pic Ref Pic / Hik Pic Hik |
| Without Jockey or Pancake | 31 | Pic Ref Pic / Hik Pic Hik |
| Unique names, no Jockey | 26 | DJ Cru Ref / Din Hik Pic |
| At most one Jockey | 31 | Ref Joc Pan / Pan Pan Pan |
| At most two Jockeys | 32 | Ref Joc Pan / Joc Pan Pan |
| Includes Defender | 27 | Ref Joc Def / Joc Pan Pan |

Each example is a possible arrangement of the physical cards. The search covers all 16,773,559 layouts allowed by the copy counts below. Left-right and top-bottom reflections share a score. The script checks one representative of each of the 4,211,704 reflection classes. A quarter-turn would change Cruise, so vertical and horizontal pairs stay distinct.

These ceilings measure scoring potential only. Getting these exact cards while three rivals compete for them is a separate problem. Run [the simulation script](lineup-test.mjs) for bot game outcomes.

## Card key

| Key | Des | Copies | ★ | Ability | Effect |
| --- | --- | --- | --- | --- | --- |
| Doc | Doctor | 5 | 1 | Resuscitate | Take a discard into hand. If none, draw 1. |
| DJ | DJ | 6 | 2 | Remix | You have 30 seconds to rearrange your team. |
| Cos | Costco | 4 | 1 | Buy in Bulk | Draw 3 extra cards. |
| Dis | Disney | 5 | 1 | FastPass | Play one more Des. No extra FastPass. |
| Ref | Ref | 6 | 1 | Official Ruling | Double adjacent Pickleball, Curling, and Jockeys. Apply multiplication last. |
| Def | Defender | 5 | 0 | Not Today | Play beside the target to block once. Stay there. |
| Joc | Jockey | 5 | 1 | Photo Finish | +1 per adjacent teammate. |
| Ins | Home Inspector | 5 | 1 | Inspection | See a rival’s hand. Take 1 card. |
| Pic | Pickleball | 5 | 3 | Rally | Rock, paper, scissors. Win twice to steal. |
| Din | Dinner | 5 | 3 | Gluten-free Menu | Ask a rival for a Des. Take 1 if they have it. |
| Cur | Curling | 5 | 2 | Takeout | Discard 1 rival teammate. |
| Bar | Bartender | 6 | 2 | On the House | Replace a rival Des with a gift. No play power. |
| Aud | Spreadsheet | 3 | 1 | Audit | Guess all 3 hand sizes right. Steal 1 rival Des into hand. |
| Pan | Pancake | 4 | 1 | Breakfast Stack | +2 per neighbor with 0 or 1 printed star. |
| Cru | Cruise | 5 | 2 | All Aboard | Double the Des directly above or below. |
| Hik | Hiker | 6 | 2 | Summit | +2 per adjacent 3-star Des. |

## 1 · Allies

Read from the **row ability** toward the **column teammate**. A number is the extra score that the row ability creates in an isolated pair. Add the reverse cell to count both abilities, including the diagonal twice for two copies. A vertical arrow restricts the bonus to the same column. A dot means no special interaction in that direction. Every occupied slot still contributes printed stars.

For example, Jockey → Ref earns +1 for an occupied edge. Ref → Jockey adds the same subtotal again, +2. Their pair scores 5. With more neighbors, recompute the whole subtotal before applying one double. Pair bonuses cannot simply be summed across a full team. The generator checks both orientations of every pair against the live scorer.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Ins | Pic | Din | Cur | Bar | Aud | Pan | Cru | Hik |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive |
| DJ | · | · | · | · | move | · | move | · | move | · | move | · | · | move | move | move |
| Cos | dig | dig | dig | dig | dig | dig | dig | dig | dig | dig | dig | supply | dig | dig | dig | dig |
| Dis | play | play | play | cap | play | play | play | play | play | play | play | play | play | play | play | play |
| Ref | · | · | · | · | · | · | +2 | · | +3 | · | +2 | · | · | · | · | · |
| Def | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand | hand |
| Joc | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 |
| Ins | · | · | · | · | · | · | · | · | · | scout | · | · | count | · | · | · |
| Pic | · | · | · | · | · | hedge | · | · | · | · | · | · | · | · | · | · |
| Din | · | · | · | · | · | · | · | · | · | · | · | · | track | · | · | · |
| Cur | seed | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Bar | seed skip | skip | skip | skip | live | skip | live | skip | skip | skip | skip | skip | skip | live | live | live |
| Aud | repeat | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Pan | +2 | · | +2 | +2 | +2 | +2 | +2 | +2 | · | · | · | · | +2 | +2 | · | · |
| Cru | ↕+1 | ↕+2 | ↕+1 | ↕+1 | ↕+1 | · | ↕+2 | ↕+1 | ↕+3 | ↕+3 | ↕+2 | ↕+2 | ↕+1 | ↕+1 | ↕+2 | ↕+2 |
| Hik | · | · | · | · | · | · | · | · | +2 | +2 | · | · | · | · | · | · |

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

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Ins | Pic | Din | Cur | Bar | Aud | Pan | Cru | Hik |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | · | · | · | · | · | recover | · | · | ↓7 | · | recover ↓7 | recover ↓7 | ↓7 | · | · | · |
| DJ | · | · | · | · | · | · | · | · | ↓6 | · | ↓6 | ↓6 | ↓6 | · | · | · |
| Cos | · | · | · | · | · | · | · | · | ↓7 | · | ↓7 | ↓7 | ↓7 | · | · | · |
| Dis | · | · | · | · | · | · | · | · | ↓7 | · | ↓7 | ↓7 | ↓7 | · | · | · |
| Ref | · | · | · | · | · | · | · | · | ↓10 | · | ↓10 | ↓10 | ↓10 | · | · | · |
| Def | · | · | · | · | · | · | · | exposed | block ↓6 | exposed | block ↓6 | block ↓6 | block ↓6 | · | · | · |
| Joc | · | · | · | · | · | · | · | · | ↓12 | · | ↓12 | ↓12 | ↓12 | · | · | · |
| Ins | see | see | see | see | see | see! | see | see | see ↓7 | see | see ↓7 | see ↓7 | see ↓7 | see | see | see |
| Pic | duel7 | duel6 | duel7 | duel7 | duel10 | duel6 placed | duel12 | duel7 | duel10 ↓10 | duel10 | duel6 ↓10 | duel6 ↓10 | duel7 ↓10 | duel14 | duel8 | duel12 |
| Din | ask | ask | ask | ask | ask | ask! | ask | ask | ask ↓10 | ask | ask ↓10 | ask ↓10 | ask ↓10 | ask | ask | ask |
| Cur | cut7 | cut6 | cut7 | cut7 | cut10 | cut6 placed | cut12 | cut7 | cut10 ↓6 | cut10 | cut6 ↓6 | cut6 ↓6 | cut7 ↓6 | cut14 | cut8 | cut12 |
| Bar | swap7 | swap6 | swap7 | swap7 | swap10 | swap6 placed | swap12 | swap7 | swap10 ↓6 | swap10 | swap6 ↓6 | swap6 ↓6 | swap7 ↓6 | swap14 | swap8 | swap12 |
| Aud | audit7 track | audit6 | audit7 track | audit7 track | audit10 | audit6 placed track | audit12 | audit7 track | audit10 track ↓7 | audit10 track | audit6 ↓7 | audit6 track ↓7 | audit7 track ↓7 | audit14 | audit8 | audit12 |
| Pan | · | · | · | · | · | · | · | · | ↓14 | · | ↓14 | ↓14 | ↓14 | · | · | · |
| Cru | · | · | · | · | · | · | · | · | ↓8 | · | ↓8 | ↓8 | ↓8 | · | · | · |
| Hik | · | · | · | · | · | · | · | · | ↓12 | · | ↓12 | ↓12 | ↓12 | · | · | · |

### How much can a target cost?

Put the target at top center. Fill both top corners and the spot directly below the target, leaving both lower corners empty. Compare the engine score before and after clearing the target across every legal neighborhood, folding left-right mirrors and respecting the deck’s copy counts. The examples hit the high end. The low end applies only to this test with three occupied neighbors. A lone Jockey is worth 1. Extra support elsewhere can make a removed multiplier redundant.

| Target | Layouts | Alone | Low | High | Left, right and below at high |
| --- | --- | --- | --- | --- | --- |
| Doctor | 2,176 | 1 | 1 | 7 | Pan Pan Pan |
| DJ | 2,176 | 2 | 2 | 6 | Joc Joc Cru |
| Costco | 2,176 | 1 | 1 | 7 | Pan Pan Pan |
| Disney | 2,176 | 1 | 1 | 7 | Pan Pan Pan |
| Ref | 2,176 | 1 | 1 | 10 | Joc Joc Joc |
| Defender | 2,176 | 0 | 0 | 6 | Pan Pan Pan |
| Jockey | 2,176 | 1 | 4 | 12 | Ref Pan Pan |
| Home Inspector | 2,176 | 1 | 1 | 7 | Pan Pan Pan |
| Pickleball | 2,176 | 3 | 3 | 10 | Ref Hik Hik |
| Dinner | 2,176 | 3 | 3 | 10 | Hik Hik Cru |
| Curling | 2,176 | 2 | 2 | 6 | Ref Joc Joc |
| Bartender | 2,176 | 2 | 2 | 6 | Joc Joc Cru |
| Spreadsheet | 2,175 | 1 | 1 | 7 | Pan Pan Pan |
| Pancake | 2,176 | 1 | 1 | 14 | Pan Pan Cru |
| Cruise | 2,176 | 2 | 2 | 8 | Joc Joc Cru |
| Hiker | 2,176 | 2 | 2 | 12 | Pic Pic Cru |

## 3 · Bartender’s gift table

The **row is your gift**. The **column is their displaced teammate**. The target sits at top center, with Ref to the left, Jockey to the right and Pancake directly below. The lower corners are empty. Numbers show **stars taken from the rival**. Positive helps you. Negative helps them. In this layout the two open spots are diagonal to the target, so a block is impossible. The numbers include changes to every neighbor. No gift uses its play power.

**Resolve in order.** In other layouts, check for a legal Defender placement before moving either card. A successful block adds Defender beside the target, leaves the target in place and keeps the gift in the giver’s hand. Otherwise discard the target and place the gift there. Recount the team. A gifted Bartender cannot start a second exchange.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Ins | Pic | Din | Cur | Bar | Aud | Pan | Cru | Hik |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | 0 | −1 | 0 | 0 | +2 | −1 | +7 | 0 | +3 | 0 | +1 | −1 | 0 | +6 | 0 | −1 |
| DJ | +1 | 0 | +1 | +1 | +3 | 0 | +8 | +1 | +4 | +1 | +2 | 0 | +1 | +7 | +1 | 0 |
| Cos | 0 | −1 | 0 | 0 | +2 | −1 | +7 | 0 | +3 | 0 | +1 | −1 | 0 | +6 | 0 | −1 |
| Dis | 0 | −1 | 0 | 0 | +2 | −1 | +7 | 0 | +3 | 0 | +1 | −1 | 0 | +6 | 0 | −1 |
| Ref | −2 | −3 | −2 | −2 | 0 | −3 | +5 | −2 | +1 | −2 | −1 | −3 | −2 | +4 | −2 | −3 |
| Def | +1 | 0 | +1 | +1 | +3 | 0 | +8 | +1 | +4 | +1 | +2 | 0 | +1 | +7 | +1 | 0 |
| Joc | −7 | −8 | −7 | −7 | −5 | −8 | 0 | −7 | −4 | −7 | −6 | −8 | −7 | −1 | −7 | −8 |
| Ins | 0 | −1 | 0 | 0 | +2 | −1 | +7 | 0 | +3 | 0 | +1 | −1 | 0 | +6 | 0 | −1 |
| Pic | −3 | −4 | −3 | −3 | −1 | −4 | +4 | −3 | 0 | −3 | −2 | −4 | −3 | +3 | −3 | −4 |
| Din | 0 | −1 | 0 | 0 | +2 | −1 | +7 | 0 | +3 | 0 | +1 | −1 | 0 | +6 | 0 | −1 |
| Cur | −1 | −2 | −1 | −1 | +1 | −2 | +6 | −1 | +2 | −1 | 0 | −2 | −1 | +5 | −1 | −2 |
| Bar | +1 | 0 | +1 | +1 | +3 | 0 | +8 | +1 | +4 | +1 | +2 | 0 | +1 | +7 | +1 | 0 |
| Aud | 0 | −1 | 0 | 0 | +2 | −1 | +7 | 0 | +3 | 0 | +1 | −1 | 0 | +6 | 0 | −1 |
| Pan | −6 | −7 | −6 | −6 | −4 | −7 | +1 | −6 | −3 | −6 | −5 | −7 | −6 | 0 | −6 | −7 |
| Cru | 0 | −1 | 0 | 0 | +2 | −1 | +7 | 0 | +3 | 0 | +1 | −1 | 0 | +6 | 0 | −1 |
| Hik | +1 | 0 | +1 | +1 | +3 | 0 | +8 | +1 | +4 | +1 | +2 | 0 | +1 | +7 | +1 | 0 |

Giving Ref instead of Costco costs the rival 2 fewer stars here. Ref doubles the neighboring Jockey. If that Jockey already has a boost, recheck the board before choosing. A gift that preserves an occupied edge also preserves Jockey’s bonus for that edge.

### How each Des works as a gift

| Gift | Effect on the rival team |
| --- | --- |
| Doctor | No recovery. The displaced card stays in the discard pile. |
| DJ | No rearrangement. The gift stays in the target’s spot. |
| Costco | No extra draw. Check for Pancake nearby. |
| Disney | No extra play. |
| Ref | Double each eligible neighbor once, even if Ref arrives as a gift. |
| Defender | Zero printed stars. A Defender already on the team cannot block. |
| Jockey | Count every occupied neighbor. With three neighbors, Jockey earns three bonus stars. |
| Home Inspector | No inspection or hand transfer. |
| Pickleball | No Rally. Three printed stars can still help Hiker or benefit from Ref. |
| Dinner | No request for a card. |
| Curling | No removal. Ref can still double Curling. |
| Bartender | No second gift. |
| Spreadsheet | No guesses or theft. Check for a neighboring Pancake. |
| Pancake | Count neighbors with zero or one printed star. Two adjacent Pancakes score each other. |
| Cruise | Double the card in the opposite row of the same column if it has no other double. |
| Hiker | Gain two stars per neighboring three. Use printed values, even beside a doubled card. |

- **A gift can help two neighbors.** In this position, gifted Spreadsheet cannot steal a teammate. Jockey gains one for the occupied spot and Pancake gains two for a low neighbor. The rival loses 7 stars if Spreadsheet replaces Jockey.
- **A gifted Defender cannot block.** In this layout Defender and Costco both count as neighbors for Jockey and Pancake. Only a Defender kept in hand can stop an attack.
- **Steal now, play later.** Taking a gifted Costco into hand after a Rally or Audit grants no draw. Playing that Costco from your hand onto your team later grants three extra cards.

## 4 · Reproduce at the table

Read each row left to right, top row first. A slash separates the rows. A dash marks an empty slot. Changes isolate the team score, excluding anyone’s hand value, play powers and permanent stars.

| Situation | Before | After | Team ★ | Why |
| --- | --- | --- | --- | --- |
| Ref at the hub | Joc – Pic / – Cur – | Joc Ref Pic / – Cur – | 6 → 15 (+9) | One new body feeds Jockey. Ref doubles three local subtotals. |
| Second whistle | Ref Joc – / – – – | Ref Joc Ref / – – – | 5 → 8 (+3) | Another occupied neighbor matters to Jockey. Another multiplier does not. |
| Two Cruises | – Cru – / – – – | – Cru – / – Cru – | 2 → 8 (+6) | Facing Cruises double one another. Put them side by side instead and both stay at two. |
| Pancake chain | Pan Pan Pan / – – – | Pan Pan Pan / – Pan – | 11 → 16 (+5) | Each end of the new edge scores. A single added Pancake earns its printed star and creates four bonus stars. |
| Hiker threshold | Pan Hik – / – Cru – | Pan Hik Pic / – Cru – | 7 → 14 (+7) | Pickleball gives Hiker +2. Cruise doubles Hiker’s whole subtotal. |
| Remix with blanks | Joc – Ref / DJ – Pic | Joc Ref Pic / DJ – – | 11 → 15 (+4) | Use DJ’s 30 seconds to place Ref between two athletes. No play powers repeat. |
| Perfect Audit | Ref Joc Hik / – – – | Ref – Hik / – – – | 9 → 3 (−6) | Get all three counts right. Without a block, Jockey leaves the rival team and goes into your hand. Two correct counts would leave the team unchanged. |
| Unblocked Rally theft | Ref Joc Hik / – – – | Ref – Hik / – – – | 9 → 3 (−6) | Jockey goes to the Rally winner’s hand. Doctor cannot retrieve him there. The winner must play him later to score him. |
| Pass with a full team | Ref Joc Doc / Pan Cru Aud | Ref Joc Doc / Pan Cru Aud | 16 → 16 (0) | Keep all six teammates and draw one card. You can pass even if a card in your hand could replace a teammate. |
| No legal block | Def Joc Ref / – Def – | Def – Ref / – Def – | 9 → 1 (−8) | Curling targets Jockey. Both gaps are diagonal. Neither Defender on the team can block. |
| Block into a gap | Ref Joc Doc / – – – | Ref Joc Doc / – Def – | 8 → 10 (+2) | Play Defender from hand below Jockey. Defender scores zero but gives doubled Jockey another neighbor. |
| Full team • replace Doctor | Ref Joc Doc / Pan Cru Aud | Ref Joc Def / Pan Cru Aud | 16 → 15 (−1) | To save Jockey, discard Doctor and play Defender from hand in the same spot. |
| Full team • replace Ref | Ref Joc Doc / Pan Cru Aud | Def Joc Doc / Pan Cru Aud | 16 → 15 (−1) | Pancake still counts Defender after he replaces Ref. Cruise still doubles Jockey. |
| Expensive gift | Ref Cos Joc / – Pan – | Ref Joc Joc / – Pan – | 7 → 14 (+7) | Giving away Jockey beside Ref can hand the game to a rival. |
| Gifted Spreadsheet | Ref Joc Joc / – Pan – | Ref Aud Joc / – Pan – | 14 → 7 (−7) | No Audit occurs. Spreadsheet can still help a neighboring Pancake. |

## Playtest decisions

1. **Give Jockey a stress test.** Keep the deck and starter piles fixed. Compare the current rules with a limit of one Jockey per team. Record the first player to get Jockey, the number each player kept, final standings and how often the limit strands a card. Compare the +1 rule against the former +2 rule in a separate trial with the same starting hands. The ceiling alone cannot establish a dominant strategy.
2. **Test whether Audit rewards memory or arithmetic.** Everyone starts with three. Playing one card and drawing one preserves that count. Passing with a full team adds one card. Costco adds three, Disney usually spends one extra, and a successful hand transfer changes two counts. Ask one group to track public actions and another to play casually. Compare perfect guesses, attacks blocked and successful thefts. Run `node lineup-limit.mjs 768` to compare the same 768 starting deals with unlimited hands and the six-card trial. A forced discard can narrow the next guess or give Doctor a new target.
3. **Measure the cost of attacking.** Log blocked and unblocked attacks separately, actual team stars lost on both sides, which teammate was replaced and whether stolen cards were ever played. Compare Pickleball and Curling on sparse and crowded teams. Count how often a stolen Des is played later, and how often Doctor recovers Curling’s target. For Rally, record who won the duel separately from whether Defender prevented the theft.
4. **Check gift choices.** Record the score change from each replacement. Track how often a gift helps a neighboring scorer. Count blocked attempts separately.
5. **Test a comeback from an empty hand.** After a hand theft or a surprise block, check that a player starting empty draws one and can act. Track how often this leaves exactly one legal choice of Des and whether the choice of slot still feels meaningful.

Regenerate with `node lineup-matrix.mjs`. Scores are deterministic engine comparisons. Timing notes interpret the rules. This report assigns no probabilities or win rates to individual matchups.

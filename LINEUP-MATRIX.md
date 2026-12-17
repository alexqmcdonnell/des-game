# Dream Team · matchup guide

[Rules](lineup.md) · [Scoring engine](lineup-cards.mjs) · [Generate this report](lineup-matrix.mjs)

## What changes a decision?

- **Attack the middle of the formation.** Against Jockey–Ref–Jockey over Hiker–Jockey–Hiker, Curling removes 13 stars by discarding the lower Jockey, 12 by discarding the zero-star Ref and 10 by discarding the upper left Jockey. Count what the survivors lose.
- **Spread the boosts around.** Ref beside Jockey adds 4 stars beyond their printed values. Cruise under that same Jockey adds only 3 stars total. Cruise brings two printed stars. Filling an edge adds 1 more for Jockey. The printed three can double only once.
- **Make a gift count.** With Ref, Jockey and Pancake around the target, replacing Jockey with Costco costs the rival 7 stars. They immediately draw three cards. If they have no plays left, those cards may be less useful than the stars they lost. Curling removes 10 stars and opens a spot.
- **Time the detention.** Officer and Curling can both remove the rival’s lower Jockey. Officer keeps him in hand, out of Doctor’s reach, and Curling contributes two printed stars. With no turn left to use the stolen card, check the points your own placement creates before choosing.
- **Protect the right score.** A block can cost more stars than the attack. Removing Spreadsheet never erases its Audit points. A Defender beside it might be worth more alive.

## Full teams

| Constraint | Best ★ | Example, top row / bottom row |
| --- | --- | --- |
| All five copies allowed | 37 | Joc Ref Joc / Hik Joc Hik |
| No duplicates | 27 | Doc Joc Hik / Pan Ref Pic |
| Without Jockey | 30 | Doc Pan Pan / Pan Pan Pan |
| Without Jockey or Pancake | 30 | Pic Ref Pic / Hik Pic Hik |
| Unique names, no Jockey | 20 | Doc Pic Hik / Pan Ref Cur |
| At most one Jockey | 33 | Pic Ref Pic / Hik Joc Hik |
| At most two Jockeys | 35 | Joc Ref Pic / Hik Joc Hik |
| Includes Officer | 31 | Joc Ref Joc / Hik Joc Off |

Each example is a possible arrangement of the physical cards. The search covers all 17⁶ assignments except the 17 that need six identical cards. Left-right and top-bottom reflections share a score. The script checks one representative of each of the 6,057,712 reflection classes. A quarter-turn would change Cruise, so vertical and horizontal pairs stay distinct.

These ceilings exclude permanent Audit points. They measure scoring potential only. Five Jockeys with a Ref at top center score 35. Replacing both lower corners with Hikers brings that to 37. Each Hiker gains two stars from each neighboring Jockey, while Jockey still scores for a filled slot. Getting these exact cards while three rivals compete for them is a separate problem. Run [the simulation script](lineup-test.mjs) for bot game outcomes.

## Card key

| Key | Des | ★ | Ability | Effect |
| --- | --- | --- | --- | --- |
| Doc | Doctor | 1 | Resuscitate | Take a discard into hand. If none, draw one. |
| DJ | DJ | 1 | Remix | Rearrange your team. No powers repeat. |
| Cos | Costco | 0 | Buy in Bulk | Draw three extra cards. |
| Dis | Disney | 1 | FastPass | Play another Des. Two plays max. |
| Ref | Ref | 0 | Double Points | Double adjacent Jockey, Pickleball and Curling. |
| Def | Defender | 2 | Not Today | Discard from hand or beside target to block. |
| Joc | Jockey | 3 | Photo Finish | +1 per adjacent teammate. |
| Ins | Home Inspector | 1 | Inspection | See a rival’s hand. Take one into yours. |
| Pic | Pickleball | 3 | Rally | Rock, paper, scissors. Win twice to steal into hand. |
| Din | Dinner | 2 | Gluten-free Menu | Name a Des. A rival must give you one if able. |
| Cur | Curling | 2 | Takeout | Discard one rival teammate. |
| Bar | Bartender | 1 | On the House | Replace a rival Des from hand. They use its power. |
| Aud | Spreadsheet | 0 | Audit | Guess each rival’s hand size. +2 per hit. |
| Pan | Pancake | 1 | Breakfast Stack | +2 per adjacent Des worth 0 or 1. |
| Cru | Cruise | 2 | All Aboard | Double the Des above or below. |
| Hik | Hiker | 2 | Summit | +2 per adjacent 3-star Des. |
| Off | Officer | 0 | Detain | Steal a rival teammate into your hand. |

## 1 · Allies

Read from the **row ability** toward the **column teammate**. A number is the extra score that the row ability creates in an isolated pair. Add the reverse cell to count both abilities, including the diagonal twice for two copies. A vertical arrow restricts the bonus to the same column. A dot means no special interaction in that direction. Every occupied slot still contributes printed stars.

For example, Ref → Jockey gives +3 to Jockey. Jockey → Ref earns another +1 for an occupied edge. Their pair scores 7. When several cards try to double one teammate, count the printed bonus only once. The generator checks both orientations of every pair against the live scorer.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Ins | Pic | Din | Cur | Bar | Aud | Pan | Cru | Hik | Off |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive |
| DJ | · | · | · | · | move | move | move | · | move | · | move | · | · | move | move | move | · |
| Cos | dig | dig | dig | dig | dig | dig | dig | dig | dig | dig | dig | supply | dig | dig | dig | dig | dig |
| Dis | play | play | play | cap | play | play | play | play | play | play | play | play | play | play | play | play | play |
| Ref | · | · | · | · | · | · | +3 | · | +3 | · | +2 | · | · | · | · | · | · |
| Def | guard | guard | guard | guard | guard | guard | guard | guard | guard | guard | guard | guard | guard | guard | guard | guard | guard |
| Joc | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 |
| Ins | · | · | · | · | · | · | · | · | · | scout | · | · | count | · | · | · | · |
| Pic | · | · | · | · | · | hedge | · | · | · | · | · | · | · | · | · | · | · |
| Din | · | · | · | · | · | · | · | · | · | · | · | · | track | · | · | · | · |
| Cur | seed | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Bar | seed trigger | trigger | trigger | trigger | place | place | place | trigger | trigger | trigger | trigger | trigger | trigger | place | place | place | trigger |
| Aud | repeat | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Pan | +2 | +2 | +2 | +2 | +2 | · | · | +2 | · | · | · | +2 | +2 | +2 | · | · | +2 |
| Cru | ↕+1 | ↕+1 | · | ↕+1 | · | ↕+2 | ↕+3 | ↕+1 | ↕+3 | ↕+2 | ↕+2 | ↕+1 | · | ↕+1 | ↕+2 | ↕+2 | · |
| Hik | · | · | · | · | · | · | +2 | · | +2 | · | · | · | · | · | · | · | · |
| Off | · | · | · | · | · | · | · | · | · | · | · | supply | track | · | · | · | · |

The words describe timing and options. A sequence can take several turns.

- **guard** means an adjacent Defender can discard himself to stop one board attack. **hedge** means a spare Defender can cover a lost Rally.
- **revive** takes that Des from discard into hand. **seed** means a displaced card can become Doctor’s next pickup. **repeat** means Doctor can reclaim a discarded Spreadsheet and a later play can bank another Audit.
- **move** lets DJ reposition a scorer, multiplier, recipient or guard without triggering another entry effect. **play** lets Disney play that teammate immediately from hand. **cap** means a second Disney cannot authorize a third play.
- **dig** draws three extra chances to find that Des. **supply** gives Bartender more gift options. In Bartender’s row, **place** marks gifts whose scoring or protection applies in the new spot. **trigger** gives the recipient an immediate power. Check the gift table before choosing.
- **scout** lets Home Inspector identify a second card for Dinner to request later. **count** gives an exact snapshot for a future Audit. **track** requires adjusting the count after a transfer. Intervening plays can spoil both plans.

## 2 · Rivals

Read the **row as your Des** and the **column as a rival’s Des**. A move may need the rival card in hand, on the team or already discarded. A dot means neither direction has a specific interaction modeled here. Passive scoring still affects the race.

- **see** and **ask** target a card in hand. Home Inspector sees the whole hand and chooses one. Dinner must name it first. **!** and **exposed** flag a way to take a hidden Defender before attacking.
- **cut** discards the column teammate. **take** moves that teammate into your hand without a duel. Both can be blocked. **duel** requires winning Rally first and sends the target to hand. Losing lets the rival choose one of yours. **swap** discards the target and places the gift there. The recipient immediately uses the gift’s power.
- The number after these verbs is the **largest removal loss in the neighborhood test below**, before blocks or a replacement. **↓** shows the reverse exposure if the rival attacks your row card. Two labels describe different plays. Never add them. A theft also gives its winner a card to use later.
- **block** requires a Defender in hand or beside the chosen target. **strip** targets Defender himself. Another Defender may intervene. A board block sacrifices its own slot. A hand block spends a card without a replacement.
- **recover** points to Doctor reclaiming a discard left by a block or attack. **bank** and **safe** mark permanent Audit stars, which survive attacks. **track** marks a power that can alter hand counts beyond the usual play and draw.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Ins | Pic | Din | Cur | Bar | Aud | Pan | Cru | Hik | Off |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | · | · | · | · | · | recover | · | · | ↓7 | · | recover ↓7 | recover ↓7 | · | · | · | · | ↓7 |
| DJ | · | · | · | · | · | · | · | · | ↓7 | · | ↓7 | ↓7 | · | · | · | · | ↓7 |
| Cos | · | · | · | · | · | · | · | · | ↓6 | · | ↓6 | ↓6 | · | · | · | · | ↓6 |
| Dis | · | · | · | · | · | · | · | · | ↓7 | · | ↓7 | ↓7 | · | · | · | · | ↓7 |
| Ref | · | · | · | · | · | · | · | · | ↓12 | · | ↓12 | ↓12 | · | · | · | · | ↓12 |
| Def | · | · | · | · | · | · | · | exposed | block ↓6 | exposed | block ↓6 | block ↓6 | · | · | · | · | block ↓6 |
| Joc | · | · | · | · | · | · | · | · | ↓13 | · | ↓13 | ↓13 | · | · | · | · | ↓13 |
| Ins | see | see | see | see | see | see! | see | see | see ↓7 | see | see ↓7 | see ↓7 | see | see | see | see | see ↓7 |
| Pic | duel7 | duel7 | duel6 | duel7 | duel12 | duel6 strip | duel13 | duel7 | duel10 ↓10 | duel6 | duel6 ↓10 | duel7 ↓10 | duel6 bank | duel13 | duel8 | duel11 | duel6 ↓10 |
| Din | ask | ask | ask | ask | ask | ask! | ask | ask | ask ↓6 | ask | ask ↓6 | ask ↓6 | ask | ask | ask | ask | ask ↓6 |
| Cur | cut7 | cut7 | cut6 | cut7 | cut12 | cut6 strip | cut13 | cut7 | cut10 ↓6 | cut6 | cut6 ↓6 | cut7 ↓6 | cut6 bank | cut13 | cut8 | cut11 | cut6 ↓6 |
| Bar | swap7 | swap7 | swap6 | swap7 | swap12 | swap6 strip | swap13 | swap7 | swap10 ↓7 | swap6 | swap6 ↓7 | swap7 ↓7 | swap6 bank | swap13 | swap8 | swap11 | swap6 ↓7 |
| Aud | track | · | track | track | · | track | · | track | track safe ↓6 | track | safe ↓6 | track safe ↓6 | · | · | · | · | track safe ↓6 |
| Pan | · | · | · | · | · | · | · | · | ↓13 | · | ↓13 | ↓13 | · | · | · | · | ↓13 |
| Cru | · | · | · | · | · | · | · | · | ↓8 | · | ↓8 | ↓8 | · | · | · | · | ↓8 |
| Hik | · | · | · | · | · | · | · | · | ↓11 | · | ↓11 | ↓11 | · | · | · | · | ↓11 |
| Off | take7 | take7 | take6 | take7 | take12 | take6 strip | take13 | take7 | take10 ↓6 | take6 | take6 ↓6 | take7 ↓6 | take6 bank | take13 | take8 | take11 | take6 ↓6 |

### How much can a target cost?

Put the target at top center. Fill both top corners and the spot directly below the target, leaving both lower corners empty. Compare the engine score before and after clearing the target across 2,601 distinct neighborhoods per target, folding left-right mirrors. The examples hit the high end. The low end applies only to this test with three occupied neighbors. A lone Jockey is worth three. Extra support elsewhere can make a removed multiplier redundant.

| Target | Alone | Low | High | Left, right and below at high |
| --- | --- | --- | --- | --- |
| Doctor | 1 | 1 | 7 | Pan Pan Pan |
| DJ | 1 | 1 | 7 | Pan Pan Pan |
| Costco | 0 | 0 | 6 | Pan Pan Pan |
| Disney | 1 | 1 | 7 | Pan Pan Pan |
| Ref | 0 | 0 | 12 | Joc Joc Joc |
| Defender | 2 | 2 | 6 | Joc Joc Cru |
| Jockey | 3 | 6 | 13 | Ref Hik Hik |
| Home Inspector | 1 | 1 | 7 | Pan Pan Pan |
| Pickleball | 3 | 3 | 10 | Ref Hik Hik |
| Dinner | 2 | 2 | 6 | Joc Joc Cru |
| Curling | 2 | 2 | 6 | Ref Joc Joc |
| Bartender | 1 | 1 | 7 | Pan Pan Pan |
| Spreadsheet | 0 | 0 | 6 | Pan Pan Pan |
| Pancake | 1 | 1 | 13 | Pan Pan Pan |
| Cruise | 2 | 2 | 8 | Joc Joc Joc |
| Hiker | 2 | 2 | 11 | Joc Joc Joc |
| Officer | 0 | 0 | 6 | Pan Pan Pan |

## 3 · Bartender’s gift table

The **row is your gift**. The **column is their displaced teammate**. The target sits at top center, with Ref to the left, Jockey to the right and Pancake directly below. The lower corners are empty. Numbers show **stars taken from the rival**. Positive helps you. Negative helps them. These numbers isolate the change in team stars at placement, before resolving immediate powers. They assume no block.

**Resolve in order.** A Defender can block before the transfer. On a block, the giver keeps the gift, the target stays and no gift power fires. Otherwise discard the target first, place the gift and let the recipient use its power immediately. They choose targets, including the original giver. Resolve each further gift in full, with its own chance to block. A gift never starts a turn. Only the original player draws to end the turn, after the chain finishes.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Ins | Pic | Din | Cur | Bar | Aud | Pan | Cru | Hik | Off |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | 0 | 0 | −1 | 0 | +2 | −1 | +6 | 0 | +3 | −1 | +1 | 0 | −1 | +4 | 0 | +1 | −1 |
| DJ | 0 | 0 | −1 | 0 | +2 | −1 | +6 | 0 | +3 | −1 | +1 | 0 | −1 | +4 | 0 | +1 | −1 |
| Cos | +1 | +1 | 0 | +1 | +3 | 0 | +7 | +1 | +4 | 0 | +2 | +1 | 0 | +5 | +1 | +2 | 0 |
| Dis | 0 | 0 | −1 | 0 | +2 | −1 | +6 | 0 | +3 | −1 | +1 | 0 | −1 | +4 | 0 | +1 | −1 |
| Ref | −2 | −2 | −3 | −2 | 0 | −3 | +4 | −2 | +1 | −3 | −1 | −2 | −3 | +2 | −2 | −1 | −3 |
| Def | +1 | +1 | 0 | +1 | +3 | 0 | +7 | +1 | +4 | 0 | +2 | +1 | 0 | +5 | +1 | +2 | 0 |
| Joc | −6 | −6 | −7 | −6 | −4 | −7 | 0 | −6 | −3 | −7 | −5 | −6 | −7 | −2 | −6 | −5 | −7 |
| Ins | 0 | 0 | −1 | 0 | +2 | −1 | +6 | 0 | +3 | −1 | +1 | 0 | −1 | +4 | 0 | +1 | −1 |
| Pic | −3 | −3 | −4 | −3 | −1 | −4 | +3 | −3 | 0 | −4 | −2 | −3 | −4 | +1 | −3 | −2 | −4 |
| Din | +1 | +1 | 0 | +1 | +3 | 0 | +7 | +1 | +4 | 0 | +2 | +1 | 0 | +5 | +1 | +2 | 0 |
| Cur | −1 | −1 | −2 | −1 | +1 | −2 | +5 | −1 | +2 | −2 | 0 | −1 | −2 | +3 | −1 | 0 | −2 |
| Bar | 0 | 0 | −1 | 0 | +2 | −1 | +6 | 0 | +3 | −1 | +1 | 0 | −1 | +4 | 0 | +1 | −1 |
| Aud | +1 | +1 | 0 | +1 | +3 | 0 | +7 | +1 | +4 | 0 | +2 | +1 | 0 | +5 | +1 | +2 | 0 |
| Pan | −4 | −4 | −5 | −4 | −2 | −5 | +2 | −4 | −1 | −5 | −3 | −4 | −5 | 0 | −4 | −3 | −5 |
| Cru | 0 | 0 | −1 | 0 | +2 | −1 | +6 | 0 | +3 | −1 | +1 | 0 | −1 | +4 | 0 | +1 | −1 |
| Hik | −1 | −1 | −2 | −1 | +1 | −2 | +5 | −1 | +2 | −2 | 0 | −1 | −2 | +3 | −1 | 0 | −2 |
| Off | +1 | +1 | 0 | +1 | +3 | 0 | +7 | +1 | +4 | 0 | +2 | +1 | 0 | +5 | +1 | +2 | 0 |

Giving a zero-star Ref instead of a zero-star Costco costs the rival 3 fewer stars here. Ref doubles the neighboring Jockey. If that Jockey already has a boost, recheck the board before choosing. A gift that preserves an occupied edge also preserves Jockey’s bonus for that edge.

### What the recipient can do next

| Gift | Recipient’s effect |
| --- | --- |
| Doctor | Take any discard, including the teammate just removed. Taking him into hand does not activate him. |
| DJ | Rearrange all six positions, including gaps. Moving an existing Des never replays a power. |
| Costco | Draw three extra cards immediately. A late gift can leave no time to use them. |
| Disney | Optionally play one card from hand with its power. Replacing Disney himself is legal. A second Disney gives no third play. |
| Ref | Double each eligible neighbor once. A zero can restore a lot of lost stars here. |
| Defender | Protect adjacent teammates from future attacks. The arriving Defender cannot block his own arrival. |
| Jockey | Count every occupied neighbor. With three neighbors, Jockey earns three bonus stars. |
| Home Inspector | Look through a rival’s entire hand and take one card. The giver is a legal target. |
| Pickleball | Challenge a rival. Winning Rally lets the winner take a teammate into hand unless blocked. |
| Dinner | Ask a rival for a Des by name, including a Defender the giver might be saving. |
| Curling | Remove a rival teammate unless blocked. This can prevent an end-of-round finish. |
| Bartender | Give a card from hand to a rival, possibly the original giver. Resolve the new gift the same way. |
| Spreadsheet | Guess all three hand sizes and bank up to six stars. Count the gift leaving the giver’s hand. |
| Pancake | Count neighbors with zero or one printed star. Two adjacent Pancakes score each other. |
| Cruise | Double the card in the opposite row of the same column if it has no other double. |
| Hiker | Gain two stars per neighboring three. Use printed values, even beside a doubled card. |
| Officer | Take a rival teammate into hand unless blocked. The recipient can detain the giver’s best scorer. |

- **Audit can nearly erase the loss.** In the position above, a gifted Spreadsheet displacing Jockey cuts team stars by 7. Three correct guesses bank six, leaving a net loss of 1. Previous Audit stars survive.
- **Disney can hand the attack back.** Give Disney to a rival holding Bartender and another card. They can play Bartender immediately and send that card to your team. If you block, they keep that second gift. Your original Disney gift stays resolved.
- **Doctor can undo the denial.** If your gift is Doctor, the recipient can immediately recover the displaced Des. Cards entering a hand through recovery, theft, a transfer or a draw only activate when they join a team.

## 4 · Reproduce at the table

Read each row left to right, top row first. A slash separates the rows. A dash marks an empty slot. Changes isolate the team score, excluding anyone’s hand value, entry powers and permanent stars.

| Situation | Before | After | Team ★ | Why |
| --- | --- | --- | --- | --- |
| Ref at the hub | Joc – Pic / – Cur – | Joc Ref Pic / – Cur – | 8 → 17 (+9) | One new body feeds Jockey. Ref also doubles three printed values. |
| Second whistle | Ref Joc – / – – – | Ref Joc Ref / – – – | 7 → 8 (+1) | Another occupied neighbor matters to Jockey. Another multiplier does not. |
| Two Cruises | – Cru – / – – – | – Cru – / – Cru – | 2 → 8 (+6) | Facing Cruises double one another. Put them side by side instead and both stay at two. |
| Pancake chain | Pan Pan Pan / – – – | Pan Pan Pan / – Pan – | 11 → 16 (+5) | Each end of the new edge scores. A second Pancake is not just a cheap filler. |
| Hiker threshold | Pan Hik – / – Cru – | Pan Hik Joc / – Cru – | 7 → 13 (+6) | Cruise doubles Hiker’s printed stars. Jockey triggers Summit because its printed three beats two. |
| Remix with blanks | Joc – Ref / DJ – Pic | Joc Ref Pic / DJ – – | 11 → 15 (+4) | Move the same cards. Ref can double two teammates once it moves to the middle. No one replays an entry power. |
| Unblocked Officer | Ref Joc Hik / – – – | Ref – Hik / – – – | 12 → 2 (−10) | Jockey goes to the attacker’s hand. Doctor cannot retrieve him there. The attacker needs a later play to score him. |
| Officer on your team | Pan – Joc / – – – | Pan Off Joc / – – – | 4 → 7 (+3) | Officer adds zero printed stars. Pancake and Jockey both count him, even if Detain is blocked. |
| Let Takeout land | Def Joc Ref / – Def – | Def – Ref / – Def – | 13 → 4 (−9) | Lose the middle Jockey. Both Defenders survive. |
| Block with the top left Defender | Def Joc Ref / – Def – | – Joc Ref / – Def – | 13 → 10 (−3) | Pay the actual lost team score, including Jockey’s lost neighbor. A hand block instead preserves the whole team. |
| Expensive gift | Ref Cos Joc / – Pan – | Ref Joc Joc / – Pan – | 7 → 14 (+7) | Overwriting a zero with Jockey can hand the game to a rival. |
| Gifted Audit | Ref Joc Joc / – Pan – | Ref Aud Joc / – Pan – | 14 → 7 (−7) | The recipient immediately guesses all three hand sizes. Add two permanent stars for each hit to the team score shown. |

## Playtest decisions

1. **Give Jockey a stress test.** Keep the deck and starter piles fixed. Compare the current rules with a limit of one Jockey per team. Record the first player to get Jockey, the number each player kept, final standings and how often the limit strands a card. Compare the +1 rule against the former +2 rule in a separate trial with the same starting hands. The ceiling alone cannot establish a dominant strategy.
2. **Test whether Audit rewards memory or arithmetic.** Everyone starts with three. An ordinary turn preserves that count. Costco adds three, Disney usually spends one extra, and a successful hand transfer changes two counts. Ask one group to track public actions and another to play casually. Count hits and repeated Audits. If accurate tracking reliably produces six stars, decide whether the family game should reward that bookkeeping.
3. **Measure the cost of attacking.** Log blocked and unblocked attacks separately, actual team stars lost on both sides, whether a replacement ended the game and whether stolen cards were ever played. Compare Officer and Curling early and in the last round. Count how often a detained Des is played later, and how often Doctor recovers Curling’s target. For Rally, record who won the duel separately from whether Defender prevented the theft.
4. **Check gift reversals.** Record stars lost at placement and again after every power resolves. Track Disney follow-ups, return attacks and the length of gift chains. Include blocked attempts separately.
5. **Test a comeback from an empty hand.** After a hand theft or a surprise block, check that a player starting empty draws one and can act. Track how often this leaves exactly one legal choice of Des and whether the choice of slot still feels meaningful.

Regenerate with `node lineup-matrix.mjs`. Scores are deterministic engine comparisons. Timing notes interpret the rules. This report assigns no probabilities or win rates to individual matchups.

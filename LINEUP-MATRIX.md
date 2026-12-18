# Des of All Trades · v32 matchup guide

[Unlimited hands](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=32) · [Six-card trial](https://alexqmcdonnell.github.io/des-game/?game=lineup&limit=6&ui=32) · [Rules](lineup.md) · [Scoring engine](lineup-cards.mjs) · [Generate this report](lineup-matrix.mjs)

The deck has **16 types and 72 cards**. The pair tables use one card per spot and cover all 256 ordered pairs. N/A marks the impossible Spreadsheet pair, as the deck contains just one.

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
| Ref **1** | Jockey **6** | Chef ×2 **4** |
| Pickle **6** | Captain **2** | Hiker **1** |

Jockey has three adjacent cards. Ref and Captain both reach him, so he scores **(0 + 3) × 2 = 6**. The extra Chef adds two. Hiker gains nothing because both Chef and Captain show two printed stars. Ref also doubles Pickle.

The generator checks all **720** scoring orders for this layout. Every order gives **1 + 6 + 4 + 6 + 2 + 1 = 20 stars**.

| Arrangement | How to count | Team ★ |
| --- | --- | ---: |
| Ref between Jockey and Pickle, with Skipper below Ref | Jockey gets (0 + 1) × 2 = 2. Pickle and Skipper each double their printed stars. Add Ref’s 1. | 13 |
| Ref left of Jockey, Captain below him, no other cards | Jockey scores (0 + 2) × 2 = 4. Add Ref and Captain. | 7 |
| Captain directly above Captain | They double each other once each. Both score 2 × 2 = 4. | 8 |
| Three Chefs stacked above Captain | The stack scores (2 + 2 + 2) × 2 = 12. Add Captain’s two. | 14 |
| Hiker between Doctor and Costco, with Captain below Hiker | Hiker scores (1 + 2 + 2) × 2 = 10. Doctor and Costco add one each, Captain two. | 14 |

**Draw one at the start of a regular turn unless your team is full and you hold at least two cards.** With zero or one card, always draw one on a regular turn. Powers still work normally.

**Defender plays like any Des.** Play him as your regular Des, with FastPass or as a final replacement, or keep him to block. You need an empty spot to block. If your hand holds only Defenders, you may pass even with gaps. Bartender can still give him as a gift, and DJ can put him on a rival team and Doctor can place him from discard into a gap.

**Play powers trigger when you play a Des on your own team during a regular turn, including FastPass.** A card taken into hand waits for a later play or reaction. A gift scores normally. A gifted Defender protects new adjacent cards. Moving Costco with DJ gives no extra draw. Doctor can recover a discarded Costco straight to an empty spot for no draw, or into hand for a later play that draws two. If there are no discards, Doctor gives nothing. Each correct Audit guess lets you take one teammate into hand from that rival if their team has a card, even a protected one. No guesses score stars.

**Refill once during regular play.** When a draw needs another card and the deck is empty, shuffle the discards into a new draw pile, even between Costco’s two draws. Finish the turn with whatever cards are available. If all teams are full at turn end, go straight to Final swap. Otherwise, use the refill at turn end if the deck is empty and the refill is still available. If the deck remains empty, fill remaining gaps with any card, even Defender, without stacking or play powers.

**Final swap.** When a turn ends with every team full, start to the left of the player whose turn just ended. Go clockwise once. Each player can swap two of their teammates, replace one with a card from hand, add one Chef from hand to a Chef stack, or keep their layout. Swap stacks intact. A replacement discards the entire outgoing spot. Stacking a Chef counts as the final play. No draws or play powers. Apply scoring effects after everyone decides.

## How to use the 3 × 2 layout

- **Reserve the two middle spots for a third adjacent card.** Each corner has two possible adjacent cards. Each middle spot has three. Try Ref in one middle spot with eligible teammates on three sides, or Hiker with several low cards.
- **Check both rows before using Captain.** If Ref already doubles Jockey, place Captain across from a different high card. DJ lets you swap positions as often as you like. Finish when ready.
- **Attack the middle of the formation.** Against Jockey–Ref–Jockey over Skipper–Jockey–Skipper, Skipper removes 6 stars by discarding the lower Jockey, 11 by discarding Ref and 4 by discarding the upper left Jockey. Count what the survivors lose.
- **Make a gift count.** With Ref, Jockey and Hiker around the target, replacing Jockey with Costco costs the rival 5 stars. Costco gives them no draw. Skipper removes 9 stars and opens a spot.
- **Choose between Skipper and Pickle.** Skipper discards the target, so Doctor can recover it. Pickle puts the prize into the winner’s hand, but a lost Rally exposes your own team. Block Skipper when the target is named. Block Rally before the first throw or accept the result.
- **Use FastPass to fill two gaps.** Play Disney, then another Des from hand. Resolve the second power and any blocks before drawing one for FastPass. For example, starting with four cards after your opening draw, play Disney and Costco, draw two for Costco and one for Disney, and finish with five. Each extra Disney can extend the chain. Resolve all extra plays, then draw once per extra play made. Skip a play to skip that Disney’s draw.
- **Time your Audit.** Watch for skipped draws and track how Costco, FastPass and Defender change hand sizes. Guess each rival’s hand size, then reveal all counts together. Resolve hits in guess order using those original counts. Take one Des from each correctly guessed rival’s team. Skip empty teams. Defender cannot block Audit. A miss affects only that rival.
- **Protect a key teammate.** Use Defender to block, or bring him onto your team with Doctor. Rivals must choose an unprotected teammate for DJ’s trade, Skipper, Bartender and Rally thefts. Audit bypasses protection. Defenders can always be targeted. Remove one to open a path to a valuable adjacent card.
- **Use a block to improve your team.** Play Defender into any gap beside Hiker for two extra stars before doubling. On a full team, you cannot block.

## Full teams

| Constraint | Best ★ | Example, top row / bottom row |
| --- | --- | --- |
| Single cards only | 29 | Ref Joc Hik / Hik Hik Hik |
| No duplicates | 24 | Ref Joc Din / Pic Hik Cap |
| Without Jockey | 29 | Ref Hik Hik / Pic Hik Hik |
| Without Jockey or Chef | 29 | Ref Hik Hik / Pic Hik Hik |
| Unique names, no Jockey | 23 | Doc Hik Ref / Din Cap Pic |
| At most one Jockey | 29 | Ref Joc Hik / Hik Hik Hik |
| At most two Jockeys | 29 | Ref Joc Hik / Hik Hik Hik |
| Includes Defender | 26 | Def Hik Joc / Hik Hik Hik |

**Allow stacks.** Here the first column counts every physical Chef on the team, including singles. Each extra adds 2, or 4 across from Captain. No adjacent card changes its bonus when a stack grows. For each layout, putting all extra cards in one doubled stack if available gives the highest score. Chf×3 means three in one spot, built over three separate turns.

| Chefs used | Best ★ | Example, top row / bottom row |
| --- | --- | --- |
| 1 | 26 | Joc Hik Hik / Chf Hik Hik |
| 2 | 30 | Chf×2 Hik Hik / Cap Hik Hik |
| 3 | 34 | Chf×3 Hik Hik / Cap Hik Hik |
| 4 | 38 | Chf×4 Hik Hik / Cap Hik Hik |
| 5 | 42 | Chf×5 Hik Hik / Cap Hik Hik |
| 6 | 46 | Chf×6 Hik Hik / Cap Hik Hik |
| 7 | 50 | Chf×7 Hik Hik / Cap Hik Hik |
| 8 | 54 | Chf×8 Hik Hik / Cap Hik Hik |

The first table uses one card per spot. The second allows stacks. Both start with all 15,939,423 layouts allowed by the copy counts below. Left-right and top-bottom reflections share a score. The script checks one representative of each of the 4,000,650 reflection classes. A quarter-turn would change Captain, so vertical and horizontal pairs stay distinct.

These ceilings measure scoring potential only. Getting these exact cards while rivals compete for them is a separate problem. The [historical v29 balance report](BALANCE-29.md) predates the changes to DJ, Doctor, Disney and Spreadsheet.

## Card key

| Key | Des | Copies | ★ | Ability | Effect |
| --- | --- | --- | --- | --- | --- |
| Doc | Doctor | 3 | 1 | Resuscitate | Add any card from the Discard pile to your hand or team. |
| DJ | DJ | 4 | 2 | Remix | Rearrange your team however you wish. Then Attack: Swap 1 card from a rival team with one from your hand. |
| Cos | Costco | 3 | 1 | Buy in Bulk | Draw 2 cards. |
| Dis | Disney | 5 | 2 | FastPass | Play another Des, then draw 1 card. |
| Ref | Ref | 4 | 1 | Official Ruling | Double ★ for adjacent Pickle, Skipper, and Jockey.<br><small>(Apply multiplication last.)</small> |
| Def | Defender | 7 | 0 | Maximum Security | Blocks attacks. Play when attacked or during normal turn. Adjacent teammates are protected from attacks. |
| Joc | Jockey | 5 | 0 | Photo Finish | +1★ per adjacent card. |
| Con | Contractor | 5 | 1 | Home Inspection | Attack: See a rival’s full hand. Take any 1 card. |
| Pic | Pickle | 6 | 3 | Rally | Attack: Challenge a rival to rock paper scissors. Winner takes 1 card from loser’s team and adds to their hand. |
| Din | Diner | 4 | 3 | Gluten-free Menu | Attack: Ask a specific rival for a specific Des. If it’s in their hand, you take it. If not, they choose a card to give you. |
| Ski | Skipper | 5 | 2 | Takeout | Attack: Discard 1 Des from a rival’s team. |
| Bar | Bartender | 4 | 2 | On the House | Attack: Send 1 rival card to Discard. Replace it with a card from your hand. |
| Aud | Spreadsheet | 1 | 1 | Audit | Guess each rival’s hand size. For each hit, take 1 Des from their team into your hand. (Cannot be blocked.) |
| Chf | Chef | 8 | 2 | Pancake Stack | +2★ for each extra Chef stacked in this spot. Stack stays together. |
| Cap | Captain | 4 | 2 | All Aboard | Double ★ for the card directly above or below.<br><small>(Apply multiplication last.)</small> |
| Hik | Hiker | 4 | 1 | Summit | +2★ per adjacent card with 0★ or 1★. |

## 1 · Allies

Read from the **row ability** toward the **column teammate**. A number is the extra score that the row ability creates in an isolated pair. Add the reverse cell to count both abilities, including the diagonal twice for two copies. A vertical arrow restricts the bonus to the same column. A dot means no special interaction in that direction. Every occupied slot still contributes printed stars.

For example, Jockey → Ref earns +1 for an occupied edge. Ref → Jockey adds the same subtotal again, +1. Their pair scores 3. With more adjacent cards, recompute the whole subtotal before applying one double. Pair bonuses cannot simply be summed across a full team. The generator checks both orientations of every pair against the live scorer.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Con | Pic | Din | Ski | Bar | Aud | Chf | Cap | Hik |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive | revive |
| DJ | offer move | offer move | offer move | offer move | offer move | offer move | offer move | offer move | offer move | offer move | offer move | offer move | offer move | offer move | offer move | offer move |
| Cos | dig | dig | dig | dig | dig | dig | dig | dig | dig | dig | dig | supply | dig | dig | dig | dig |
| Dis | play | play | play | chain | play | · | play | play | play | play | play | play | play | play | play | play |
| Ref | · | · | · | · | · | · | +1 | · | +3 | · | +2 | · | · | · | · | · |
| Def | hand guard | hand guard | hand guard | hand guard | hand guard | hand | hand guard | hand guard | hand guard | hand guard | hand guard | hand guard | hand guard | hand guard | hand guard | hand guard |
| Joc | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 | +1 |
| Con | · | · | · | · | · | · | · | · | · | scout | · | · | count | · | · | · |
| Pic | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Din | · | · | · | · | · | · | · | · | · | · | · | · | track | · | · | · |
| Ski | seed | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Bar | seed skip | skip | skip | skip | live | live | live | skip | skip | skip | skip | skip | skip | live | live | live |
| Aud | repeat | · | · | · | · | · | · | · | · | · | · | · | N/A | · | · | · |
| Chf | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · |
| Cap | ↕+1 | ↕+2 | ↕+1 | ↕+2 | ↕+1 | · | ↕+1 | ↕+1 | ↕+3 | ↕+3 | ↕+2 | ↕+2 | ↕+1 | ↕+2 | ↕+2 | ↕+1 |
| Hik | +2 | · | +2 | · | +2 | +2 | +2 | +2 | · | · | · | · | +2 | · | · | +2 |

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

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Con | Pic | Din | Ski | Bar | Aud | Chf | Cap | Hik |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | · | ↓7 | · | · | · | · | · | · | ↓7 | · | recover ↓7 | recover ↓7 | ↓7 | · | · | · |
| DJ | trade7 | trade6 ↓6 | trade7 | trade6 | trade10 | trade6 placed | trade10 | trade7 | trade8 ↓6 | trade8 | trade6 ↓6 | trade6 ↓6 | trade7 ↓6 | trade6 | trade8 | trade14 |
| Cos | · | ↓7 | · | · | · | · | · | · | ↓7 | · | ↓7 | ↓7 | ↓7 | · | · | · |
| Dis | · | ↓6 | · | · | · | · | · | · | ↓6 | · | ↓6 | ↓6 | ↓6 | · | · | · |
| Ref | · | ↓10 | · | · | · | · | · | · | ↓10 | · | ↓10 | ↓10 | ↓10 | · | · | · |
| Def | · | block ↓6 | · | · | · | · | · | block | block ↓6 | block | block ↓6 | block ↓6 | ↓6 | · | · | · |
| Joc | · | ↓10 | · | · | · | · | · | · | ↓10 | · | ↓10 | ↓10 | ↓10 | · | · | · |
| Con | see | see ↓7 | see | see | see | see | see | see | see ↓7 | see | see ↓7 | see ↓7 | see ↓7 | see | see | see |
| Pic | duel7 | duel6 ↓8 | duel7 | duel6 | duel10 | duel6 placed | duel10 | duel7 | duel8 ↓8 | duel8 | duel6 ↓8 | duel6 ↓8 | duel7 ↓8 | duel6 | duel8 | duel14 |
| Din | ask | ask ↓8 | ask | ask | ask | ask | ask | ask | ask ↓8 | ask | ask ↓8 | ask ↓8 | ask ↓8 | ask | ask | ask |
| Ski | cut7 | cut6 ↓6 | cut7 | cut6 | cut10 | cut6 placed | cut10 | cut7 | cut8 ↓6 | cut8 | cut6 ↓6 | cut6 ↓6 | cut7 ↓6 | cut6 | cut8 | cut14 |
| Bar | swap7 | swap6 ↓6 | swap7 | swap6 | swap10 | swap6 placed | swap10 | swap7 | swap8 ↓6 | swap8 | swap6 ↓6 | swap6 ↓6 | swap7 ↓6 | swap6 | swap8 | swap14 |
| Aud | audit7 track | audit6 track ↓7 | audit7 track | audit6 track | audit10 | audit6 track | audit10 | audit7 track | audit8 track ↓7 | audit8 track | audit6 ↓7 | audit6 track ↓7 | N/A | audit6 | audit8 | audit14 |
| Chf | · | ↓6 | · | · | · | · | · | · | ↓6 | · | ↓6 | ↓6 | ↓6 | · | · | · |
| Cap | · | ↓8 | · | · | · | · | · | · | ↓8 | · | ↓8 | ↓8 | ↓8 | · | · | · |
| Hik | · | ↓14 | · | · | · | · | · | · | ↓14 | · | ↓14 | ↓14 | ↓14 | · | · | · |

### How much can a target cost?

Use one card per spot. Put the target at top center. Fill both top corners and the spot directly below the target, leaving both lower corners empty. Compare the engine score before and after clearing the target across every legal layout with an unprotected target, folding left-right mirrors and respecting the deck’s copy counts. The last column also checks protected targets because Audit can take them. The examples hit the high end for an unprotected target. The low end applies only to this test with three occupied adjacent cards. A lone Jockey is worth 0. Extra support elsewhere can make a removed multiplier redundant.

| Target | Layouts | Alone | Low | High | Left, right and below at high | Audit high |
| --- | --- | --- | --- | --- | --- | --- |
| Doctor | 1,770 | 1 | 1 | 7 | Hik Hik Hik | 7 |
| DJ | 1,771 | 2 | 2 | 6 | Joc Joc Cap | 6 |
| Costco | 1,770 | 1 | 1 | 7 | Hik Hik Hik | 7 |
| Disney | 1,771 | 2 | 2 | 6 | Joc Joc Cap | 6 |
| Ref | 1,771 | 1 | 1 | 10 | Pic Pic Pic | 10 |
| Defender | 2,145 | 0 | 0 | 6 | Hik Hik Hik | 6 |
| Jockey | 1,771 | 0 | 3 | 10 | Ref Hik Hik | 10 |
| Contractor | 1,771 | 1 | 1 | 7 | Hik Hik Hik | 7 |
| Pickle | 1,771 | 3 | 3 | 8 | Ref Joc Joc | 8 |
| Diner | 1,771 | 3 | 3 | 8 | Joc Joc Cap | 8 |
| Skipper | 1,771 | 2 | 2 | 6 | Ref Joc Joc | 6 |
| Bartender | 1,771 | 2 | 2 | 6 | Joc Joc Cap | 6 |
| Spreadsheet | 1,470 | 1 | 1 | 7 | Hik Hik Hik | 7 |
| Chef | 1,771 | 2 | 2 | 6 | Joc Joc Cap | 6 |
| Captain | 1,771 | 2 | 3 | 8 | Joc Joc Cap | 8 |
| Hiker | 1,771 | 1 | 1 | 14 | Hik Hik Cap | 14 |

## 3 · Bartender’s gift table

Count single cards here. Replacing an actual stack removes every card in it. DJ moves stacks intact. Split them into individual cards only in a hand or discard pile.

The **row is your gift**. The **column is their displaced teammate**. The target sits at top center, with Ref to the left, Jockey to the right and Hiker directly below. The lower corners are empty. Numbers show **stars taken from the rival**. Positive helps you. Negative helps them. Assume no block. A rival holding Defender can use either empty corner. The numbers include changes to every adjacent card. No gift uses its play power.

**Resolve in order.** Choose a rival teammate to discard, then show the replacement from your hand. Let the rival block before moving either card. A block places Defender on their team, leaves the target in place and keeps the gift in the giver’s hand. Otherwise discard the target and place the gift there. Recount the team. A gifted Bartender cannot start a second exchange.

| ↓ / → | Doc | DJ | Cos | Dis | Ref | Def | Joc | Con | Pic | Din | Ski | Bar | Aud | Chf | Cap | Hik |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Doc | 0 | −1 | 0 | −1 | +1 | −1 | +5 | 0 | +3 | 0 | +1 | −1 | 0 | −1 | 0 | +6 |
| DJ | +1 | 0 | +1 | 0 | +2 | 0 | +6 | +1 | +4 | +1 | +2 | 0 | +1 | 0 | +1 | +7 |
| Cos | 0 | −1 | 0 | −1 | +1 | −1 | +5 | 0 | +3 | 0 | +1 | −1 | 0 | −1 | 0 | +6 |
| Dis | +1 | 0 | +1 | 0 | +2 | 0 | +6 | +1 | +4 | +1 | +2 | 0 | +1 | 0 | +1 | +7 |
| Ref | −1 | −2 | −1 | −2 | 0 | −2 | +4 | −1 | +2 | −1 | 0 | −2 | −1 | −2 | −1 | +5 |
| Def | +1 | 0 | +1 | 0 | +2 | 0 | +6 | +1 | +4 | +1 | +2 | 0 | +1 | 0 | +1 | +7 |
| Joc | −5 | −6 | −5 | −6 | −4 | −6 | 0 | −5 | −2 | −5 | −4 | −6 | −5 | −6 | −5 | +1 |
| Con | 0 | −1 | 0 | −1 | +1 | −1 | +5 | 0 | +3 | 0 | +1 | −1 | 0 | −1 | 0 | +6 |
| Pic | −3 | −4 | −3 | −4 | −2 | −4 | +2 | −3 | 0 | −3 | −2 | −4 | −3 | −4 | −3 | +3 |
| Din | 0 | −1 | 0 | −1 | +1 | −1 | +5 | 0 | +3 | 0 | +1 | −1 | 0 | −1 | 0 | +6 |
| Ski | −1 | −2 | −1 | −2 | 0 | −2 | +4 | −1 | +2 | −1 | 0 | −2 | −1 | −2 | −1 | +5 |
| Bar | +1 | 0 | +1 | 0 | +2 | 0 | +6 | +1 | +4 | +1 | +2 | 0 | +1 | 0 | +1 | +7 |
| Aud | 0 | −1 | 0 | −1 | +1 | −1 | +5 | 0 | +3 | 0 | +1 | −1 | N/A | −1 | 0 | +6 |
| Chf | +1 | 0 | +1 | 0 | +2 | 0 | +6 | +1 | +4 | +1 | +2 | 0 | +1 | 0 | +1 | +7 |
| Cap | 0 | −1 | 0 | −1 | +1 | −1 | +5 | 0 | +3 | 0 | +1 | −1 | 0 | −1 | 0 | +6 |
| Hik | −6 | −7 | −6 | −7 | −5 | −7 | −1 | −6 | −3 | −6 | −5 | −7 | −6 | −7 | −6 | 0 |

Giving Ref instead of Costco costs the rival 1 fewer stars here. Ref doubles the adjacent Jockey. If that Jockey already has a boost, recheck the board before choosing. A gift that preserves an occupied edge also preserves Jockey’s bonus for that edge.

### How each Des works as a gift

| Gift | Effect on the rival team |
| --- | --- |
| Doctor | No recovery. The displaced card stays in the discard pile. |
| DJ | No trade or rearrangement. The gift stays in the target’s spot. |
| Costco | No extra draw. Check for Hiker nearby. |
| Disney | No extra play or draw. |
| Ref | Double each eligible adjacent card once, even if Ref arrives as a gift. |
| Defender | Zero printed stars. Protect adjacent teammates except Defenders. |
| Jockey | Count every occupied adjacent card. With three adjacent cards, Jockey earns three bonus stars. |
| Contractor | No inspection or hand transfer. |
| Pickle | No Rally. Three printed stars can still benefit from Ref. |
| Diner | No request for a card. |
| Skipper | No removal. Ref can still double Skipper. |
| Bartender | No second gift. |
| Spreadsheet | No guesses or theft. Check for an adjacent Hiker. |
| Chef | Two printed stars. The gift replaces the target, even a stack. A later Chef play can build on it. |
| Captain | Double the card in the opposite row of the same column if it has no other double. |
| Hiker | Gain two stars per adjacent card showing zero or one. Use printed values, even beside a doubled card. |

- **A gift can help two adjacent cards.** In this position, gifted Spreadsheet cannot steal a teammate. Jockey gains one for the occupied spot and Hiker gains two for a low adjacent card. The rival loses 5 stars if Spreadsheet replaces Jockey.
- **A gifted Defender protects all three adjacent cards from Attacks.** In this layout he shields Ref, Jockey and Hiker immediately. Rivals can still target Defender himself. Audit can take any of them.
- **Steal now, play later.** Taking a gifted Costco into hand after a Rally or Audit grants no draw. Playing Costco on a later regular turn grants two extra cards. A final replacement grants none.

## 4 · Reproduce at the table

Read each row left to right, top row first. A slash separates the rows. A dash marks an empty slot. Changes isolate the team score, excluding anyone’s hand value, play powers and permanent stars.

| Situation | Before | After | Team ★ | Why |
| --- | --- | --- | --- | --- |
| Ref at the hub | Joc – Pic / – Ski – | Joc Ref Pic / – Ski – | 5 → 13 (+8) | One new body feeds Jockey. Ref doubles three local subtotals. |
| Second whistle | Ref Joc – / – – – | Ref Joc Ref / – – – | 3 → 6 (+3) | Another occupied adjacent card matters to Jockey. Another multiplier does not. |
| Two Captains | – Cap – / – – – | – Cap – / – Cap – | 2 → 8 (+6) | Facing Captains double one another. Put them side by side instead and both stay at two. |
| Chef stack | Hik Chf – / – Cap – | Hik Chf×2 – / – Cap – | 7 → 11 (+4) | On a later turn, add one Chef for two more stars, doubled by Captain. Chef has two printed stars, so Hiker gets no bonus. |
| Doctor fills a gap | Doc Ref – / – – – | Doc Ref Pic / – – – | 2 → 8 (+6) | Recover Pickle from discard into the spot beside Ref. Pickle scores six without starting a Rally. |
| Hiker threshold | Chf Hik – / – Cap – | Chf Hik Def / – Cap – | 6 → 10 (+4) | Block an attack beside Hiker to give him +2. Captain doubles Hiker’s whole subtotal. |
| Remix trade | Ref Pic – / – – – | Ref Cos – / – – – | 7 → 2 (−5) | After rearranging your team, take the rival’s Pickle into hand. Put Costco from your hand in his spot. Nobody draws or starts a Rally. |
| Remix with blanks | Joc – Ref / DJ – Pic | Joc Ref Pic / DJ – – | 10 → 13 (+3) | Use DJ to place Ref between two athletes. No play powers repeat. |
| Audit through protection | Joc Def Def / Chf Hik Cap | – Def Def / Chf Hik Cap | 9 → 7 (−2) | A correct guess lets Spreadsheet take Jockey from beside Defender. Audit cannot be blocked. |
| Unblocked Rally theft | Ref Joc Hik / – – – | Ref – Hik / – – – | 8 → 2 (−6) | Jockey goes to the Rally winner’s hand. Doctor cannot retrieve him there. The winner must play him later to score him. |
| Final replacement | Ref Joc Chf×2 / Pic Cap Hik | Ref Joc Cos / Pic Cap Hik | 20 → 19 (−1) | Discard both Chefs to put Costco in their spot. Costco gives no draw. His one printed star adds two to Hiker. |
| Pass with a full team | Ref Joc Doc / Hik Cap Aud | Ref Joc Doc / Hik Cap Aud | 14 → 14 (0) | Start with one card, draw one and pass to keep both. If you still have a full team and two cards next turn, skip that draw. |
| Open a path | Joc Def Def / Chf Hik Cap | Joc – Def / Chf Hik Cap | 9 → 6 (−3) | Skipper can target the middle Defender even beside another Defender. Removing him exposes Jockey and Hiker. Captain stays protected. |
| Block from a corner | Doc Joc Ref / – Cos – | Doc Joc Ref / Def Cos – | 9 → 9 (0) | Skipper targets Jockey. Play a fresh Defender from hand in either open corner, even diagonally. This stops the attack, but Jockey is still a legal target next time. |
| Block into a gap | Ref Joc Doc / – – – | Ref Joc Doc / – Def – | 6 → 8 (+2) | Play Defender from hand below Jockey. Defender now protects Jockey and adds an adjacent card to his doubled score. |
| Full team • no block | Ref Joc Doc / Hik Cap Aud | Ref – Doc / Hik Cap Aud | 14 → 8 (−6) | Skipper targets Jockey. With no open spot you cannot block, even with Defender in hand. The attack opens a spot for a future block. |
| Expensive gift | Ref Cos Joc / – Hik – | Ref Joc Joc / – Hik – | 6 → 11 (+5) | Giving away Jockey beside Ref can hand the game to a rival. |
| Gifted Spreadsheet | Ref Joc Joc / – Hik – | Ref Aud Joc / – Hik – | 11 → 6 (−5) | No Audit occurs. Spreadsheet can still help an adjacent Hiker. |

## Playtest decisions

1. **Give Jockey a stress test.** Use the same shuffled deck order and first player in both runs. Compare the current rules with a limit of one Jockey per team. Record the first player to get Jockey, the number each player kept, final standings and how often the limit strands a card. Compare the +1 rule against the former +2 rule in a separate trial with the same starting hands. The ceiling alone cannot establish a dominant strategy.
2. **Test whether Audit rewards memory or arithmetic.** Shuffle all 72 cards once. Starting with the first player, deal one card at a time clockwise until everyone has three. Drawing one card and playing one preserves that count. A full team with at least two cards in hand skips the draw, so passing keeps the count steady and replacing a teammate costs one card before powers. With a full team and one card, draw one and pass to keep two. Starting empty, draw only one. Costco adds two. FastPass spends one extra card and draws one back if a card is available after any refill. Count each extra Des’s power separately. Diner and Contractor change two hand counts. DJ trades one card for one, unless he takes a stack. Ask one group to track public actions and another to play casually. Compare correct guesses per rival and successful thefts. The [v22 playtests](LINEUP-BALANCE.md) required every guess to be right before any theft. Keep those results separate. Run `node lineup-limit.mjs 768` to compare the same 768 starting deals with unlimited hands and the six-card trial. A forced discard can narrow the next guess or give Doctor a new target.
3. **Measure the cost of attacking.** Log blocked and unblocked attacks separately, actual team stars lost on both sides, which teammate was replaced and whether stolen cards were ever played. Compare Pickle and Skipper on sparse and crowded teams. Count how often a stolen Des is played later, and how often Doctor recovers Skipper’s target. For Audit, record how many rival teams lost a card. For Rally, distinguish a blocked challenge from an accepted duel and record who won each duel.
4. **Check gift choices.** Record the score change from each replacement. Track how often a gift helps an adjacent scorer. Count blocked attempts separately.
5. **Test a comeback from an empty hand.** After a hand theft or a surprise block, check that a player starting empty draws one and can play or must pass with Defender. Track how often this leaves exactly one legal choice of Des and whether the choice of slot still feels meaningful.

Regenerate with `node lineup-matrix.mjs`. Scores are deterministic engine comparisons. Timing notes interpret the rules. This report assigns no probabilities or win rates to individual matchups.

# Des Club Deal

Build three different clubs before anyone else. Each club needs two named Deses. Only one pair per club scores. Both cards in a pair are protected. All spares and unpaired Deses are exposed.

| Club | Partners |
| --- | --- |
| Checkup | Doctor and Home Inspector |
| Nightlife | DJ and Bartender |
| Food | Costco and Dinner |
| Adventure | Disney and Jockey |
| Court | Ref and Pickleball |
| Ice | Defender and Curling |

## At the table

Shuffle 112 cards together. Deal exactly three to each of four players. Put a bank and a team in front of each player. Keep all bank cards face up. Take turns clockwise.

1. On the first lap, start with your three cards. After resolving your first play, draw 1, 2, 2 or 3 cards according to seat order. If you pass before playing, you miss that draw. On later laps, draw two at the start, or five if your hand is empty.
2. Spend up to two plays. A Des joins your team and fires immediately. A Money card enters your bank. Choose whether to use an Action and discard it or deposit it for its printed amount. Disney and Double Shift can earn at most one bonus play between them each turn.
3. End whenever you like. Discard down to seven. Shuffle discards into a new deck when needed. Draw what's available if short.

Hostile Takeover, Switcheroo, Rain Check, Double Shift, Party Crash and Full House are Actions. Pizza and Carrot Cake are Money. All 12 club members are Deses. See the in-game guide for the face values and exact effects. Full House counts each represented club once, including incomplete clubs. It needs at least one teammate. A Des with no legal target draws one instead. An Action without a legal target can still be banked.

## Rent and raids

Name one rival and all cards involved before a theft, return or swap. Announce the full charge for a bill. The rival can discard one Defender from hand to cancel. The attacking Des stays on the table and the used Action still goes to the discard pile. Playing Defender on your own turn gives you a teammate and a draw but spends that chance to block.

The debtor chooses bank cards to pay, one at a time. Only after the bank empties can the debtor pay with exposed Deses. Stop when the bill is covered or the payer has no assets left. No change or outstanding balance. Payments keep their category. Cash stays banked, Deses stay on the table. Transferred Deses never trigger powers.

For example, a rival charges $3 when you have $2 banked and a lone Ref. If you pass on a block, pay $2 and send Ref over for the balance, even though he's worth $2. If they already own Pickleball, the Court pair immediately becomes protected.

Check for three completed clubs after resolving each play. A swap completing both players’ third clubs gives them a shared win. After 20 rounds, most clubs wins, then banked dollars, then share any remaining tie.

## Playtest record

Run `node deal-test.mjs 5008` from the repo root. A fixed seed of 7321 drives both successive tournaments. The script rotates the opening player and strategies, hides rival hands from bots, checks every choice and counts cards after each step in the first 50 games of each tournament.

In an early 1,000-game trial with everyone drawing two immediately, first seat won 35%. Delaying the opening draw until after the first play makes players use their actual three-card deal. A 1/1/2/3 opening produced seat wins of 28.33%, 21.87%, 24.84% and 24.96%. The current 1/2/2/3 deal produced 26.68%, 27.86%, 23.28% and 22.18%. Rotate first player across matches.

| Policy | Current win share |
| --- | ---: |
| Balanced, used in the browser | 24.90% |
| More aggressive rent and raids | 26.04% |
| Higher bank priority | 24.74% |
| Lower attack priority | 24.32% |

The four-policy tournament averaged 3.61 rounds. The longest game took seven. There were 68,091 target choices and 38,920 payment choices. All 5,008 games finished before the cap. In the second 5,008 games, a random player who spent all available plays took 0.50% against three balanced bots. This tests legal moves and tactics but doesn't predict the difficulty for a new human. Check whether players understand when to bank early, whether the quick games feel satisfying, and whether deliberately feeding another player a third club through a swap feels fair.

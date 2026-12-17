# Des Double Dare

[Play this variant](https://alexqmcdonnell.github.io/des-game/?game=flip) · Four seats · Four heats · Highest score wins

A push-your-luck game inspired by Flip 7. Here the risk comes from repeating **Des’s job**. Two different 3s are safe. Your first big decision comes before the first flip. A four-point starter is attractive, but Doctor can salvage a bust and a well-chosen teammate can complete a duo.

## Set up and play

Use the 72 numbered Des cards. Set Food and Tricks aside. Use the numbers on the cards and the powers below. Use a score pad and a marker to track any pending serve, shield or point loss.

1. Shuffle all 72 cards for each heat. Deal three face down to each player. Everyone chooses one starter in secret. Reveal together and shuffle the other eight cards back into the draw pile. Starters score their printed number. Duos and Doctor work from the start. The other four powers only work when flipped.
2. Starting with the first player and going clockwise, **bank** or **flip**. Banking adds the current run to your permanent score. Sit out until the next heat. No one can touch those points.
3. Flip one card from the top. A new role joins your row. Resolve its power. If it’s your sixth different role, add three points and automatically bank. Otherwise wait for your next turn.
4. A repeated role busts your run before it can activate. Score zero for this heat unless protected by Defender or Doctor. Keep all played cards face up until the heat ends.
5. Skip anyone who has banked or busted. Once everyone is out, pass the opening seat clockwise and start a fresh heat. After four heats, the highest score wins. Share tied wins.

## Scoring and interference

Add the printed numbers and **three points per complete duo**. The duos are DJ and Bartender, Costco and Dinner, Disney and Jockey, and Home Inspector and Spreadsheet. Both cards must be in your own row. Add the six-card bonus separately.

| Role | Number | Copies | Effect |
| --- | ---: | ---: | --- |
| Doctor | 1 | 5 | On a bust, bank exactly three points. |
| Defender | 2 | 7 | When flipped, protect against the next repeat this heat. Set that repeat aside face up and continue playing. The shield is used up. |
| Pickleball | 3 | 7 | Choose an active rival who has no pending serve. They must flip on their next turn. |
| Ref | 4 | 3 | Make one active rival bank immediately, even if they have a pending serve. |
| Curling | 4 | 3 | Cut one active rival’s positive live score by two, down to a minimum of zero. Future cards score normally. |
| Dinner / Spreadsheet | 1 | 6 / 5 | Duo bonuses only. |
| Costco / Jockey | 2 | 9 / 8 | Duo bonuses only. |
| DJ / Bartender / Home Inspector | 3 | 5 / 5 / 7 | Duo bonuses only. |
| Disney | 4 | 2 | Duo bonus only. |

An attack requires one eligible target if there is one. Otherwise keep the card’s points. Defender only stops a repeat. Doctor pays exactly three even after Curling. A repeated Defender can consume the shield but cannot renew it.

**Example.** You have DJ and Bartender. The pair scores nine points. If no other copies are visible, four DJs and four Bartenders remain. Your repeat risk is eight divided by the remaining deck size. Another player flipping DJ lowers that numerator to seven. Your own next flip could still pair a different number safely. The digital game shows the live count and rounded percentage.

## Bot decisions and tests

The bots weight possible flips by the remaining visible counts, then compare the value of banking against up to two further draws. They account for duos, protection and the jackpot. Their estimate omits future rival interventions. They push harder when behind and bank a winning lead if every other seat is out in the last heat. Ruby accepts more risk, Miles follows expected points more closely, and Vera prefers banking. They never need the order of the deck or a rival’s private options.

Early trials let a starting Defender provide protection and paid six bonus points. Bots selected Defender 4,313 times in 16,000 opening choices. In a separate 1,000-game test, always flipping earned 40.98% of wins against 49.68% for the balanced bot, with two weaker baselines. Reducing the jackpot to three and making the shield flip-only cut automatic protection and kept banking competitive.

Run `node flip-test.mjs 5000` for the current 15,000 seeded games. Each matchup randomly assigns the four strategies to seats each game. The opening position rotates each heat. A tie splits one win equally.

| Matchup | Win shares in listed order | Busts per player-heat | Six-card banks per player-heat |
| --- | --- | ---: | ---: |
| Balanced, safe, bold, bank at three | 32.90%, 29.78%, 32.94%, 4.37% | 34.35% | 13.31% |
| Balanced, random, always flip, bank at three | 48.96%, 1.61%, 36.16%, 13.27% | 30.65% | 12.70% |
| Balanced in every seat, shown by seat | 24.60%, 25.08%, 26.40%, 23.91% | 41.27% | 18.19% |

A fixed three-card stop underperforms. Always flipping remains competitive. The bots rarely choose Dinner as a starter, so watch whether people find the duo appealing enough to pass on higher numbers. During physical playtests, track downtime after an early Ref and whether the six-card finish tempts players to keep risking a good bank.

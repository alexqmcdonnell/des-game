# Des After Hours

[Play the draft](https://alexqmcdonnell.github.io/des-game/?game=draft) · [Game and bots](draft.mjs) · [Simulation](draft-test.mjs)

**Four players · Three cards in hand · Three rounds of four picks**

Draft a four-person lineup. Your choice matters twice. You score the card you keep, and the next player gets to choose from the two you leave behind. Picking the same Des as someone else on the very same reveal earns you both an Encore.

## Set up

Shuffle the 72 numbered Deses from the [Three Sevens deck](design/sevens/current.pdf), pages 1–8. Set aside all Food and Tricks. For this game, use the names and suits below. Ignore the printed numbers and powers. The digital game shows the new scoring on each card.

| Suit | Roles and copies | Score for one lineup |
| --- | --- | --- |
| Party | DJ × 5, Costco × 9, Disney × 2, Dinner × 6, Bartender × 5 | One, two, three or four **different names** earn 1, 4, 7 or 11 points total. |
| Crew | Doctor × 5, Defender × 7, Home Inspector × 7, Spreadsheet × 5 | Score 5 per pair. Names can match. A lone Crew scores zero. |
| Sports | Ref × 3, Jockey × 8, Pickleball × 7, Curling × 3 | Score 1 each. The sole leader gets 4 extra. Tied leaders get 2 extra each. No Sports means no bonus. |

For a physical game, keep a pencil and paper handy. Write the four names in columns. Note Encore bonuses as you reveal and add the lineup scores at the end of each round.

## Draft together

1. Deal **three cards each**. Choose one in secret and put it face down. Everyone reveals together. Keep each pick face up in front of its owner.
2. Check for an **Encore**. Anyone whose exact Des also appeared in another player’s pick gets 2 points. Three players revealing Jockey each get 2, never 4. Two different Sports roles don’t match.
3. Pass the other two cards clockwise. Everyone draws one more from the deck, restoring their hand to three. Repeat until everyone has kept four cards.
4. After pick four, discard your two spare cards. Score all three suits in your lineup and add your Encores. Retire the lineup. Never reshuffle.
5. Deal three fresh cards each for the next round. Pass **counterclockwise in round two**, then clockwise again in round three. After the third round the highest total wins. Tied winners share the win.

Each round uses 24 cards. Twelve go into starting hands and twelve refill the hands across the first three passes. The game ends with the deck empty. The screen shows live estimates, so the displayed Sports bonus can change until the fourth reveal.

## What makes a hard pick?

On pick three you have Doctor and DJ face up. Ruby has Costco and Disney and will receive your pass. You hold Defender, Dinner and Jockey. Defender completes a Crew pair worth 5 points. Dinner increases your Party score by 3 and keeps Ruby from using that Dinner in a big Party finish. Jockey could secure the Sports lead if nobody else has picked Sports. On pick four, nobody passes cards, so there’s no reason to worry about what you leave behind.

For an example of final scoring, Doctor, Defender, DJ and Dinner earn 5 for Crew and 4 for Party. If you and Vera both picked DJ on the second reveal, add 2 for a total of **11**.

## Playtest evidence

Run `node draft-test.mjs 6000` from the repository root. Each of two tournaments uses 6,000 games with a fixed seed. All 24 assignments of the four policies to seats appear 250 times each. Tied winners split one unit of win credit. The checks cover three-card hands, no early reveals, 48 individual choices per game and conservation of the full deck.

| Policy | Win credit | Mean points |
| --- | ---: | ---: |
| Balanced | 27.38% | 29.33 |
| Party preference | 22.00% | 28.84 |
| Crew preference | 22.09% | 28.77 |
| Sports preference | 28.53% | 29.60 |

The first experimental build gave 6 per Crew pair and 1, 3, 6 or 10 for Party. The Crew policy earned 56.26% of win credit in 6,000 games. This led to lowering the pair reward and raising Party scores. We also changed the bot heuristics and seat assignments, so the observed difference includes those changes.

The revised four-policy tournament had 13.63% shared wins. Seat shares ranged from 24.10% to 26.10%. In a second tournament, one random picker against three balanced bots earned 3.11% win credit.

Bots estimate how much the next player could gain from the best card passed. They also estimate likely Encore matches using their own cards, the visible lineups and role frequencies. They cannot read hidden picks or opponents’ hands. All strategic policies use the same evaluation with different preferences, so a strong untested strategy could still exist.

In human sessions, watch whether anyone can predict an Encore, whether players discuss the pass direction, and whether the Sports bonus swings the last pick too often. The simultaneous draft and passing rhythm draw inspiration from *Sushi Go!*.

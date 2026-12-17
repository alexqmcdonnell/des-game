# Des Decisions • Three Sevens

[Play online](https://alexqmcdonnell.github.io/des-game/) · [Print the cards](design/sevens/current.pdf) · [Card data](roles.mjs) · [Rules engine](seven-engine.mjs)

**Four players. Three Deses each. Bank each of these three trios once.**

| Trio | Example |
| --- | --- |
| 1 + 2 + 4 | Doctor, Jockey, Ref |
| 1 + 3 + 3 | Dinner, DJ, DJ |
| 2 + 2 + 3 | Costco, Defender, Bartender |

Your **live team** is the row of Deses you have on the table. Play one Des, add him to the row and use his power straight away. At the end of your turn, you may move three live cards into your **bank** to lock in a new trio. Banked cards are safe forever. They no longer provide powers, can’t block and can’t score twice.

Repeated names are fine. What matters is the combination of numbers. Once you have banked 1 + 2 + 4, your next trio must be 1 + 3 + 3 or 2 + 2 + 3.

## Set up the table

1. Separate the **72 numbered Deses**, **9 Food cards** and **18 Tricks**. Shuffle the Deses and deal exactly three to each player, face down. There are no guaranteed roles.
2. Shuffle the nine Food cards into the remaining 60 Deses. This is the **main deck**. Leave room for a face-up discard pile.
3. Shuffle the Tricks separately. Turn three face up between the players. These are shared. Put the rest in a stack nearby with its own discard pile.
4. Leave room in front of each player for a live team and three banked trios. Keep the numbers visible. Pick a starting player and go clockwise. Each player takes one turn per round.

Keep hands private, including their sizes. Spreadsheet Des rewards tracking what other players have drawn and played. Keep the two discard piles and all live and banked cards public.

## Take a turn

1. **Start.** If your hand is empty, draw three. If you already have Costco live, draw one more, even if you have several Costcos.
2. **Play one Des** from your hand if you can. Put him face up on your live team and resolve his full power.
3. **Fit in two optional actions.** You may use one Food card from your hand and one shared Trick. Each can go before or after the Des, in either order. Finish each effect before starting another. Double Shift only works after your normal play. A Trick is used immediately and goes to the Trick discard pile. Food goes to the main discard pile after its effect resolves.
4. **Bank at most one new trio.** Choose the exact live cards to set aside. If you could bank two different trios, pick one. You can also decline to bank.
5. **Refill.** Draw from the main deck until you have at least three cards. Keep all extras. Replace any missing shared Trick from the Trick deck. Pass clockwise.

**Two Deses per turn is the limit.** Disney can grant the second play. If Disney goes second, he cannot grant a third. If he goes first and you have no 1 or 2 in hand, draw one instead.

If you have no Des to play, you can still use a legal Trick or Food. When a deck runs out, reshuffle its own discards. If there still aren’t enough cards, take what is available. A Des with no legal attack target stays live and draws one card instead. A blocked attack gets no consolation draw.

**Winning.** When someone banks all three trios, finish the round. Players who have finished are safe from further targeting. Everyone with all three wins. If nobody finishes by the end of round 15, the player with the most banked trios wins, sharing any tie. Record these games separately so the round limit doesn’t hide stalled finishes.

## Attacks and blocks

First name the target and any public choices, including both cards for a swap or the number for Party Crash. The target decides whether to discard a **Defender** from hand or from their live team. They may even spend the Defender being targeted. One Defender cancels one whole attack, before any hand inspection, trade or Rally. A second attack needs a second Defender.

The attacking Des stays live. An attacking Trick is spent even when blocked. Discarding a Defender gives no immediate refill. If the target passes, finish the attack. Trading or stealing a live Des moves him without triggering his play power. A card taken into hand can be played normally later.

**Rally.** Pickleball challenges a rival with at least one live Des. After the chance to block, play Rock, Paper, Scissors. Reveal simultaneously. Rock beats Scissors, Scissors beats Paper, Paper beats Rock. Ties score nothing. The first player to win two throws chooses one live Des from the loser’s team and moves him to their own. The target can win and take Pickleball himself.

## Card list

### Numbered Deses

| Value | Des | Copies | Power | Effect |
| ---: | --- | ---: | --- | --- |
| 1 | Doctor | 5 | Resuscitate | Take a discarded Des into hand. If there’s none, draw two. |
| 1 | Dinner | 6 | Gluten-free Menu | Attack a rival to take all their Food from hand. If they have none, draw one. |
| 1 | Spreadsheet | 5 | Audit | Guess each rival’s hand size, including Food, before anyone answers. Draw one card per correct guess. |
| 2 | Costco | 9 | Buy in Bulk | Draw one now. Draw one at the start of each turn while you have at least one live Costco. |
| 2 | Jockey | 8 | Photo Finish | Reveal two. If the numbers differ, keep one and discard the other. Otherwise discard both. |
| 2 | Defender | 7 | Not Today! | Play normally as a 2, or spend from hand or live team to block one attack against you. |
| 3 | DJ | 5 | Remix | Shuffle all active hands and main discards into the main deck. Deal each active player three. |
| 3 | Home Inspector | 7 | Just a Quick Look | Attack. Privately inspect a rival’s whole hand. Take one card. They draw one. |
| 3 | Pickleball | 7 | Rally | Attack. Win two throws of Rock, Paper, Scissors before your rival to steal a live Des. |
| 3 | Bartender | 5 | Soft Drink Special | Give a rival one card from your hand, then draw two. If you have nothing to give, draw one instead. |
| 4 | Ref | 3 | Flag on the Play | Attack. Discard one live Des from a rival’s team. |
| 4 | Curling | 3 | Takeout | Attack. Choose one of your live Deses and one of a rival’s and trade them. |
| 4 | Disney | 2 | FastPass | Immediately play a 1 or 2 from hand and use its power. |

### Food and shared Tricks

| Card | Copies | Effect |
| --- | ---: | --- |
| Gluten-free Pizza | 5 | Extra Slice. Draw two cards. |
| Gluten-free Carrot Cake | 4 | Second Helping. Take a discarded Des into hand. If none is available, the Food is spent. |
| Switcheroo | 4 | Attack. Choose one live Des on each side and trade them. |
| Rain Check | 4 | Attack. Return one rival’s live Des to their hand. |
| Double Shift | 3 | After playing your normal Des, play another Des and use its power. |
| Party Crash | 3 | Attack. Name a number. Your rival chooses one matching Des from hand to give you. If they have none, they show you their whole hand. |
| One More! | 4 | Reveal up to three main cards one at a time. Stop to keep all revealed cards. Repeating a number discards the entire draw. |

For Jockey and One More!, both kinds of Food count as zero. Food can never join a trio.

## Plays to try

- **Keep a useful 2.** You have Doctor, Jockey and Costco live. Play Ref and bank Doctor, Jockey and Ref. Costco stays live to draw again on your next turn. Banking him instead would shut off the draw.
- **Make them choose.** Ruby has Costco and Defender live. She needs 2 + 2 + 3. Target Costco with Ref. If she passes, she loses Costco. If she blocks from the table, she loses Defender. A second Defender hidden in hand lets her save both.
- **Rescue the victim.** Use Ref to discard a rival’s Dinner. Take Double Shift and play Doctor, recovering Dinner into hand. Doctor supplies a 1 on the table right now, while Dinner can supply the other 1 later.
- **Watch the shared row.** Suppose you need a 4, have an extra 3 live and see a rival’s Ref. Switcheroo can get the 4 without spending your normal play. Check whether the rival has a visible Defender before trusting that plan.

## Design and playtest notes

A complete bank needs two 1s, three 2s, three 3s and one 4. The deck contains 16, 24, 24 and 8 respectively, enough for eight complete banks. The 4 is rare but only one recipe needs it. After banking 1 + 2 + 4, another 4 is still worth playing for its effect or offering in a trade.

The opening deal excludes Food so everyone starts with three possible recruits. Banking makes progress permanent while leaving a choice about which teammates to protect. Using a shared Trick changes the options for the next player. Keep these decisions in view when comparing builds.

| Question | Record during a game |
| --- | --- |
| Does the opening make sense? | First Des played, alternative considered and any rule needing explanation |
| Is disruption fun? | Which attacks drew blocks and how many turns the target needed to recover |
| Are players stuck on a number? | Missing values, first bank round, finishing round and any round-15 stop |
| Are turns moving? | Total minutes, longest turn, Rally length and whether anyone lost track of the next action |
| Do players get a fair shot? | Starting seat, finishing seats, trios banked by everyone and shared wins |

The [full rules tournament](SEVEN-BALANCE.md) found that seating mattered more than the tested bot strategies. Rotate the first player between physical games and record the starting order to help separate player skill from seat advantage.

The [historical proposal](design/sevens/) includes earlier number-only experiments. Their results do not measure this card mix or these powers.

## Art and production

Use rectangular glasses, grey stubble and a different hat for every Des. Keep the whole head in frame. Pose the hands, props and gaze around what the character is doing. Use heroic comic art, a strong name, a named ability and short readable rules. Players should recognize the number across the table without relying on color.

Design every card for **2.5 × 3.5 inches at trim**. At 300 dpi that is **750 × 1050 pixels**. Keep critical lettering and subjects inside the print border. Print the [current deck](design/sevens/current.pdf) at actual size, measure a test card, then sleeve with opaque backs. Confirm bleed and cut tolerances with the printer before a production run.

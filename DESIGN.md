# Des Decisions — game design bible

[Play the prototype](https://alexqmcdonnell.github.io/des-game/) · [Balance tests](BALANCE.md) · [Implementation](engine.mjs)

**Four seats · 70 cards · 12 types · first to six unique Des types in play**

Assemble your team of Deses, one man in increasingly unlikely jobs. The tension is whether to grab another type now, replay a useful power, or slow down the person about to win. Play a Des and his power fires immediately. He stays on your team.

## Set up a physical game

1. Make the deck using the quantities below. Use identical opaque backs. Leave space for a shared draw pile, a face-up discard pile and a row of six cards in front of each player.
2. Pick a starting player at random. Play clockwise. Rotate the start between test games.
3. Shuffle the commons separately. Deal everyone two **different** commons face down. If the second matches the first, set it aside, keep dealing until the types differ, then shuffle the set-aside cards back into the commons.
4. Shuffle the remaining commons with all the uncommons and rares. Give the four players another 1, 1, 2 and 3 cards respectively. These can be repeats. Starting hands now contain **3, 3, 4 and 5** cards in play order. Leave the remaining 55 cards face down. Everyone starts with no Deses in play.

The two guaranteed commons work on an empty table. The extra cards give later players more choices before their first turn. The digital dealer finds two different commons for each seat inside a shuffled deck. The separate common pile is a convenient tabletop approximation.

## Teach the turn

1. **Play one Des.** Put it face up at the right end of your row. If you already have that type, discard your old copy first. The replacement is now your newest Des. It counts once.
2. **Use its power immediately.** Make the choices on the card, including any bonus play. There is no draw at the start of a turn.
3. **Finish with four cards in hand.** Discard down to four or draw up to four. Other players keep any extra cards they gained until the end of their own turns.
4. **Check for six or more unique types in play.** If you have them, you win. Otherwise pass play clockwise. There is no final response or equalizing round.

Cards in hand are private. Hand sizes, teams, shields and the entire discard pile are public. Keep each team in play order. Close gaps when cards leave. If you need to draw from an empty deck, shuffle the discards into a fresh draw pile and continue.

## Deck and powers

Each common has nine copies, each uncommon five and each rare three. That makes **36 commons + 25 uncommons + 9 rares**. Rarity changes frequency. Every type counts equally toward victory.

| Des | Copies | Power | Resolution |
| --- | ---: | --- | --- |
| DJ | 9 | Remix | Discard your remaining hand. Draw five. |
| Costco | 9 | Buy in Bulk | Draw three. |
| Jockey | 9 | Photo Finish | Reveal the top card and take it into hand. If it’s common, draw two more. |
| Dinner | 9 | Anything Gluten-Free? | Draw two, or four if your team was empty immediately before this play. |
| Doctor | 5 | Resuscitate | Take any one discard into hand. If the pile is empty, draw two. |
| Officer | 5 | Security System | Block the next attack on you. Turn Officer sideways when used. He still counts. |
| Home Inspector | 5 | Just a Quick Look | Privately inspect one rival’s whole hand and take one card. They draw a replacement. |
| Pickleball | 5 | Kitchen Violation | Return one rival’s newest Des to their hand. You can’t target a row ending in Pickleball. |
| Bartender | 5 | Soft Drink Special | Reveal three from the deck. Choose a rival to take one into hand. Take the remaining two and draw one more. |
| Disney | 3 | FastPass | If you have a common in hand, play one now and resolve its power. If you have none, the bonus ends. |
| Ref | 3 | Flag on the Play | Discard any one card on a rival’s team. |
| Curling | 3 | Takeout | Pick a rival who led you by at least two types **before** this play. Move a type you still lack from their team to the end of yours. |

### Attacks and shields

Only **Home Inspector, Pickleball, Ref and Curling** attack. If there is a legal target, choose one. If there is none, draw two instead. A rival with a ready Officer is a legal target. Their shield automatically cancels the attack, including any look at their cards. The attacker keeps the Des they just played. A block grants no replacement draw and no second target.

A replacement Officer restores the shield. You cannot store two shields. If Curling moves a spent Officer, keep him sideways. Moving a card between teams never activates it. Returning a card to hand lets its owner activate it later by playing it again.

## Examples worth trying

- **Dinner or DJ?** If you have Dinner, DJ and Disney, Dinner gives you four draws while preserving Disney. DJ would discard Disney with the rest of your hand. If all your other cards are repeats, Remix looks much better.
- **When is Doctor useful?** Ruby plays Costco with four cards in hand, draws three and discards two to return to four. One is Disney. Play Doctor to claim Disney for next turn. Replacements, Remix and Ref also feed the discard pile.
- **Who gets a drink?** Bartender reveals Officer, Dinner and Jockey. You need Officer. Give first choice to someone with Officer in play and missing both commons. They may still take Officer to refresh a shield. Avoid giving the leader an easy sixth type.
- **What does Pickleball buy?** Bouncing Dinner costs a rival one type, but they can play him again. Bouncing Disney could give them another bonus play. Pickleball cannot bounce Pickleball, which prevents endless returns.
- **How does Curling count the lead?** You have two types and Miles has four. Play Curling as your third, then take a type you lack. Now you have four and Miles has three. If Miles had a ready shield, the score would instead be three to four.
- **Can Disney finish a game?** With four types, play Disney as your fifth and a new common as your sixth. Resolve that common, tidy your hand and claim the win. A repeat common still fires but adds no type.

## Playtest priorities

The six-type finish is provisional. Keep it fixed while comparing individual powers. The [tournament report](BALANCE.md) measures the current bots. Human tests should record things the scripts cannot observe.

| Question | What to record |
| --- | --- |
| Is there an interesting first choice? | Opening cards, first play and whether the player considered a second option |
| Is defense too reliable? | Turns when Officer changed the target, blocks and whether replaying Officer felt automatic |
| Is Bartender worth helping a rival? | The reveal, invited rival, who gained a missing type and which cards were eventually played |
| Do attacks create a comeback? | Score before and after the attack and whether the target spent the next turn repeating a move |
| Does six feel right? | Number of rounds, winning seat, final scores, time and whether each player felt they had a chance |

Change one rule or quantity at a time. Compare the same matchups, rotate seats, then test with people. A strong win rate among games containing a particular card can simply mean the winner played more new types.

## Art and production

The visual anchor is Des with rectangular glasses, grey stubble and a different hat for every role. Use heroic comic art with expressive poses, complete hats, readable props and varied sightlines. Keep the name, rarity, named power and short instruction easy to scan. The rules must work without a color key, app or referee.

Every finished face uses **2.5 × 3.5 inches** at trim, a 5:7 ratio. The [card PNGs](cards/) are 750 × 1050 pixels at 300 dpi. Print test copies at actual size. Use WebPs for screen play. The [source illustrations](artwork/) include historical concepts with superseded text. Use the current faces for play. Confirm safe margins, bleed and backing with the printer before production.

# Rival interaction in Des of All Trades

**v26 uses one shuffled deck with no starter piles.** At four seats, the share of games with no contact on the first lap fell from 39% to 6%. At two seats it fell from 70% to 32%. The tradeoff is a higher risk of having a card stolen before you get to play.

## Official deal versus starter piles

Shuffle all 72 cards once and deal three face down to each player, one at a time clockwise from the starter. Keep the rest as the draw pile. Everyone still draws one at the start of each regular turn. Both deals use the same v26 counts and printed stars. The only change is removing the three starter piles.

The **plain** rows use the official v26 deal. Each row covers 1,152 games. The **piles** rows reuse the same games as the historical fairness comparison below. Seeds, bot styles and starting seats match between setups. The shuffled deck needs one fewer shuffle, so subsequent random choices can differ.

Opening gap measures mean turns before first contact. Early theft measures the percentage of nonstarting seats losing a card before their first turn. Closing measures the percentage of games that exhausted the draw pile before all teams filled.

| Seats | Deal | Turns | Attempts | Contacts | Contact turns % | Quiet lap 1 % | Opening gap | Hand steals | Early theft % | Closing % |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | piles | 13.08 | 3.99 | 3.43 | 26.26 | 69.7 | 3.33 | 0.4 | 1.65 | 0 |
| 2 | plain | 14.24 | 6.16 | 5.21 | 36.57 | 32.29 | 1.49 | 0.65 | 8.25 | 0 |
| 4 | piles | 29.5 | 11.21 | 10.12 | 31.74 | 38.89 | 3.29 | 1.26 | 0.87 | 0.09 |
| 4 | plain | 31.87 | 15 | 13.55 | 40 | 6.34 | 1.35 | 1.94 | 3.18 | 0.09 |
| 6 | piles | 47.54 | 21.18 | 19.78 | 36.24 | 19.88 | 3.2 | 2.77 | 0.68 | 46.18 |
| 6 | plain | 49.37 | 24.38 | 22.86 | 41.36 | 1.56 | 1.24 | 3.53 | 2.57 | 48.35 |

At four seats, mean time to first contact fell from 3.29 quiet turns to 1.35. Games lasted about 2.4 turns longer. At two seats the second player lost a card before acting in 8.25% of plain deals, up from 1.65%. Watch that experience during human testing.

The following table shows win shares in clockwise order and the spread in percentage points. Duplicate means the three-card deal included two or more copies of one role. Around one hand in six contained a duplicate. Those hands won at similar rates to hands with three different roles. These results give no clear reason to add a redraw rule. Seat differences were smaller in this sample at every size, though small differences may be noise.

| Seats | Deal | Win share by turn order (%) | Spread | Duplicate hands % | Duplicate win % | Distinct win % |
|---:|---|---|---:|---:|---:|---:|
| 2 | piles | 53.95 / 46.05 | 7.90 | 0.00 | – | 50.00 |
| 2 | plain | 49.48 / 50.52 | 1.04 | 16.02 | 50.27 | 49.95 |
| 4 | piles | 23.12 / 26.23 / 27.47 / 23.18 | 4.35 | 0.00 | – | 25.00 |
| 4 | plain | 25.51 / 23.28 / 25.16 / 26.06 | 2.78 | 16.62 | 24.85 | 25.03 |
| 6 | piles | 15.80 / 16.26 / 15.23 / 16.58 / 17.87 / 18.26 | 3.03 | 0.00 | – | 16.67 |
| 6 | plain | 17.47 / 16.69 / 16.07 / 18.16 / 15.98 / 15.62 | 2.54 | 16.75 | 17.11 | 16.58 |

## v26 event counts

These are exact totals from 1,152 games at each size. Each successful attack, Defender block, Rally reversal or Rally without a prize counts as one contact. The seven indented outcomes sum to the contact count. A failed Dinner request that passes defense counts as an attempt only. One Audit can affect multiple players. Each Rally counts once regardless of throws.

| Event | 2 players | 4 players | 6 players |
|---|---:|---:|---:|
| Turns | 16,409 | 36,714 | 56,872 |
| Turns with contact | 6,000 | 14,684 | 23,520 |
| Attempts | 7,092 | 17,275 | 28,087 |
| **Contacts** | 6,000 | 15,607 | 26,330 |
| ↳ Hand steals | 745 | 2,233 | 4,063 |
| ↳ Board steals by initiator | 1,167 | 3,822 | 7,112 |
| ↳ Rally reversals | 1,124 | 2,482 | 3,798 |
| ↳ Bartender replacements | 599 | 1,507 | 2,397 |
| ↳ Skipper discards | 916 | 2,274 | 3,818 |
| ↳ Defender blocks | 1,202 | 3,136 | 4,985 |
| ↳ Rallies with no prize | 247 | 153 | 157 |
| Total Rallies played | 2,264 | 4,962 | 7,478 |
| Games reaching closing play | 0 | 1 | 557 |
| Games without any contact | 8 | 0 | 0 |

Rallies played overlap with board steals, reversals and Rallies with no prize. A reversal means the challenged player won and stole from the challenger. Board steals include Spreadsheet and a Rally won by its initiator. An attack on a stack counts as one event.

## Discarded starter pile experiments

These are historical trials. None of these five setups is used by the current game. The **piles** label means v26 card counts with the earlier three-pile deal.

Among the five versions with starter piles, six Defenders and five Contractors with Contractor in the first pile gave the most early interaction. Across 8,640 games in the contact comparison the **starter** variant had the fewest quiet openings at every table size. Compared with seven Defenders, the share of quiet first laps dropped from 70% to 53% at two seats, 38% to 22% at four and 18% to 9% at six. Changing just the counts did much less. Compare **six** and **starter** to isolate the effect of the first pile.

At four seats, **starter** averaged 11.17 contacts and 1.98 hand steals per game against 10.18 and 1.30 with the seven-Defender pile setup, with about one more turn. Two-player openings still had no contact in just over half of games.

**swap** produced 6.21 per six-seat game against 4.89 for **starter**. It also reached scoring-only closing play more often, 64% against 54%. Seven Defenders gave the most players a chance to use a successful block and kept six-seat deck exhaustion lowest at 46%.

### Five historical 72-card variants

- **v25** has five Defenders, five Bartenders, four Disney, three Spreadsheet, five Pickle and four Contractor. Disney, Jockey and Chef each start at one star.
- **piles** has seven Defenders, three Bartenders, five Disney and two Spreadsheet. Disney and Chef start at two stars. Jockey starts at zero. All other counts and printed values stay the same.
- **swap** uses v26 scoring and trades two Defenders for one more Pickle and one more Contractor, giving five Defenders, six Pickle and five Contractor.
- **six** trades one of the seven Defenders for a Contractor, giving six Defenders and five Contractors.
- **starter** uses the same cards as **six** and adds Contractor to the first starter pile alongside Costco, Defender and Doctor. Every player still receives only one card from that pile. All other variants leave Contractor out of the starter piles.

### Contact frequency

Turns, attempts, contacts and hits are game averages. The next three columns show events per 100 turns. The last column is the percent of turns with at least one contact. A multi-target Audit can yield several contacts on a single turn. Extra plays belong to the same turn. Passing and scoring-only closing turns count, while final swaps do not.

An **attempt** requires choosing a specific rival for a hand power or Rally, or an occupied rival card for a board power. Only correct Audit guesses against occupied teams count as attempts. A **hit** is a successful removal, replacement or theft by the initiator. A **contact** is a hit, a successful Defender block, or a Rally that ends in a reversal or without an available prize. A failed Dinner request counts as an attempt only. Each Rally counts once, regardless of throws. These definitions measure decisions and changes to cards. They exclude general table talk, public reveals and effects with no eligible rival.

| Seats | Deck | Turns | Attempts | Contacts | Hits | Attempts / 100 | Contacts / 100 | Hits / 100 | Contact turns % |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | v25 | 13.62 | 4.54 | 4.06 | 2.41 | 33.36 | 29.79 | 17.67 | 29.79 |
| 2 | piles | 13.03 | 3.96 | 3.41 | 1.72 | 30.41 | 26.19 | 13.17 | 26.19 |
| 2 | swap | 13.79 | 4.48 | 3.92 | 2.23 | 32.46 | 28.41 | 16.15 | 28.41 |
| 2 | six | 13.19 | 4.09 | 3.54 | 1.89 | 31.03 | 26.86 | 14.34 | 26.86 |
| 2 | starter | 13.41 | 4.44 | 3.86 | 2.24 | 33.07 | 28.8 | 16.74 | 28.8 |
| 4 | v25 | 31.76 | 13.61 | 12.66 | 8.55 | 42.87 | 39.88 | 26.93 | 36.25 |
| 4 | piles | 29.52 | 11.23 | 10.18 | 5.81 | 38.05 | 34.5 | 19.69 | 31.9 |
| 4 | swap | 31.43 | 12.63 | 11.61 | 7.3 | 40.19 | 36.94 | 23.23 | 34.57 |
| 4 | six | 29.94 | 11.57 | 10.49 | 6.35 | 38.64 | 35.05 | 21.23 | 32.55 |
| 4 | starter | 30.58 | 12.22 | 11.17 | 7.18 | 39.96 | 36.51 | 23.47 | 33.97 |
| 6 | v25 | 50.56 | 25.18 | 24.1 | 17.64 | 49.81 | 47.66 | 34.89 | 40.04 |
| 6 | piles | 47.54 | 21.28 | 19.82 | 12.47 | 44.75 | 41.69 | 26.23 | 36.21 |
| 6 | swap | 49.85 | 23.25 | 21.92 | 14.91 | 46.64 | 43.97 | 29.91 | 38.92 |
| 6 | six | 48.52 | 21.99 | 20.57 | 13.53 | 45.33 | 42.4 | 27.88 | 37.14 |
| 6 | starter | 48.86 | 22.28 | 20.88 | 14.24 | 45.6 | 42.72 | 29.14 | 37.54 |

### What happened to the cards?

Values are per game except block percentage, which measures how often a player used Defender when offered the choice. Hand steals include Dinner and Contractor. Board steals include Spreadsheet and the initiating Pickle player winning a prize. Reversals are steals by the challenged player. Gifts count a successful Bartender replacement once. Knockouts count Skipper discards. A Chef stack is one target. Filled means a block used an empty spot. Other blocks replaced an existing teammate. Rallies include all unblocked challenges, so those totals overlap with other columns.

| Seats | Deck | Hand steals | Board steals | Reversals | Gifts | Knockouts | Blocks | Filled | Block % | Rallies | No prize |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | v25 | 0.5 | 0.76 | 0.53 | 0.59 | 0.57 | 1.06 | 0.92 | 73.05 | 1.07 | 0.06 |
| 2 | piles | 0.41 | 0.55 | 0.43 | 0.3 | 0.46 | 1.2 | 1.06 | 65.1 | 0.88 | 0.06 |
| 2 | swap | 0.52 | 0.75 | 0.61 | 0.38 | 0.58 | 0.99 | 0.88 | 65.3 | 1.26 | 0.09 |
| 2 | six | 0.5 | 0.58 | 0.45 | 0.32 | 0.49 | 1.13 | 1 | 66.5 | 0.94 | 0.07 |
| 2 | starter | 0.76 | 0.59 | 0.52 | 0.35 | 0.55 | 1.03 | 0.9 | 69.12 | 1.01 | 0.08 |
| 4 | v25 | 1.68 | 3.11 | 1.51 | 1.97 | 1.79 | 2.56 | 2.09 | 81.83 | 2.88 | 0.05 |
| 4 | piles | 1.3 | 2.18 | 1.22 | 0.89 | 1.44 | 3.11 | 2.38 | 75.23 | 2.45 | 0.05 |
| 4 | swap | 1.74 | 2.75 | 1.75 | 1.12 | 1.69 | 2.5 | 1.99 | 74.6 | 3.38 | 0.05 |
| 4 | six | 1.6 | 2.26 | 1.27 | 0.96 | 1.53 | 2.82 | 2.2 | 75.21 | 2.53 | 0.05 |
| 4 | starter | 1.98 | 2.49 | 1.29 | 1.04 | 1.66 | 2.64 | 1.99 | 78.4 | 2.65 | 0.05 |
| 6 | v25 | 3.45 | 7.4 | 2.55 | 3.38 | 3.41 | 3.86 | 3.29 | 86.97 | 5.03 | 0.05 |
| 6 | piles | 2.79 | 5.11 | 2.38 | 1.77 | 2.79 | 4.94 | 3.85 | 80.33 | 4.68 | 0.04 |
| 6 | swap | 3.57 | 6.13 | 3.15 | 1.98 | 3.23 | 3.81 | 3.03 | 81.12 | 6.21 | 0.05 |
| 6 | six | 3.29 | 5.3 | 2.52 | 1.88 | 3.06 | 4.48 | 3.48 | 82.26 | 4.91 | 0.04 |
| 6 | starter | 3.61 | 5.55 | 2.43 | 1.99 | 3.08 | 4.16 | 3.17 | 83.62 | 4.89 | 0.05 |

### Who participated?

All figures below are percentages of player seats. Never targeted and never initiated refer to attempts. No incoming and no outgoing refer to contacts, classified by who started the interaction. No contact means neither direction. A player who used Defender participated even if they never initiated anything. No losses means no card was forced out of the player’s hand or team by a successful hostile effect, including Rally reversals. Voluntarily playing Defender and trading out your own teammate do not count as losses.

| Seats | Deck | Never targeted | Never initiated | No contact | No incoming | No outgoing | Used Defender | No losses |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 2 | v25 | 6.16 | 6.16 | 0.87 | 9.2 | 9.2 | 46.88 | 25.69 |
| 2 | piles | 9.72 | 9.72 | 2.26 | 13.89 | 13.89 | 52.26 | 38.98 |
| 2 | swap | 7.55 | 7.55 | 1.04 | 11.2 | 11.2 | 44.97 | 27.86 |
| 2 | six | 9.03 | 9.03 | 1.39 | 13.02 | 13.02 | 48.78 | 34.38 |
| 2 | starter | 7.29 | 7.29 | 0.87 | 10.5 | 10.5 | 43.75 | 26.82 |
| 4 | v25 | 2.47 | 2.34 | 0 | 3.26 | 3.04 | 52.65 | 5.86 |
| 4 | piles | 4.99 | 3.91 | 0.22 | 6.94 | 5.86 | 60.55 | 15.49 |
| 4 | swap | 3.56 | 2.3 | 0.3 | 4.47 | 3.39 | 51.69 | 8.03 |
| 4 | six | 4.6 | 3.78 | 0.35 | 6.42 | 5.47 | 56.94 | 12.85 |
| 4 | starter | 3.26 | 3.04 | 0.22 | 4.56 | 4.17 | 52.82 | 9.03 |
| 6 | v25 | 0.55 | 0.61 | 0 | 0.69 | 0.84 | 53.39 | 0.9 |
| 6 | piles | 2.14 | 1.27 | 0.03 | 2.69 | 2.14 | 62.93 | 4.72 |
| 6 | swap | 1.24 | 0.72 | 0.03 | 1.53 | 1.01 | 52.89 | 1.68 |
| 6 | six | 1.71 | 1.13 | 0.03 | 2.14 | 1.85 | 58.71 | 2.92 |
| 6 | starter | 1.45 | 0.9 | 0.06 | 1.71 | 1.5 | 54.89 | 2.55 |

### When is it quiet?

A lap lasts one turn per player. Opening gap is the mean number of turns before first contact, counting the whole game if no contact occurred. Longest p50 and p90 give the median and 90th percentile of the longest run of consecutive turns without contact in each game. Runs include opening and closing turns. Closing means the draw pile ran out before all teams filled. A six-turn gap is three laps at two players but only one at six.

| Seats | Deck | No attempt, lap 1 % | Quiet lap 1 % | Opening gap | Quiet game % | Longest p50 | Longest p90 | Any 6+ gap % | Closing % |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | v25 | 59.03 | 65.28 | 2.9 | 0.87 | 5 | 7 | 32.29 | 0 |
| 2 | piles | 60.59 | 70.31 | 3.32 | 2.26 | 5 | 8 | 37.5 | 0 |
| 2 | swap | 58.85 | 68.06 | 3.07 | 1.04 | 5 | 8 | 37.33 | 0 |
| 2 | six | 60.24 | 69.79 | 3.17 | 1.39 | 5 | 8 | 35.07 | 0 |
| 2 | starter | 44.79 | 53.47 | 2.5 | 0.87 | 5 | 8 | 34.03 | 0 |
| 4 | v25 | 22.22 | 28.3 | 2.77 | 0 | 6 | 9 | 51.91 | 0.17 |
| 4 | piles | 26.56 | 38.02 | 3.18 | 0 | 6 | 10 | 63.54 | 0.17 |
| 4 | swap | 22.05 | 31.25 | 2.86 | 0 | 6 | 9 | 58.33 | 0.17 |
| 4 | six | 25 | 35.94 | 3.01 | 0 | 6 | 10 | 62.33 | 0 |
| 4 | starter | 15.45 | 22.4 | 2.31 | 0 | 6 | 9 | 58.33 | 0.17 |
| 6 | v25 | 6.25 | 10.76 | 2.51 | 0 | 6 | 8 | 62.85 | 75.35 |
| 6 | piles | 10.24 | 18.23 | 3.17 | 0 | 7 | 9 | 72.4 | 45.66 |
| 6 | swap | 7.29 | 14.93 | 2.88 | 0 | 6 | 9 | 64.41 | 63.54 |
| 6 | six | 8.16 | 15.63 | 2.94 | 0 | 7 | 9 | 71.18 | 53.99 |
| 6 | starter | 4.34 | 8.85 | 2.39 | 0 | 6 | 9 | 69.27 | 53.65 |

### Fairness of putting Contractor in the first pile

This check uses 1,152 games per row and splits credit on ties. It extends the same seeds used above. Seats run clockwise starting with the first mover. Spread is the difference between the highest and lowest seat win shares in percentage points. Early theft is the percent of nonstarting seats losing a card to Contractor or Dinner before their first turn.

| Seats | Deck | Win share by turn order (%) | Spread | Early theft (%) |
|---:|---|---|---:|---:|
| 2 | piles | 53.9 / 46.1 | 7.9 | 1.6 |
| 2 | six | 54.1 / 45.9 | 8.2 | 2.3 |
| 2 | starter | 54.2 / 45.8 | 8.4 | 10.1 |
| 4 | piles | 23.1 / 26.2 / 27.5 / 23.2 | 4.4 | 0.9 |
| 4 | six | 24.0 / 26.2 / 26.1 / 23.7 | 2.5 | 1.1 |
| 4 | starter | 24.0 / 25.5 / 26.3 / 24.2 | 2.3 | 3.5 |
| 6 | piles | 15.8 / 16.3 / 15.2 / 16.6 / 17.9 / 18.3 | 3.0 | 0.7 |
| 6 | six | 15.3 / 16.4 / 15.9 / 16.5 / 18.8 / 17.1 | 3.4 | 0.9 |
| 6 | starter | 16.5 / 15.8 / 16.1 / 17.4 / 16.5 / 17.7 | 1.9 | 2.2 |

Win share by card in the initial three-card deal (%). Each seat is counted under each of its three roles. A dash means the card was absent from the deal.

| Seats | Deck | Doctor | Costco | Defender | Contractor | Ref | Jockey | Chef | Captain | Hiker |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | piles | 46.3 | 48.9 | 52.7 | – | 53.7 | 54.0 | 46.4 | 49.1 | 50.8 |
| 2 | six | 45.8 | 48.2 | 54.0 | – | 53.2 | 54.5 | 46.3 | 48.9 | 50.9 |
| 2 | starter | 42.1 | 49.8 | 52.0 | 53.9 | 52.9 | 55.1 | 46.1 | 49.9 | 50.1 |
| 4 | piles | 24.0 | 23.9 | 26.2 | – | 28.2 | 28.1 | 21.7 | 26.0 | 24.0 |
| 4 | six | 24.5 | 24.0 | 26.0 | – | 27.9 | 27.3 | 22.3 | 26.8 | 23.3 |
| 4 | starter | 22.1 | 24.6 | 26.8 | 25.4 | 27.2 | 27.0 | 22.9 | 27.7 | 22.3 |
| 6 | piles | 15.7 | 17.6 | 16.7 | – | 19.5 | 18.2 | 14.5 | 18.7 | 14.6 |
| 6 | six | 16.4 | 17.3 | 16.4 | – | 19.3 | 16.9 | 15.3 | 18.2 | 15.1 |
| 6 | starter | 15.8 | 16.2 | 16.8 | 17.6 | 18.8 | 17.6 | 15.1 | 18.2 | 15.1 |

The earlier pile deals showed a two-player first-seat advantage even without Contractor in the initial pool. Extending **six** and **starter** to 5,760 games each gave first-seat win shares of 54.39% and 54.32%, respectively. In **starter**, players dealt Contractor won 52.71% of 3,010 seat observations compared with 49.04% without him. Jockey reached 53.55% and Doctor 43.85%.

The bigger two-player risk is losing a hand card before acting. That happened in 134 of 5,760 games (2.33%) with **six** and 523 of 5,760 (9.08%) with **starter**. In the latter group the second player won just 32.98%. This subset reflects hand strength, targeting and Defender availability. It does not measure the isolated effect of the theft.

## Reproduce the comparison

Run from the repository root. Each fresh Node process isolates the bot’s scoring cache. The script sets counts and printed values in process memory only, including every encoded Chef stack.

```sh
for v in v25 piles swap six starter; do
  node simulations/interaction.mjs "$v" 576
done
for v in piles six starter plain; do node simulations/interaction.mjs "$v" 1152; done
for v in six starter; do node simulations/interaction.mjs "$v" 5760 2; done
```

The historical five-deck comparison uses 576 games per table size per variant. The first seat rotates. Balanced, rush, attack and engine bots rotate through pairings and seating orders. Six-seat tables repeat two styles, rotating which styles repeat. The same game index and table size use the same initial seed across variants. Changes to card counts and bot decisions cause games to diverge. Hands have no size cap. Bots receive their own hand and public state, with rival hands and deck order hidden.

The script uses choice prompts to count attempts and checks the engine’s block, transfer and hand-change events for outcomes. It reports raw counts and per-card attempts, blocks and hits alongside the summary. An unblocked Dinner miss is deliberately excluded from contacts even though a human request could spark conversation. Small differences, especially rare no-contact games, may reflect sampling noise. Human enjoyment, actual talking time and the value of bluffing need live testing.

# Des Double Trouble

[Play Double Trouble](https://alexqmcdonnell.github.io/des-game/?game=match) · Four seats · First to empty your hand twice

Match a color or number on either pile. A 2 turns one of those piles into a rally, a 3 sends the action back the way it came, and a 1 cools things off. Decide which exit to leave yourself and who can afford to draw.

## Deal and play

Use the in-game card guide for the four colors. There are five copies of each colored card and four wild Defenders, 64 cards in all. For a physical test use the numbers and colors below on identical-backed poker cards, 2.5 × 3.5 inches. The Des names distinguish the characters within each color.

| Color | 1 · Cool down | 2 · Serve | 3 · Reverse |
| --- | --- | --- | --- |
| Red | Dinner | Costco | Bartender |
| Blue | Jockey | Pickleball | Curling |
| Green | Doctor | Home Inspector | Ref |
| Purple | Spreadsheet | Disney | DJ |

1. Shuffle and deal **exactly three** cards to each player. Turn up two more side by side. Their powers do not fire during setup. Start clockwise.
2. Play one card on a matching color or number. Choose which pile to cover if both work. If neither works, draw one and pass. No immediate play after drawing.
3. A 2 starts a rally at a draw penalty of two. The next player can only answer on that same pile. A matching 2 or 3 raises the penalty by one, up to four. A 3 always reverses direction, even outside a rally. Reversing on a calm table does not start a rally.
4. A matching 1 ends a rally. Defender can always play on the active pile, clears the penalty and leaves the pile wild. Any card can cover Defender unless the other pile is holding a rally. A player who cannot answer draws the penalty and passes. Both piles reopen.
5. Emptying your hand wins it immediately, even if the last card would have started a rally. Reshuffle covered cards if the draw pile runs out, preserving both top cards. Each new hand uses a fresh deck, three cards apiece and clockwise play. Move the start one seat clockwise from the previous starter. Two hand wins take the match.

## A play to try

Ruby has two cards left. Blue 1 is on the left and Green 2 on the right. You have Blue 2, Green 3 and Red 3. Play Blue 2 on the left to force Ruby to match it or draw two. The right pile still fits your Green 3 once the rally ends. Cover the right pile with Blue 2 instead and neither of your remaining cards will match the table.

Ruby responds with Blue 3, turning the direction around and raising the penalty to three. You can reply with Red 3, sending the pressure back for four. A Blue 1 would have cooled the rally immediately. A Defender works no matter which color is showing.

## Design and tests

The color or number match is familiar from [classic UNO](https://service.mattel.com/instruction_sheets/W2085-Eng.pdf). Here the second pile gives a choice of what to leave open, and a rally makes that choice matter by briefly closing one exit. The cap limits the cost of a single miss. No player is eliminated.

Run `node match-test.mjs 5000` from the project root for two seeded tournaments of 5,000 matches. Bots estimate the next seat's chance of missing from the public cards and their own hand, value moves that slow a nearly empty rival and try to leave a legal route for their remaining cards. The test withholds other hands and the future deck from those decisions.

| Result | Four strategic bots | Three strategic, one random |
| --- | ---: | ---: |
| Turns per match | 34.23 | 32.85 |
| Turns with multiple options | 21.34 | 20.56 |
| Rallies per match | 6.42 | 6.09 |
| Reversals per match | 8.15 | 7.95 |
| Forced draws per match | 4.33 | 4.00 |

The random seat won 20.0% of matches. In the strategic tournament the starter won 36.74% of first hands. Requiring two wins and rotating the opening seat gave match win shares of 26.22%, 23.90%, 25.94% and 23.94% in initial seat order. Tests with the previous winner’s neighbor starting instead widened the spread to 30.0% versus 20.6%. Increasing the number of 2s at the expense of 3s increased opening-seat advantage and cut reversals nearly in half. The current deck keeps equal counts.

The strategic tournament ended in two to five hands, averaging 8.55 turns at the human seat. Test whether rallies with consecutive reversals leave one player waiting too long, and whether a hand can end before everyone feels they had a meaningful choice.

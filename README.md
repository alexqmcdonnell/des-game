# Des Decisions • Three Sevens

[Play in your browser](https://alexqmcdonnell.github.io/des-game/) · [Tabletop rules and design bible](DESIGN.md) · [Print the deck](design/sevens/current.pdf) · [Bot playtests](SEVEN-BALANCE.md)

Des has a different hat for every job. Recruit him three times to make seven, then do it two more ways. Your goal is to bank **1 + 2 + 4**, **1 + 3 + 3** and **2 + 2 + 3** once each.

Play a Des face up and use his power immediately. You can also take one shared Trick and use one Food card before or after your play. At the end of your turn, bank one new trio if you can. Rivals can mess with your live team, but banked cards stay safe.

**Try this opening.** Start with Costco if you have him. He gives you a 2 toward two possible trios and draws one now, then another at the start of every turn he stays live. If you draw Defender, you can keep him hidden to block an attack or play him later as your second 2.

## Play solo

Open the game to face Ruby, Miles and Vera. Tap a card to read it and confirm the play. On desktop, hover over played cards for a closer look. Choose **Step** under **Pace** to pause between bot decisions, or **Fast** to move through turns quickly. **Play log** records the action.

## Play at the table

[Print the 99-card deck](design/sevens/current.pdf) at actual size. Each card trims to 2½ × 3½ inches. Deal three numbered Deses to each player, then shuffle Food into the remaining Deses. Reveal three Tricks from the separate Trick deck. The [rules](DESIGN.md) cover powers, blocking and when to bank.

## Play with friends

1. Choose **Multiplayer** and **Host a room**.
2. Share the invite link or room code with up to three friends. Guests can open the link directly or enter the code under **Multiplayer** and choose **Join**.
3. Wait for guests to appear in the lobby, then choose **Start game**. Bots fill empty seats. New guests can only join before the deal.

Keep the host tab open. A bot replaces a guest who leaves, but leaving as host closes the room. The default room uses a 12-character invite and an encrypted relay through HiveMQ. Choose **Host direct** to use a six-character code and a PeerJS WebRTC connection instead. If one connection method fails, try the other. Solo play needs no room or account.

## Run locally

From the repository root, run the following command and open [localhost:4173](http://localhost:4173/).

```sh
python3 -m http.server 4173
```

Run `node seven-test.mjs` for two repeatable bot tournaments with checks on opening hands, legal choices, card counts and valid trios. The site uses browser modules and needs no build step. The root of the `gh-pages` branch serves the published game.

| File | Purpose |
| --- | --- |
| [roles.mjs](roles.mjs) | Card names, numbers, quantities and effects |
| [seven-engine.mjs](seven-engine.mjs) | Rules and turn resolution |
| [seven-ai.mjs](seven-ai.mjs) | Bot decisions and table talk |
| [table.mjs](table.mjs) and [table.css](table.css) | Interactive game table |
| [rooms.mjs](rooms.mjs) | Room controls and connections |
| [faces.py](faces.py) and [faces](faces/) | Poker-size print faces and smaller web images |
| [DESIGN.md](DESIGN.md) | Physical setup, rules, examples and playtest questions |
| [design/sevens](design/sevens/) | Current print deck and historical design experiments |
| [artwork](artwork/) | Illustration sources and earlier concepts |

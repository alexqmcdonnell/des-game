# Des Decisions

[Play on GitHub Pages](https://alexqmcdonnell.github.io/des-game/) · [Game design bible and tabletop rules](DESIGN.md) · [Bot tournament results](BALANCE.md)

Be the first to have six unique types of Des in play. Play a Des face up on your team and use his power immediately. Playing a repeat replaces the old copy and lets you use that power again.

Jump straight into a game against Ruby, Miles and Vera. The four seats start with 3, 3, 4 and 5 cards respectively, including two different commons each. Try Dinner Des on an empty board to draw four. Tap a card to read it, then confirm the play. Open **How to play** to browse all 12 roles or **Play log** to review what happened.

## Play with friends

1. Choose **Multiplayer** and **Host a room**.
2. Share the invite link or six-character code with up to three friends. Guests can open the link directly or enter the code under **Multiplayer** and choose **Join**.
3. Wait for guests to appear in the lobby, then choose **Start game**. Bots fill empty seats. New guests can only join before the deal.

Keep the host tab open. A bot replaces a guest who leaves, but leaving as host closes the room. Rooms use PeerJS for introductions and WebRTC for game traffic. Some networks block peer connections. Solo play needs no room or account.

## Work on the game

Serve this directory over HTTP so the browser can load the JavaScript modules.

```sh
python3 -m http.server 4173
```

Open [localhost:4173](http://localhost:4173/). The site runs without a build step. Run `node test.mjs` to simulate games without a browser.

| File | Purpose |
| --- | --- |
| [engine.mjs](engine.mjs) | Card list, deck counts, turns, powers and victory |
| [ai.mjs](ai.mjs) | Bot decisions and table talk |
| [app.mjs](app.mjs) | Browser table, interactions and room controls |
| [index.html](index.html) and [style.css](style.css) | Page structure and styling |
| [test.mjs](test.mjs) | Reproducible AI matchups and rules checks |
| [artwork](artwork/) | Illustration sources, including early concepts |
| [render.py](render.py) and [cards](cards/) | Card production and exported faces |

The website is served from the root of the `gh-pages` branch. Keep the published files in sync with the tested revision on `main`. Changes to card wording or powers should ship with matching faces, tabletop rules and a fresh balance run.

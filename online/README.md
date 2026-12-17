# Des of All Trades · Play with friends

Two to six people play the same 72-card game, one seat per browser. There are no bots at this table.

1. Choose **Host a table**, enter a short nickname and tap **Create table**.
2. Share the link privately or read out the ten-character code. Each guest joins on a separate device. If someone unexpected joins, remove them before the deal.
3. The host taps **Deal the cards**. Drag a Des or tap a card and an empty spot. Watch for reactions between turns.
4. Return with the same browser and invite to reclaim a seat. The host can deal another game from **Table** after scoring. The opening player rotates.

Once the game starts, seats are locked. A dropped connection pauses play when that person needs to act. Nobody is replaced by a bot. Use short nicknames. Anyone with the invitation can join a waiting lobby. The invitation has no seat keys.

## Home Wi-Fi edition

Run this on one computer with [Node.js 24](https://nodejs.org/). There is nothing to install on the other devices. Connect everyone to the same trusted home Wi-Fi. Run the command in the extracted folder.

```sh
node online/local.mjs --lan
```

Open the address printed by the server and create a table. Share the resulting link. Some browsers require copying it manually over HTTP. Keep the host computer awake and the terminal open. Closing the server clears every table. This build uses HTTP on the first private IPv4 interface. Avoid public Wi-Fi or port forwarding. A guest network that isolates clients will prevent connections.

## Development and hosting

Run `node online/local.mjs` for loopback-only testing at http://127.0.0.1:4193/online.html. It uses SQLite in memory. Run `node --test online/*.test.mjs` for the engine and HTTP tests. With Playwright and Chromium installed, run `node qa/multiplayer.cjs` against the local server for a match, reconnect, rematch and six-browser deal.

The published room server uses a Cloudflare Worker with a D1 binding named `DB` and the migration in `online/drizzle`. With esbuild 0.25.12 available, run `node online/build.cjs <output-folder>` to bundle both modules and copy the migration. The Worker serves the lobby at the root, the client script and the table API. Static card art, sounds, CSS and fonts come from the GitHub Pages deployment. Publish updates to those assets alongside the Worker.

The server stores nicknames, hashes of the invite and device keys, a shuffle seed and committed decisions. A table expires after 24 hours without a move or lobby change. Expired data is removed in batches as new tables are created. Each request checks the seat and revision. The server replays moves, rotates the table so each viewer sees their own seat at the bottom, and returns only the public state and that viewer’s private hand and choices. The first Rally throw stays secret. An opponent’s pause can hint at a possible defense. Clearing site storage loses the seat key.

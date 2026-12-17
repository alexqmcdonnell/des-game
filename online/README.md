# Des of All Trades · Play with friends

[Open the public lobby](https://des-of-all-trades-tables.hyperagent-b-3028.chatgpt.site/) or choose [Play with friends on GitHub Pages](https://alexqmcdonnell.github.io/des-game/online.html). Both links open the same lobby. Two to six people can play from different networks. Each person needs their own browser and an internet connection. No account or installation required.

## Start a game

1. **Host** — Choose **Host a table**, enter a nickname and tap **Create table**. Tap **Copy link** and send it privately to your friends.
2. **Guests** — Open the invite, enter a nickname and tap **Join table**. If you only have the ten-character code, choose **Join a table** in the lobby and enter it there.
3. **Deal** — Anyone with the invite link or code can join a waiting table. Check the names and remove unexpected guests before tapping **Deal the cards**. That locks the seats.
4. **Play** — Drag a Des into place or tap a card and an empty spot. Watch for reactions between turns. After scoring, the host can open **Table** and choose **Deal again**. The opening player rotates.

## Get back to your seat

The game reconnects automatically after an interruption. If you closed the tab, reopen the invite in the **same browser on the same device**. The invite identifies the table. Your browser stores a separate, private seat key. Clearing site data or ending a private browsing session can erase that key.

If a move was interrupted, wait for the board to refresh. Play it again only if prompted. The game waits when a disconnected player needs to act. A bot never takes over. Tables expire after 24 hours without a move or lobby change.

## Optional home Wi-Fi edition

The [home Wi-Fi kit](https://github.com/alexqmcdonnell/des-game/archive/refs/tags/home-wifi-v33.zip) runs independently of the public lobby.

Run this on one computer with [Node.js 24](https://nodejs.org/). There is nothing to install on the other devices. Connect everyone to the same trusted home Wi-Fi. Run the command in the extracted folder.

```sh
node online/local.mjs --lan
```

Open the address printed by the server and create a table. Share the resulting link. Some browsers require copying it manually over HTTP. Keep the host computer awake and the terminal open. Closing the server clears every table. This build uses HTTP on the first private IPv4 interface. Avoid public Wi-Fi or port forwarding. A guest network that isolates clients will prevent connections.

## Development and hosting

Run `node online/local.mjs` for loopback-only testing at http://127.0.0.1:4193/online.html. It uses SQLite in memory. Run `node --test online/*.test.mjs` for the engine and HTTP tests.

With Playwright and Chromium installed, run these checks against the local server.

- `node qa/multiplayer.cjs` plays a match, reconnects, starts a rematch and deals to six browsers.
- `node qa/room-recovery.cjs` tests dropped lobby and move responses, stalled connections, duplicate submissions and reloads in separate desktop and mobile browser profiles.

### Recovery checks

Run `python3 qa/room-public.py --players 4` for a disposable local API game. Choose 2, 4 or 6 seats. The optional `--public-new-room` flag creates one test table on the live site. Never pass an existing invitation or seat key. The six-seat scenario polls all seats at checkpoints and otherwise follows the active player. It usually passes once a team fills. These scripts test synchronization and privacy, not game balance.

A four-player public API match reached revision 64 with 59 accepted moves, 245 seat views checked, four successful reconnections and one rejected stale move. The final scores and winner agreed across all seats.

A two-seat match on the public API finished after 27 move submissions, including both final swaps. The public boards agreed after every move. Reconnecting twice with the original seat key restored the same private hand and prompt each time.

The local browser recovery test passed three runs. A lost response after a successful move left exactly one play on the board. The server rejected a duplicate with HTTP 409. When a move never reached the server, the player regained control with the original hand. A stalled guest caught up automatically.

### Deployment

The published room server uses a Cloudflare Worker with a D1 binding named `DB` and the migration in `online/drizzle`. With esbuild 0.25.12 available, run `node online/build.cjs <output-folder>` to bundle both modules and copy the migration. The Worker serves the lobby at the root, the client script and the table API. Static card art, sounds, CSS and fonts come from the GitHub Pages deployment. Publish updates to those assets alongside the Worker.

The server stores nicknames, hashes of the invite and device keys, a shuffle seed and committed decisions. A table expires after 24 hours without a move or lobby change. Expired data is removed in batches as new tables are created. Each request checks the seat and revision. The server replays moves, rotates the table so each viewer sees their own seat at the bottom, and returns only the public state and that viewer’s private hand and choices. The first Rally throw stays secret. An opponent’s pause can hint at a possible defense. Clearing site storage loses the seat key.

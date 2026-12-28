# Des of All Trades · Play with friends

[Open the public lobby](https://desgame.ca/online.html). Two to six people can play from different networks. Each person needs their own browser and an internet connection. No account or installation required.

The Cloudflare lobby runs the 90-card edition. Cloudflare builds and deploys from `main` automatically. Merge changes there and verify the deployment at [desgame.ca](https://desgame.ca/).

## Start a game

1. **Host** — Choose **Host**, enter a nickname and tap **Create**. Tap **Copy link** and send it privately to your friends.
2. **Guests** — Open the invite, enter a nickname and tap **Join**. If you only have the ten-character code, choose **Join** in the lobby and enter it there.
3. **Deal** — Anyone with the invite link or code can join a waiting game. The host can use **Add AI** to fill open seats. Every seated player can use **Invite players**. Once all guests tap **Ready**, the host can tap **Start game**. That locks the seats.
4. **Play** — Drag a Des from your hand onto your team. To look first, tap a card, then tap **Play** and choose a spot. You can also drag from the close-up or tap **×** to cancel. Watch for reactions between turns. After scoring, tap any row to view that team. Tap **Play Again** to return to the lobby with the same code and players. The host can change seats before dealing. The opening player rotates.

## Get back to your seat

Tap the speech bubble in the ticker to send up to 60 characters to your table. The message takes priority for five seconds. Tap it to return to the game call.

The game reconnects automatically after an interruption. If you closed the tab, choose **Return to game** on the main menu or reopen the invite in the **same browser on the same device**. Use the same site where you joined. The workers.dev address and desgame.ca have separate browser storage. The invite identifies the table. Your browser stores a separate, private seat key. Clearing site data or ending a private browsing session can erase that key.

If a move was interrupted, wait for the board to refresh. Play it again only if prompted. The game waits when a disconnected player needs to act. A bot never takes over. Tables expire after 24 hours without a move or lobby change.

## Optional home Wi-Fi edition

The [home Wi-Fi kit](https://github.com/alexqmcdonnell/des-game/archive/refs/tags/home-wifi-v33.zip) runs independently of the public lobby.

Run this on one computer with [Node.js 24](https://nodejs.org/). There is nothing to install on the other devices. Connect everyone to the same trusted home Wi-Fi. Run the command in the extracted folder.

```sh
node online/local.mjs --lan
```

Open the address printed by the server and create a table. Share the resulting link. Some browsers require copying it manually over HTTP. Keep the host computer awake and the terminal open. Closing the server clears every table. This build uses HTTP on the first private IPv4 interface. Avoid public Wi-Fi or port forwarding. A guest network that isolates clients will prevent connections.

## Run your own table service

For a permanent server on a machine you control, follow the [Node.js and Docker guide](SELF-HOSTING.md). It covers HTTPS, persistent SQLite storage, upgrades and backups. For a managed deployment, use the [Sites and Worker instructions](#deploy-the-worker) below.

## Local testing

Run `node online/local.mjs` for loopback-only testing at http://127.0.0.1:4193/online.html. It uses SQLite in memory. Run `node --test online/*.test.mjs` for the engine and HTTP tests.

With Playwright and Chromium installed, run these checks against the local server.

- `node qa/multiplayer.cjs` plays a match, reconnects, starts a rematch and deals to six browsers.
- `node qa/room-recovery.cjs` tests dropped lobby and move responses, stalled connections, duplicate submissions and reloads in separate desktop and mobile browser profiles.

### Recovery checks

Run `python3 qa/room-public.py --players 4` for a disposable local API game. Choose 2, 4 or 6 seats. The optional `--public-new-room` flag creates one test table on the live site. Never pass an existing invitation or seat key. The six-seat scenario polls all seats at checkpoints and otherwise follows the active player. It usually passes once a team fills. These scripts test synchronization and privacy, not game balance.

A four-player public API match reached revision 64 with 59 accepted moves, 245 seat views checked, four successful reconnections and one rejected stale move. The final scores and winner agreed across all seats.

A two-seat match on the public API finished after 27 move submissions, including both final swaps. The public boards agreed after every move. Reconnecting twice with the original seat key restored the same private hand and prompt each time.

The local browser recovery test passed three runs. A lost response after a successful move left exactly one play on the board. The server rejected a duplicate with HTTP 409. When a move never reached the server, the player regained control with the original hand. A stalled guest caught up automatically.

## Deploy the Worker

The Worker serves the main menu at `https://desgame.ca/` and `/index.html`, multiplayer at `/online.html` and the original workers.dev root and room requests at `/api/table`. It bundles both pages, browser code, styles, fonts, sounds and web-sized artwork. Gameplay needs only the Worker and its D1 database. The portable build links to the gallery on desgame.ca.

### Build and check

Run these commands from the repository root with Node.js 24 and npm. The checked-in web images are ready to use. After changing the original artwork, run `npm run media` with Bash and ImageMagick installed before building.

```sh
npm ci
npm test
npm run build
npm run check:worker
```

Cloudflare deploys `dist/cloudflare/index.js` for HTML and the private table API. Static files in `dist/public/` are served directly by Cloudflare. Only allowlisted files belong there. The release check compares each static file against the portable version. Keep `html_handling` set to `none` so the solo and lobby URLs stay distinct.

The build also writes the self-contained module to `dist/worker/index.js` and database migrations to `dist/drizzle/`. It also reports the compressed size. Check the destination’s Worker size limit before publishing. The release excludes room data and print masters.

### Run both modes on Cloudflare

GitHub main holds the source. A single Worker serves the lobby, invitations, solo play and the table API. The D1 database holds temporary tables. Cloudflare serves the gallery and print library from the same address. Keep the ASSETS binding for streaming large PDFs. No player account is required.

After the build above, test with Cloudflare’s local runtime from the repository root.

```sh
npx wrangler@4 d1 migrations apply DB --local
npx wrangler@4 deploy --dry-run
npx wrangler@4 dev --local --port 8787
```

In another terminal, run `node qa/multiplayer.cjs http://127.0.0.1:8787/online.html 2 6`.

For a first deployment on the Free plan, choose Workers & Pages → Create application → GitHub. Select only this repository, Worker name `des-game`, branch `main`, and the repository root. Set the build command to `npm run build && npm run check:worker` and the deploy command to `npm run deploy`. Use Node 24. Wrangler provisions the DB binding on initial deploy and applies the schema. The predeploy step runs the game and server tests. Keep the Worker name, account and database binding stable across deployments. Verify a fresh invitation, private hands, a reconnect and a rematch on the workers.dev address before changing the lobby link. Old seat keys stay on the old host.

### Publish through Sites

1. Open the intended Sites project or create one with a D1 database bound as `DB`. Get the project ID from that project. For an update, keep the same project and database.
2. Set `SITE_PROJECT_ID` to that ID and build into a fresh output folder. The following example uses a private temporary directory to avoid carrying over a previous project's manifest.
3. Run the generated packaging and validation scripts. They prepare the artifact locally without publishing it.

```sh
export SITE_PROJECT_ID='your-project-id'
release=$(mktemp -d)
npm run build -- "$release"
(cd "$release" && bash scripts/build.sh && node scripts/validate-artifact.mjs)
echo "$release"
```

4. Publish the generated project from `$release` through Sites, including the hidden `.openai/hosting.json`, the Worker and the migrations. The scripts stage the deployable files under `$release/dist/`. Keep account-specific manifests out of source control.
5. For a public game, enable access for anyone with the link. Check in a signed-out browser. Create a fresh table, join on a second device, make a move and reload both seats. Verify that each player sees the correct private hand.

For a direct Cloudflare Workers deployment, use the same module as the entry point, bind D1 as `DB` and apply pending migrations from `dist/drizzle/` before serving traffic. A direct deployment does not use `SITE_PROJECT_ID`.

### Hosting and links

The game and its room API share one origin. Invite links open the local lobby directly. The portable build uses the public gallery URL in [online-host.mjs](../online-host.mjs) for print and gallery links.

Finish active games before moving to a different hostname or changing rules. A new database starts empty. Browser seat keys belong to the original origin and do not follow the invite to another domain.

### What the server saves

The server stores nicknames, hashes of the invite and device keys, a shuffle seed, committed decisions and the latest eight chat messages for delivery. A rematch clears the messages. Chat does not extend table expiry or change the game revision. It checks the seat and revision, replays the moves and sends each player their view of the public board, private hand and available choices. The first Rally throw stays secret. The ticker identifies the player considering a defense. Their options stay private. Active tables check for updates every 1.25 seconds. A lone host checks every 2.5 seconds and a settled scoreboard every 5 seconds. Background tabs pause scheduled checks. Tables expire after 24 hours without a move or lobby change. New table creation clears expired rows in batches.

### Live now

The menu and lobby show one alphabetical player list with activity under each name. Search appears at eight players. In a lobby, seated players are excluded from the list.
The AI setup remembers the same name as multiplayer in `des.online.name`.
Include named visitors at the menu and in lobbies. Exclude bots, anonymous sessions and the current browser. Hide the indicator at zero.
Apply `online/drizzle/0005_presence.sql` and `online/drizzle/0009_invites.sql`.
Visible pages post to `/api/live` every 10 seconds. Presence expires after two minutes.
The public list returns opaque targets. The watch action resolves the same
link as Copy link for active tables with a verified human seat. Anyone
using Live now can spectate and queue for the following game. Private
hands and seat credentials stay out of the list and spectator responses.

Presence temporarily stores a room link for discovery. An invite stores
the same link with the hashed inviter seat and recipient session. A visible
solo game checks its own inbox every four seconds. The non-modal invite closes after five seconds in play. Menu and lobby invitations close after 15 seconds. A pending delivery expires after 30 seconds. After this game
keeps the link for up to 30 minutes in the same tab. Deferred guests do
not reserve seats. Their results screen signals Joining soon only to their
lobby and offers Join instead of Play Again. If the host already dealt,
the guest watches that game. Expired entries are cleared on heartbeat.
These writes do not touch game revisions, scores or replays.

Run `node qa/presence.cjs http://127.0.0.1:4180/` against a fresh Node host.
`node qa/invites.cjs` and `node qa/spectate.cjs` start isolated local servers.


Guests confirm Ready for each deal. The server verifies all seated humans before starting. Bots and the host are ready automatically. A deferred invitation does not reserve a seat. A new watcher triggers a five-second header message for seated players without advancing the game revision. Run `node qa/social-lobby.cjs` for the cross-lobby and new browser scenarios.

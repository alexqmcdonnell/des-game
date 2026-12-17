# Host Des of All Trades on your own server

For a game with friends, [open the public lobby](https://des-of-all-trades-tables.hyperagent-b-3028.chatgpt.site/). These instructions are for running an independent copy on a machine you control.

Use one always-on Node.js 24 process with a persistent local disk. It serves multiplayer at `/` and `/online.html`, solo at `/index.html` and the room API at `/api/table`. Gameplay, art, sounds and fonts are included. Optional gallery and print links use the public library configured in [online-host.mjs](../online-host.mjs).

## Try it on one computer

From the repository root, run the server without installing any packages.

```sh
node online/node.mjs
```

Open [localhost:8080](http://localhost:8080/). Use a second browser profile for the second player. The server initializes SQLite in `.des-data/tables.sqlite` and reopens it on restart. For temporary local testing, `node online/local.mjs` still uses an in-memory database on port 4193.

## Publish with HTTPS

Use a dedicated hostname at the site root. Point its DNS at the server. Replace `play.example.org` in both the game configuration and your HTTPS proxy. Choose **one** deployment below.

### Node directly

Run as an unprivileged user. Give that user a writable directory on persistent storage outside the checkout. Set the working directory to the repository root and configure the service manager to restart the process after a reboot.

```sh
PUBLIC_ORIGIN=https://play.example.org \
DATA_DIR="$HOME/des-tables" \
node online/node.mjs
```

The defaults are `HOST=127.0.0.1` and `PORT=8080`. Use a fixed absolute `DATA_DIR` so changing the working directory never starts an empty database.

### Docker

Build from the repository root. The container runs as the unprivileged `node` user. The named volume holds the database across replacements.

```sh
docker build -t des-game:local .
docker volume create des-tables
docker run -d --name des-game --restart unless-stopped \
  -p 127.0.0.1:8080:8080 \
  -e PUBLIC_ORIGIN=https://play.example.org \
  -v des-tables:/data des-game:local
```

### Reverse proxy

Terminate TLS at the proxy. Forward all paths to the game, preserving the external `Host` header. The game checks that host and the browser’s origin against `PUBLIC_ORIGIN`. Use the exact scheme, host and any nonstandard port. Forwarded host headers are ignored.

A Caddyfile for a proxy on the same machine can be this short.

```caddyfile
play.example.org {
    reverse_proxy 127.0.0.1:8080
}
```

Keep the application port private. Serve the game through the proxy only. Avoid caching `/api/table` or logging request bodies, which contain private seat keys. For a public deployment, set appropriate rate limits at the edge and monitor disk usage. Anyone who knows a lobby code can join before the deal. Table creation is open to anyone who can reach the site.

Check the public URL with two devices on different networks. Host a table, join through the copied link, play a card and reload a guest’s browser. Check that the same private hand and turn return. Run `node --test online/node.test.mjs` for an isolated restart test using a temporary local database.

## Back up and restore

The database contains nicknames, hashed room and seat credentials, shuffle seeds and move history. Protect backups like live game data. Save the matching release or commit alongside the backup.

For a simple consistent backup, stop the service gracefully first. With Docker, copy the database from the stopped container into a new private folder.

```sh
backup_dir=$(mktemp -d)
docker stop des-game
docker cp des-game:/data/tables.sqlite "$backup_dir/tables.sqlite"
docker start des-game
echo "$backup_dir"
```

Move the backup to secure, durable storage. With native Node, stop the service, copy the full data directory with its permissions, then restart. For a live snapshot use SQLite’s online backup facility. Copying a live database file alone can lose recent changes.

Restore to **fresh storage** so the previous database remains available. For Docker, set `backup_dir` to the folder containing the saved file and use a new, empty named volume.

```sh
docker volume create des-restored
docker run --rm -i -v des-restored:/data des-game:local \
  sh -ec 'test ! -e /data/tables.sqlite; umask 077; cat > /data/tables.sqlite' \
  < "$backup_dir/tables.sqlite"
```

Start the matching image with the Docker command above, using `des-restored:/data` and a new container name. Stop the previous instance before binding its port. For native Node, point `DATA_DIR` at the restored directory and verify that the service account can read and write it. Check the restored lobby before retiring the old deployment.

## Upgrades and migration limits

- Finish active matches before changing game rules. Saved rooms replay moves against the deployed rules. A changed deck or choice order can make an old match incompatible.
- Back up first. Rebuild the image or replace the source, then start the new release on the same volume or data directory. Run one instance per database. Keep storage local to that instance.
- To move a server, preserve the **same public origin** and database. Point the hostname at the new server after the old process stops. Browser seat keys are tied to the original scheme, hostname, port and browser profile. A changed origin, lost browser data or an invite alone cannot restore an occupied seat.
- A fresh installation starts with empty tables. The hosted service and a self-hosted database are independent. There is no automatic transfer of cloud rooms or import of in-memory Wi-Fi games.
- Tables expire after 24 hours without a move or lobby change. Polling and restoring an old backup do not reset that deadline. Expired rows are removed in batches when new tables are created.

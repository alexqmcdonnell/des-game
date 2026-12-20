# Game activity

On a computer authenticated to the game's Cloudflare account, run `npm run analytics` in this repo. Open the printed loopback address. The report is a private snapshot of the latest 10,000 games within 30 days. Rerun to refresh and press Ctrl+C to close. The report uses Wrangler's D1 read permission. No report, credential, roster or read API is published on the game site.

In Cloudflare D1, open **des-tables → Console** for the same numbers without installing anything.

```sql
SELECT * FROM game_daily ORDER BY day_utc DESC, mode;
SELECT * FROM game_history WHERE mode='friends' ORDER BY start_utc DESC LIMIT 100;
SELECT start_utc, mode, role, display_name, ip FROM game_players ORDER BY start_utc DESC, match_id, player_index LIMIT 100;
```

## Reading the numbers

- A start is a deal. Completion means final teams are fixed, before the ready check, score animation and tiebreaker. Duration is wall time from deal to that point, including breaks. No end time means the finish was never recorded.
- Rematches are another deal in the same room or starting again from solo results. Reloading a saved game does not count as a new start.
- Devices are distinct participating browser profiles, estimated using random, 30-day local identifiers. Don't add daily counts to estimate monthly users. Sharing a phone, clearing storage or using several browsers affects this estimate. A human seat counts once per deal, even if the guest withholds their name. Bots never count as humans.
- Uncheck the stats box before beginning solo play or creating a room to exclude your own games. The preference applies to both modes in that browser until changed. An excluded guest withholds their name and device, while other seats still count. A room uses the preferences at entry for its rematches. Old rooms without a participating host and solo saves created before collection are excluded.
- Solo reporting is client-supplied, best effort and never blocks play. Up to 40 pending records from the past week can sync when that browser returns online. Multiplayer records follow the authoritative room update. No backfill from visits, IP addresses or expired rooms.
- The 30-day match table contains no IP addresses, room codes, seat keys, moves or chat. Multiplayer names are display names, not verified identities. Reports filter to the last 30 days. An hourly Worker trigger removes older rows. Operational room storage and Cloudflare backups have separate lifetimes.
- Keep reports private. Use synthetic names in tests. Apply the additive migration in online/drizzle before serving the new Worker. Check that both views are readable and that a GET to /api/solo-stats returns 405.


## Optional connection details

Each player can check **Share IP** at setup. It starts unchecked. In multiplayer, it records the Cloudflare connection IP at room entry for that seat, including subsequent deals in that room for up to 24 hours. Only matches from participating hosts appear in the report. A player who leaves and rejoins as a new seat gets a new reference. In solo play, the initial online deal can include the display name shown in the checkbox. The choice is never queued for offline sync. No display name is guessed.

Addresses are stored separately for 24 hours and filtered by expiry in the private game_players view. Scheduled cleanup runs hourly. Close private report snapshots when finished. A missing address can mean no permission, no network, an older client or an expired record. Shared Wi-Fi and VPNs make IP addresses unreliable for identifying a person. Use device counts for reach. Do not publish the report or paste raw addresses into issue trackers.

CREATE TABLE IF NOT EXISTS player_connections (
  ref TEXT PRIMARY KEY,
  address TEXT NOT NULL,
  solo_name TEXT,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS connection_expiry ON player_connections(expires);
--> statement-breakpoint
CREATE VIEW IF NOT EXISTS game_players AS
SELECT g.id AS match_id, datetime(g.started/1000,'unixepoch') AS start_utc,g.mode,
 CASE WHEN g.mode='solo' THEN 'Solo' WHEN p.key=0 THEN 'Host' ELSE 'Guest' END AS role,
 COALESCE(json_extract(p.value,'$.name'),c.solo_name) AS display_name,
 c.address AS ip, c.expires AS ip_expires, p.key AS player_index
FROM game_stats g, json_each(g.roster) p
LEFT JOIN player_connections c ON c.ref=CASE WHEN g.mode='solo' THEN g.id ELSE json_extract(p.value,'$.connection') END
 AND c.expires>unixepoch()*1000
WHERE g.started>=unixepoch()*1000-2592000000 AND json_extract(p.value,'$.device') IS NOT NULL;

CREATE TABLE IF NOT EXISTS game_stats (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK(mode IN ('solo','friends')),
  started INTEGER NOT NULL,
  finished INTEGER,
  seats INTEGER NOT NULL,
  humans INTEGER NOT NULL,
  rematch INTEGER NOT NULL,
  roster TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS game_stats_start ON game_stats(started);
--> statement-breakpoint
CREATE VIEW IF NOT EXISTS game_history AS
 SELECT datetime(started/1000,'unixepoch') AS start_utc,mode,seats,humans,seats-humans AS bots,
 rematch,finished IS NOT NULL AS completed,round((finished-started)/60000.0,1) AS minutes,
 json_extract(roster,'$[0].name') AS host,
 (SELECT group_concat(json_extract(value,'$.name'),', ') FROM json_each(roster) WHERE key>0) AS guests
 FROM game_stats WHERE started>=unixepoch()*1000-2592000000 ORDER BY started DESC;
--> statement-breakpoint
CREATE VIEW IF NOT EXISTS game_daily AS
 SELECT date(started/1000,'unixepoch') AS day_utc,mode,count(*) AS starts,count(finished) AS completions,
 sum(rematch) AS rematches,sum(humans) AS human_seats,sum(seats-humans) AS bot_seats,
 round(avg(finished-started)/60000.0,1) AS avg_minutes,
 (SELECT count(DISTINCT json_extract(j.value,'$.device')) FROM game_stats s,json_each(s.roster) j
 WHERE s.mode=g.mode AND s.started/86400000=g.started/86400000 AND s.started>=unixepoch()*1000-2592000000) AS devices
 FROM game_stats g WHERE started>=unixepoch()*1000-2592000000 GROUP BY day_utc,mode ORDER BY day_utc DESC;

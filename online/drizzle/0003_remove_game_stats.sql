DROP VIEW IF EXISTS game_players;
--> statement-breakpoint
DROP VIEW IF EXISTS game_history;
--> statement-breakpoint
DROP VIEW IF EXISTS game_daily;
--> statement-breakpoint
DROP TABLE IF EXISTS player_connections;
--> statement-breakpoint
DROP TABLE IF EXISTS game_stats;
--> statement-breakpoint
UPDATE des_rooms SET payload=json_remove(payload,'$.stats','$.dealStats','$.connections')
WHERE json_type(payload,'$.stats') IS NOT NULL OR json_type(payload,'$.dealStats') IS NOT NULL OR json_type(payload,'$.connections') IS NOT NULL;

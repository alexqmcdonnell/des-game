CREATE TABLE IF NOT EXISTS des_leaders (
 id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL,
 team TEXT NOT NULL, rules INTEGER NOT NULL, finished INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS des_leaders_cap AFTER INSERT ON des_leaders
BEGIN
 DELETE FROM des_leaders WHERE id IN
 (SELECT id FROM des_leaders ORDER BY score DESC,finished,id LIMIT -1 OFFSET 5);
END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS des_leaders_friends AFTER UPDATE OF payload ON des_rooms
WHEN json_extract(NEW.payload,'$.status')='finished' AND json_extract(OLD.payload,'$.status')='playing'
 AND json_extract(NEW.payload,'$.record.id') IS NOT NULL
BEGIN
 INSERT OR IGNORE INTO des_leaders(id,name,score,team,rules,finished)
 SELECT json_extract(NEW.payload,'$.record.id') || '.' || player.key,player.value,
 json_extract(NEW.payload,'$.record.scores[' || player.key || ']'),
 json_extract(NEW.payload,'$.record.teams[' || player.key || ']'),
 json_extract(NEW.payload,'$.rules'),json_extract(NEW.payload,'$.record.finished')
 FROM json_each(NEW.payload,'$.names') player
 WHERE json_type(NEW.payload,'$.keys[' || player.key || ']')='text';
END;

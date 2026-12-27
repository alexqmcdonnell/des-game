CREATE TABLE IF NOT EXISTS des_presence (
 session TEXT PRIMARY KEY,
 expires INTEGER NOT NULL,
 mode TEXT NOT NULL,
 name TEXT,
 face INTEGER,
 room TEXT,
 seat TEXT
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS des_presence_expiry ON des_presence(expires);

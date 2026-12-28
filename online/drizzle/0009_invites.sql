-- One short-lived offer per solo session. No seat token or game state.
CREATE TABLE IF NOT EXISTS des_invites (
 target TEXT PRIMARY KEY NOT NULL,
 id TEXT NOT NULL,
 room TEXT NOT NULL,
 code TEXT NOT NULL,
 sender TEXT NOT NULL,
 game INTEGER NOT NULL,
 expires INTEGER NOT NULL,
 later INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS des_invites_expiry ON des_invites(expires);

CREATE TABLE des_rooms (
  room_key TEXT PRIMARY KEY NOT NULL,
  rev INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  payload TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX des_rooms_expiry ON des_rooms(expires);

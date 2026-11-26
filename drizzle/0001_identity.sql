CREATE TABLE cms_identity_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  provisioned_at INTEGER NOT NULL
);

--> statement-breakpoint
CREATE TABLE cms_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL COLLATE NOCASE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Dev', 'Admin', 'Operator')),
  photo TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  session_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

--> statement-breakpoint
CREATE UNIQUE INDEX cms_users_active_name ON cms_users (username) WHERE deleted_at IS NULL;
--> statement-breakpoint
CREATE INDEX cms_users_expiry ON cms_users (deleted_at) WHERE deleted_at IS NOT NULL;

--> statement-breakpoint
CREATE TRIGGER cms_profile_photo_created AFTER INSERT ON cms_users WHEN NEW.photo <> ''
BEGIN
  UPDATE cms_media SET state='saved' WHERE url=NEW.photo AND state='staged';
END;

--> statement-breakpoint
CREATE TRIGGER cms_profile_photo_changed AFTER UPDATE OF photo ON cms_users WHEN NEW.photo <> ''
BEGIN
  UPDATE cms_media SET state='saved' WHERE url=NEW.photo AND state='staged';
END;

--> statement-breakpoint
CREATE TABLE cms_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES cms_users (id) ON DELETE CASCADE,
  session_version INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

--> statement-breakpoint
CREATE INDEX cms_sessions_expiry ON cms_sessions (expires_at);
--> statement-breakpoint
CREATE INDEX cms_sessions_user ON cms_sessions (user_id);

--> statement-breakpoint
CREATE TABLE cms_challenges (
  id TEXT PRIMARY KEY,
  binding TEXT NOT NULL,
  slider INTEGER NOT NULL,
  alternative INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

--> statement-breakpoint
CREATE INDEX cms_challenges_expiry ON cms_challenges (expires_at);

--> statement-breakpoint
CREATE TABLE cms_login_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

--> statement-breakpoint
CREATE INDEX cms_login_limits_expiry ON cms_login_limits (expires_at);

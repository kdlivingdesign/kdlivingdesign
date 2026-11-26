CREATE TABLE cms_sections (kind TEXT PRIMARY KEY, revision INTEGER NOT NULL, token TEXT);
--> statement-breakpoint
CREATE TABLE cms_records (
  kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL CHECK(json_valid(data)),
  position INTEGER NOT NULL, version INTEGER NOT NULL, deleted_at INTEGER, PRIMARY KEY(kind,id)
);
--> statement-breakpoint
CREATE INDEX cms_record_list ON cms_records(kind,deleted_at,position);
--> statement-breakpoint
CREATE TABLE cms_logs (id TEXT PRIMARY KEY, at INTEGER NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX cms_log_date ON cms_logs(at);
--> statement-breakpoint
CREATE TRIGGER cms_logs_immutable BEFORE UPDATE ON cms_logs BEGIN SELECT RAISE(ABORT,'Audit entries are immutable'); END;
--> statement-breakpoint
CREATE TRIGGER cms_logs_retention BEFORE DELETE ON cms_logs WHEN OLD.at > (unixepoch()-31536000)*1000 BEGIN SELECT RAISE(ABORT,'Audit retention'); END;
--> statement-breakpoint
CREATE TABLE cms_media (url TEXT PRIMARY KEY, owner TEXT NOT NULL, size INTEGER NOT NULL, mime TEXT NOT NULL, created_at INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'staged');
--> statement-breakpoint
CREATE TABLE cms_config (id TEXT PRIMARY KEY, value TEXT);

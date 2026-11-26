CREATE TRIGGER cms_record_media_insert BEFORE INSERT ON cms_records
WHEN EXISTS (
  SELECT 1 FROM json_tree(NEW.data) AS ref
  WHERE ref.type='text' AND ref.value LIKE '/cms-media/%'
    AND NOT EXISTS(SELECT 1 FROM cms_media WHERE url=ref.value AND state='saved')
) BEGIN SELECT RAISE(ABORT,'One or more images are unavailable'); END;
--> statement-breakpoint
CREATE TRIGGER cms_record_media_update BEFORE UPDATE OF data ON cms_records
WHEN EXISTS (
  SELECT 1 FROM json_tree(NEW.data) AS ref
  WHERE ref.type='text' AND ref.value LIKE '/cms-media/%'
    AND NOT EXISTS(SELECT 1 FROM cms_media WHERE url=ref.value AND state='saved')
) BEGIN SELECT RAISE(ABORT,'One or more images are unavailable'); END;

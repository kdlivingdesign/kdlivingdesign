-- Refresh published revisions and any later restores of existing branded content.
UPDATE cms_sections
SET revision = revision + 1, token = NULL
WHERE EXISTS (
  SELECT 1
  FROM cms_records AS record
  WHERE record.kind = cms_sections.kind
    AND (instr(record.data, 'KD Home Design') > 0
      OR (record.kind = 'settings' AND record.id = 'facebook' AND instr(record.data, 'KD home Service') > 0))
);
--> statement-breakpoint
UPDATE cms_records
SET data = CASE WHEN kind = 'settings' AND id = 'facebook'
      THEN replace(replace(data, 'KD Home Design', 'KD Living Design'), 'KD home Service', 'KD Living Design')
      ELSE replace(data, 'KD Home Design', 'KD Living Design') END,
    version = version + 1
WHERE kind IN (SELECT kind FROM cms_sections)
  AND (instr(data, 'KD Home Design') > 0
    OR (kind = 'settings' AND id = 'facebook' AND instr(data, 'KD home Service') > 0));

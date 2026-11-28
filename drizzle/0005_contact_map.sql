-- Refresh the built-in map destination in published settings and recoverable records.
UPDATE cms_sections
SET revision = revision + 1, token = NULL
WHERE kind = 'settings' AND EXISTS (
  SELECT 1 FROM cms_records
  WHERE kind = 'settings' AND id = 'map'
    AND json_extract(data, '$.type') = 'map'
    AND json_extract(data, '$.url') = 'https://www.google.com/maps/dir/?api=1&destination=16.5547953%2C102.0694461'
);
--> statement-breakpoint
UPDATE cms_records
SET data = json_set(data, '$.url', 'https://maps.app.goo.gl/JCdVc6zXvgQwNCWj8'),
    version = version + 1
WHERE kind = 'settings' AND id = 'map'
  AND json_extract(data, '$.type') = 'map'
  AND json_extract(data, '$.url') = 'https://www.google.com/maps/dir/?api=1&destination=16.5547953%2C102.0694461'
  AND EXISTS (SELECT 1 FROM cms_sections WHERE kind = 'settings');

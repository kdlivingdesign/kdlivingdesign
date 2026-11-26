# Form data & image uploads

Enter data/select images → prepare in browser → Submit → upload images →
save text + image URLs together → success.

Resize oversized images without changing aspect ratio; compress with minimal
visible quality loss, trying WebP first. Keep the original format if
conversion is unsupported, larger, or risks compatibility or quality.
Preserve transparency, retaining PNG when needed. Upload only after browser
processing and Submit.

Preserve input and prepared images, and show clear progress/errors.
Allow a small, configurable number of user-triggered retries per stage:

- Upload failure: stop before saving; retry only failed uploads, retaining
  successful ones.
- Database failure: stop; retry saving with existing uploaded URLs, without
  re-uploading or creating duplicate records. After retries are exhausted,
  verify saving failed and delete only that submission's newly uploaded,
  unreferenced images. Later attempts must re-upload any deleted images.

Resolve uncertain save outcomes before cleanup. Rollback and the authorized
manual Cleanup button apply only to uncommitted, confirmed-unreferenced
uploads, including failed deletions. Protect saved images and files needed
for restoration; saved entities follow Trash rules in `docs/CMS.md`.
No separate scheduled sweep for orphan uploads is needed; automatic Trash
and log retention still applies.

# KD Living Design CMS

Open `/cms/` on the private website or local Next.js server. The Thai and English storefronts share one catalog. Staff can switch the CMS language independently of the storefront.

## First sign-in

Run `npm ci`, then `npm run cms:setup` and `npm run dev`. Sign in as `dev` using `CMS_BOOTSTRAP_PASSWORD` from the ignored local `.env.local` file. The setup command preserves an existing file. On Sites, configure the same key as a private runtime secret. The first verified sign-in provisions the account once. Use **Users → Reset password** to change an existing password.

## Publishing

Use Products for models, variants, prices, specifications and photos. Room gallery manages showroom studies. Slides manages homepage banners. Pages manages headings, introductions and search descriptions. Contact channels controls destinations, labels, visibility and ordering across the storefront.

Save publishes the section in both languages. Another editor's intervening save triggers a conflict and preserves the local draft for review. Uploaded images stay attached to the draft during retries. Recently removed records appear in Trash for 30 days. Account changes and publishing activity appear in Logs.

## Storage and deployment

Local Next.js uses SQLite and a media directory inside `.cms-data/`. Set `CMS_DATA_DIR` to use another persistent location. Stop the local server before copying that directory for a consistent backup. Local data and hosted data are independent.

Vercel serves the storefront from the catalog, slides, page copy and contact settings bundled with the deployment. Its functions have no persistent local filesystem. CMS editing and uploaded media require the persistent SQLite hosting described above or the Worker deployment below. The CMS reports HTTP 503 when storage is unavailable. To update the bundled storefront, redeploy the updated source.

Sites uses a Worker built from the Next.js routes, with the `DB` D1 binding and `BUCKET` R2 binding. The deployment archive includes schema migrations from `drizzle/`. Run `npm test`, `npm run build` and `npm run build:site` before packaging. Preserve the private access policy until the owner approves public launch.

## Storefront caching

On Vercel, the home, about, delivery, contact and room ideas pages are built once per deployment in each language. Product and collection pages handle their query parameters at request time. A persistent CMS host checks each collection revision before reusing its public records, so publishing or restoring a record takes effect on the next storefront request.

Bundled images and icons at stable URLs stay fresh in the browser for one hour. Use a new filename when a replacement must appear immediately. Fonts and framework files have content-based filenames and can be reused across visits until their contents change.

Browsers revalidate published CMS uploads with an ETag before reuse. If a photo is unchanged, the server returns HTTP 304 without reading or transferring its image file. Staged uploads and staff API responses use private, no-store caching.

## Provider readings

Usage measures the active CMS database and uploaded image storage. Vercel accepts a dated manual reading. Optional server-only credentials enable additional readings:

- Cloudinary uses `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`.
- MongoDB Atlas uses `ATLAS_CLIENT_ID`, `ATLAS_CLIENT_SECRET`, `ATLAS_GROUP_ID`, `ATLAS_PROCESS_ID` and `ATLAS_DATABASE`. Use a read-only monitoring service account.

Missing provider data displays as unknown. A failed connection preserves the last successful reading and its date. Monitoring thresholds apply only to the dashboard.

# Languages & SEO / AEO / GEO
Preferred starting languages: Thai (th) as the default, with Thai then
English (en) in language selectors. Adapt the languages and defaults to
the project brief and intended audience.

Choose a localization approach that makes translations and future language
changes manageable. Keep display order independent of route identities
and the default language so presentation changes do not unexpectedly alter
existing URLs or language behavior.

For supported languages, localize content, UI, and metadata. Preserve the
equivalent page when switching languages where a translation exists, and
choose a clear fallback when it does not.

Plan SEO around public pages intended for indexing. Use semantic HTML and
appropriate page metadata, canonicals, hreflang, sitemaps, and structured
data where relevant to the content and routing. Keep structured data
consistent with visible content.

Write useful, factual content with clear headings and direct answers.
Avoid keyword stuffing, invented claims, and ranking promises.

## KD Living Design launch

Set `NEXT_PUBLIC_SITE_URL` to the confirmed public origin before running `npm run build:site`.
Once hosting is public, check that signed-out requests to `/`, `/en/`, `/robots.txt`, and `/sitemap.xml` return HTTP 200. Verify that each canonical page permits indexing, names its own URL as canonical, and links to its Thai and English equivalents. Legacy `/th/` URLs should retain `noindex`.
Submit the public `/sitemap.xml` in Google Search Console and Bing Webmaster Tools after it lists the canonical URLs on the confirmed domain.

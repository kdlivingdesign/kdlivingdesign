import { absoluteUrl, siteIndexable } from "../lib/seo.js";

export const dynamic = "force-static";
export default function robots() {
  // Search crawlers must be able to read the noindex tag on preview pages.
  return { rules: { userAgent: "*", allow: "/" }, sitemap: siteIndexable ? absoluteUrl("/sitemap.xml") : undefined };
}

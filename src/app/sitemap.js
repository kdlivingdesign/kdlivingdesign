import { published } from "../lib/published.js";
import { rooms } from "../lib/products.js";
import { absoluteUrl, languageAlternates, siteIndexable } from "../lib/seo.js";
import { languages } from "../lib/site.js";

export const dynamic = "force-dynamic";
export default async function sitemap() {
  if (!siteIndexable) return [];

  const products = await published("products");
  function entries(page, params, images) {
    const alternates = { languages: languageAlternates(page, params) };
    return languages.map(lang => ({ url: alternates.languages[lang], alternates, images }));
  }

  return [
    ...["home", "about", "products", "projects", "delivery", "contact"].flatMap(page => entries(page)),
    ...Object.keys(rooms).filter(room => room !== "all").flatMap(room => entries("room", { room })),
    ...products.flatMap(product => entries("product", { id: product.id }, product.gallery.map(absoluteUrl))),
  ];
}

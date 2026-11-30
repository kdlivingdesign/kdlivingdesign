import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { products, rooms } from "../src/lib/products.js";
import { productStructuredData } from "../src/lib/seo.js";

// The Next export reads its origin once when modules load. Isolate each build setting.
function searchData(siteUrl, vercelEnv = "production") {
  const result = execFileSync(process.execPath, ["--input-type=module", "-e", `
    import robots from './src/app/robots.js';
    import sitemap from './src/app/sitemap.js';
    import { pageMetadata } from './src/lib/metadata.js';
    const pages = [pageMetadata('th', 'home'), pageMetadata('en', 'home'), pageMetadata('th', 'home', undefined, true)];
    console.log(JSON.stringify({ pages, robots: robots(), sitemap: await sitemap() }));
  `], {
    cwd: new URL("../", import.meta.url), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: siteUrl, VERCEL_ENV: vercelEnv },
  });
  return JSON.parse(result);
}

test("private previews do not invite indexing or appear in sitemaps", () => {
  for (const [siteUrl, environment] of [
    ["", "development"], ["kd-home-design-champagne.axialsole32.chatgpt.site"], ["http://localhost:3000"], ["https://catalog.example", "preview"],
  ]) {
    const { pages, robots, sitemap } = searchData(siteUrl, environment);
    assert.ok(pages.every(page => !page.robots.index && !page.robots.googleBot.index));
    assert.equal(robots.sitemap, undefined);
    assert.deepEqual(sitemap, []);
  }
});

test("public pages have reciprocal language URLs and use the configured origin throughout the sitemap", () => {
  const origin = "https://catalog.example";
  const { pages, robots, sitemap } = searchData(origin);
  assert.deepEqual(pages.map(page => page.robots.index), [true, true, false]);
  assert.deepEqual(robots.rules, { userAgent: "*", allow: "/" });
  assert.equal(robots.sitemap, origin + "/sitemap.xml");
  const urls = new Set(sitemap.map(item => item.url));
  assert.equal(urls.size, sitemap.length);
  for (const path of ["/", "/en/", "/delivery/", "/products/rooms/living/", "/en/products/rooms/bedroom/"]) {
    assert.ok(urls.has(origin + path), path);
  }
  for (const { url, alternates, images = [] } of sitemap) {
    const { th, en, "x-default": defaultUrl } = alternates.languages;
    assert.ok(url === th || url === en);
    assert.ok(urls.has(th) && urls.has(en));
    assert.equal(th, defaultUrl);
    assert.ok(!new URL(th).pathname.startsWith("/th/"));
    for (const address of [url, th, en, ...images]) assert.equal(new URL(address).origin, origin);
  }
  assert.deepEqual(pages[0].alternates.languages, { th: origin + "/", en: origin + "/en/", "x-default": origin + "/" });
});

test("Vercel production without a custom origin publishes the bilingual social card on the public domain", () => {
  const origin = "https://kdlivingdesign.com";
  const { pages, robots } = searchData("");
  for (const [index, route] of ["/", "/en/"].entries()) {
    const { openGraph, twitter } = pages[index];
    const url = origin + "/assets/kd-living-design-og.jpg";
    assert.equal(openGraph.url, origin + route);
    assert.equal(openGraph.images[0].url, url);
    assert.equal(openGraph.images[0].width, 1200);
    assert.equal(openGraph.images[0].height, 630);
    assert.ok(openGraph.images[0].alt);
    assert.equal(twitter.images[0].url, url);
  }
  assert.equal(robots.sitemap, origin + "/sitemap.xml");
});

test("catalog items use Google taxonomy codes and keep localized room breadcrumbs", () => {
  for (const product of products) {
    for (const lang of ["th", "en"]) {
      const [item, breadcrumbs] = productStructuredData(lang, product)["@graph"];
      assert.equal(item.category["@type"], "CategoryCode");
      assert.equal(item.category.inCodeSet, "https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt");
      assert.match(item.category.codeValue, /^\d+$/);
      assert.equal(breadcrumbs.itemListElement[1].name, rooms[product.category][lang]);
      for (const variant of item.hasVariant ?? []) assert.deepEqual(variant.category, item.category);
    }
  }
  const sofa = products.find(p => p.id === "creamy-senbei-sofa");
  const stocked = productStructuredData("en", { ...sofa, availability: "InStock" })["@graph"][0];
  assert.equal(stocked.category.codeValue, "460");
  assert.equal(stocked.offers.availability, "https://schema.org/InStock");
  const custom = productStructuredData("en", { ...sofa, typeTh: "รูปแบบใหม่" });
  assert.equal(custom["@graph"][0].category, undefined);
});

test("each size publishes its own price, URL, category and confirmed stock status", () => {
  const table = structuredClone(products.find(p => p.id === "combination-coffee-table"));
  table.availability = "InStock";
  table.variants[0].availability = "OutOfStock";
  for (const lang of ["th", "en"]) {
    const [group] = JSON.parse(JSON.stringify(productStructuredData(lang, table)))["@graph"];
    assert.equal(group.category.codeValue, "1395");
    for (const [index, variant] of group.hasVariant.entries()) {
      assert.equal(variant.offers.price, table.variants[index].price);
      assert.equal(new URL(variant.offers.url).searchParams.get("variant"), table.variants[index].sku);
      assert.equal(variant.category.codeValue, "1395");
    }
    assert.equal(group.hasVariant[0].offers.availability, "https://schema.org/OutOfStock");
    assert.ok(!("availability" in group.hasVariant[1].offers));
  }
});

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { productImageProps } from "../src/lib/productImages.js";
import { products } from "../src/lib/products.js";

test("each product and variant has a full catalog sheet and a mobile preview", () => {
  for (const product of products) {
    for (const option of [product, ...(product.variants ?? [])]) {
      const page = option.page ?? product.page;
      assert.ok(Number.isInteger(page) && page > 0, option.sku);
      for (const suffix of [".webp", "-640.webp"]) {
        const path = "../public/assets/products/pages/page-" + page + suffix;
        assert.ok(existsSync(new URL(path, import.meta.url)), option.sku + " requires " + path);
      }
    }
  }
});

test("product cards, thumbnails and full-size views use the generated gallery", () => {
  for (const product of products) {
    assert.equal(product.image, product.gallery[0]);
    assert.equal(product.gallery.length, product.galleryCaptions.length);
    for (const [index, master] of product.gallery.entries()) {
      assert.match(master, /(?:-hd\.webp$|\/enhanced\/[^/]+\.webp$)/);
      const { src, srcSet } = productImageProps(product, index, "50vw");
      const candidates = srcSet.split(", ");
      assert.equal(src, master);
      assert.equal(candidates.at(-1), master + " " + product.galleryWidths[index] + "w");
      assert.equal(candidates[0].split(" ")[0], product.galleryThumbnails[index]);
      for (const candidate of candidates) {
        const path = candidate.split(" ")[0];
        assert.ok(existsSync(new URL("../public" + path, import.meta.url)), path);
      }
    }
  }
});

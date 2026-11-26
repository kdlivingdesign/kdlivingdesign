// Only these packaged photos have a 480px derivative. CMS editors can reorder galleries.
const cardPreviewSources = new Set([
  "senbei-sofa-hd",
  "combination-table-hd",
  "marquetry-dining-table-hd",
  "bauhaus-bed-hd",
  "wakakusa-chair-hd",
  "curved-rounded-sofa-hd",
  "enhanced/bear-headboard-bed-1",
  "enhanced/round-upholstered-stool-1",
  "enhanced/lindberg-bedside-cabinet-1",
  "enhanced/leather-swivel-lounge-chair-1",
  "enhanced/marble-look-dining-table-1",
  "enhanced/curved-back-dining-chairs-1",
  "enhanced/round-plant-stand-1",
  "enhanced/two-drawer-tv-cabinet-1",
  "enhanced/two-drawer-nightstand-1",
  "enhanced/padded-arm-leather-sofa-1",
  "enhanced/double-cushion-leather-bed-1",
  "enhanced/sofa-back-upholstered-bed-1",
  "enhanced/modern-creamy-shoe-cabinet-1",
  "enhanced/soft-square-dining-table-1",
  "enhanced/two-tone-dining-chair-pair-1",
  "enhanced/minimal-warm-tv-cabinet-1",
].map(name => "/assets/products/" + name + ".webp"));

export function productImageProps(product, index, sizes) {
  const src = product.gallery[index];
  if (src.startsWith("/cms-media/")) return { src };
  const width = product.galleryWidths[index];
  const legacy = src.endsWith("-hd.webp");
  const base = legacy
    ? src.replace("/products/", "/products/previews/").replace(/-hd\.webp$/, "")
    : src.replace(/\.webp$/, "");
  const cardSize = cardPreviewSources.has(src) ? [480] : [];
  const previews = (legacy ? [192, 384, ...cardSize, 768, 1080] : [384, ...cardSize, 768])
    .filter(size => size < width)
    .map(size => `${base}-${size}.webp ${size}w`);
  return { src, srcSet: [...previews, `${src} ${width}w`].join(", "), sizes };
}

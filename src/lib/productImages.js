export function productImageProps(product, index, sizes) {
  const src = product.gallery[index];
  if (src.startsWith("/cms-media/")) return { src };
  const width = product.galleryWidths[index];
  const legacy = src.endsWith("-hd.webp");
  const base = legacy
    ? src.replace("/products/", "/products/previews/").replace(/-hd\.webp$/, "")
    : src.replace(/\.webp$/, "");
  const previews = (legacy ? [192, 384, 768, 1080] : [384, 768])
    .filter(size => size < width)
    .map(size => `${base}-${size}.webp ${size}w`);
  return { src, srcSet: [...previews, `${src} ${width}w`].join(", "), sizes };
}

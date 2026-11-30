import { availabilityOptions } from "../../src/lib/productAvailability.js";

const slug = /^[a-z0-9][a-z0-9-]{0,79}$/;
const photoPath = /^(?:\/assets\/[\w./-]+|\/cms-media\/[a-zA-Z0-9-]{6,90})\.(?:webp|png|jpe?g|gif)$/i;
export const sheetNumbers = [
  3, 6, 8, 9, 13, 14, 17, 22, 23, 27, 37, 45, 49, 53, 55, 57, 58, 59, 77, 78, 79, 80,
];
const pagesAvailable = new Set(sheetNumbers);
const corePages = new Set(["home", "about", "products", "projects", "delivery", "contact"]);

function ensure(ok, message) {
  if (!ok) throw new Error(message);
}
function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function field(v, name, max = 300, required = true) {
  ensure(
    typeof v === "string" &&
      (!required || v.trim().length) &&
      v.length <= max &&
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v),
    "Invalid " + name,
  );
}
function localized(value, name, required = true) {
  ensure(object(value), "Missing " + name);
  for (const lang of ["th", "en"]) field(value[lang], name + " (" + lang + ")", 2800, required);
}
function pair(value, name) {
  ensure(Array.isArray(value) && value.length === 2, "Missing " + name);
  value.forEach((v) => field(v, name, 1600));
}
function list(value, name, max, min = 0) {
  ensure(Array.isArray(value) && value.length >= min && value.length <= max, "Invalid " + name);
}
function integer(v, name, min, max) {
  ensure(Number.isSafeInteger(v) && v >= min && v <= max, "Invalid " + name);
}
function image(v, relative = false) {
  field(v, "image", 400);
  const path = relative && !v.startsWith("/") ? "/assets/" + v : v;
  ensure(photoPath.test(path) && !path.includes("..") && !path.includes("//"), "Invalid image path");
}
function price(v) {
  ensure(typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100000000, "Invalid price");
}
function availability(value) {
  if (value != null) ensure(availabilityOptions.some(option => option.code === value), "Invalid stock status");
}
function bool(v, name) {
  ensure(typeof v === "boolean", "Invalid " + name);
}
function unique(values, label) {
  ensure(values.length === new Set(values).size, "Duplicate " + label);
}
function specifications(value) {
  list(value, "specifications", 50);
  value.forEach((spec) => {
    pair(spec?.label, "specification label");
    pair(spec.value, "specification value");
  });
}
function validateProduct(id, p) {
  ensure(p.id === id, "Product ID must match its URL");
  for (const key of [
    "name",
    "shortName",
    "typeTh",
    "sku",
    "material",
    "materialTh",
    "dimensions",
    "dimensionsTh",
    "description",
    "th",
  ])
    field(p[key], key, 2800);
  if (p.nameTh !== undefined) field(p.nameTh, "Thai product name");
  ensure(["Living", "Dining", "Bedroom"].includes(p.category), "Invalid room");
  price(p.price);
  availability(p.availability);
  if (p.page != null) ensure(pagesAvailable.has(p.page), "No matching catalog sheet");
  if (p.packSize != null) integer(p.packSize, "pack size", 1, 1000);
  if (p.displayOrder != null) integer(p.displayOrder, "display order", 0, 99999);
  if (p.dimensionDrawing != null) {
    list(p.dimensionDrawing, "drawing size", 2, 2);
    p.dimensionDrawing.forEach((n) => integer(n, "drawing dimension", 1, 65535));
  }
  if (p.materialIcon != null) field(p.materialIcon, "material icon", 50);
  image(p.image);
  list(p.gallery, "product photos", 30, 1);
  const len = p.gallery.length;
  list(p.galleryCaptions, "photo captions", len, len);
  list(p.galleryWidths, "photo widths", len, len);
  if (p.galleryThumbnails != null) list(p.galleryThumbnails, "photo thumbnails", len, len);
  p.gallery.forEach((src, i) => {
    image(src);
    pair(p.galleryCaptions[i], "photo caption");
    integer(p.galleryWidths[i], "photo width", 1, 65535);
    if (p.galleryThumbnails?.[i]) image(p.galleryThumbnails[i]);
  });
  if (p.details) specifications(p.details);
  if (p.variants) {
    list(p.variants, "variants", 60);
    unique(
      p.variants.map((v) => v?.sku?.trim().toLowerCase()),
      "variant SKU",
    );
    for (const v of p.variants) {
      ensure(object(v), "Invalid variant");
      for (const k of ["sku", "label", "labelTh", "dimensions", "dimensionsTh"]) field(v[k], k);
      price(v.price);
      availability(v.availability);
      if (v.details) specifications(v.details);
      if (v.page != null) ensure(pagesAvailable.has(v.page), "No matching variant catalog sheet");
    }
  }
}
function validateProject(id, data) {
  pair(data.label, "room label");
  pair(data.title, "room title");
  field(data.icon, "room icon", 40);
  list(data.images, "room photos", 60, 1);
  const numbers = data.images.map((p, i) => p?.photoNumber ?? i + 1);
  unique(numbers, "photo numbers");
  for (const [i, p] of data.images.entries()) {
    ensure(object(p), "Invalid photo");
    image(p.file, true);
    pair(p.title, "photo title");
    pair(p.description, "photo description");
    integer(numbers[i], "photo number", 1, 100000);
    ensure(
      !(id === "builtin" && [2, 3].includes(numbers[i])) && !(id === "dining" && numbers[i] === 2),
      "Photo number reserved for an existing link",
    );
    ensure(
      typeof p.position === "string" && /^(?:100|\d{1,2})% (?:100|\d{1,2})%$/.test(p.position),
      "Invalid image position",
    );
    if (p.railThumbnail) {
      field(p.railThumbnail.file, "thumbnail path", 300);
      ensure(/^[\w/-]+$/.test(p.railThumbnail.file), "Invalid thumbnail path");
      list(p.railThumbnail.widths, "thumbnail widths", 10, 1);
      p.railThumbnail.widths.forEach((n) => integer(n, "thumbnail width", 1, 65535));
    }
  }
}
function channelUrl(value) {
  field(value, "contact link", 1900);
  ensure(!/[\s\\\x00-\x1f]/.test(value), "Invalid contact link");
  if (value.startsWith("/") && !value.startsWith("//")) return;
  if (/^tel:\+?[\d()-]{4,24}$/.test(value) || /^mailto:[^@?#\s]+@[^@?#\s]+\.[^@?#\s]+$/.test(value))
    return;
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Invalid contact link");
  }
  ensure(
    url.protocol === "https:" && url.hostname && !url.username && !url.password,
    "Use an HTTPS, phone, email or internal link",
  );
}
export function validateContent(section, items) {
  ensure(["products", "projects", "slides", "pages", "settings"].includes(section), "Unknown section");
  list(items, section, section === "products" ? 250 : 150);
  unique(
    items.map((r) => r?.id),
    "item ID",
  );
  if (section === "pages")
    ensure(items.length === corePages.size, "Built-in site pages must be retained");
  for (const item of items) {
    ensure(
      object(item) &&
        typeof item.id === "string" &&
        slug.test(item.id) &&
        !["constructor", "prototype", "rooms"].includes(item.id),
      "Invalid item ID",
    );
    const { id, data } = item;
    try {
      ensure(object(data) && JSON.stringify(data).length <= 150000, "Invalid record");
      if (section === "products") validateProduct(id, data);
      if (section === "projects") validateProject(id, data);
      if (section === "slides") {
        image(data.image);
        localized(data.alt, "image description");
        bool(data.enabled, "visibility");
        integer(data.interval, "interval", 2, 15);
      }
      if (section === "pages") {
        ensure(corePages.has(id), "Unknown page");
        for (const key of ["title", "intro", "seoTitle", "seoDescription"])
          localized(data[key], key, key !== "intro");
      }
      if (section === "settings") {
        ensure(typeof data.type === "string" && slug.test(data.type), "Invalid service");
        localized(data.label, "channel name");
        localized(data.detail, "contact details", false);
        channelUrl(data.url);
        bool(data.enabled, "visibility");
      }
    } catch (error) {
      error.item = id;
      error.message = id + " · " + error.message;
      throw error;
    }
  }
  if (section === "products") {
    const partNumbers = new Set();
    for (const { id, data } of items) {
      const own = new Set(
        [data.sku, ...(data.variants ?? []).map((v) => v.sku)].map((v) => v.trim().toLowerCase()),
      );
      for (const code of own) {
        if (partNumbers.has(code)) {
          const error = new Error(id + " · Duplicate SKU " + code);
          error.item = id;
          throw error;
        }
        partNumbers.add(code);
      }
    }
  }
}

import { href, tr } from "./site.js";
import { directionsUrl, showroomCompany, showroomCoordinates, showroomTaxId } from "./showroomContact.js";
import { contactChannels } from "../features/contact/channels.js";
import { rooms } from "./products.js";
import { productSearchName } from "./productNames.js";
import { productAvailability } from "./productAvailability.js";

const previewHost = "kd-home-design-champagne.axialsole32.chatgpt.site";
const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const publicAddress = configuredUrl || (process.env.VERCEL_ENV === "production" ? "https://kdlivingdesign.com" : "");
const address = publicAddress || previewHost;
const parsedUrl = new URL(address.includes("://") ? address : "https://" + address);
if (!["https:", "http:"].includes(parsedUrl.protocol) || parsedUrl.username || parsedUrl.password) {
  throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTP or HTTPS website address without credentials.");
}
export const siteOrigin = parsedUrl.origin;
const host = parsedUrl.hostname.toLowerCase().replace(/\.$/, "");
export const siteIndexable = Boolean(publicAddress) && host !== previewHost &&
  !/(^|\.)localhost$|^127\.|^\[::1\]$/.test(host) &&
  process.env.NODE_ENV !== "development" && process.env.VERCEL_ENV !== "preview";
export const absoluteUrl = path => new URL(path, siteOrigin).href;
export function languageAlternates(page, params) {
  const th = absoluteUrl(href("th", page, params));
  return { th, en: absoluteUrl(href("en", page, params)), "x-default": th };
}
export const businessName = "KD Living Design";
const businessId = absoluteUrl("/#business");

const serviceRegions = [
  { en: "Northern Thailand", th: "ภาคเหนือ" },
  { en: "Northeastern Thailand (Isan)", th: "ภาคอีสาน" },
];

export function websiteStructuredData(lang, configuredChannels) {
  const channels = contactChannels(lang, configuredChannels);
  const areaServed = serviceRegions.map(region => ({
    "@type": "Place", name: region[lang], alternateName: region[lang === "th" ? "en" : "th"],
    containedInPlace: { "@type": "Country", name: "Thailand" },
  }));
  const phones = channels.filter(c => c.type === "phone" && c.url.startsWith("tel:"));
  const email = channels.find(c => c.type === "email" && c.url.startsWith("mailto:"))?.url.slice(7);
  const social = channels.filter(c => c.type === "facebook" && c.url.startsWith("https://")).map(c => c.url);
  const bangkok = tr(lang, "Bangkok", "กรุงเทพมหานคร");
  const khonKaen = tr(lang, "Khon Kaen", "ขอนแก่น");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization", "@id": businessId, name: businessName,
        legalName: showroomCompany[lang], taxID: showroomTaxId, email, areaServed,
        description: social.length ? tr(lang,
          "Furniture sales through our website and Facebook Page. Our head office is in Bangkok. Our Khon Kaen city distribution hub serves Northern Thailand and Isan.",
          "จำหน่ายเฟอร์นิเจอร์ผ่านเว็บไซต์และเพจ Facebook สำนักงานใหญ่อยู่กรุงเทพฯ สินค้าอยู่ในตัวเมืองขอนแก่น จัดส่งจากขอนแก่นไปยังภาคเหนือและอีสาน")
          : tr(lang, "Furniture from our Khon Kaen distribution hub. Head office in Bangkok.", "จำหน่ายเฟอร์นิเจอร์จากศูนย์กระจายสินค้าในขอนแก่น สำนักงานใหญ่อยู่กรุงเทพฯ"),
        address: {
          "@type": "PostalAddress", addressLocality: bangkok, addressCountry: "TH",
        },
        location: [
          {
            "@type": "Place", name: tr(lang, "Khon Kaen city furniture hub", "ศูนย์กระจายเฟอร์นิเจอร์ในตัวเมืองขอนแก่น"),
            address: { "@type": "PostalAddress", addressLocality: khonKaen, addressRegion: khonKaen, addressCountry: "TH" },
          },
          ...channels.filter(c => c.type === "map").map(c => ({
            "@type": "Place", name: c.url === directionsUrl ? tr(lang, "Chum Phae contact address", "ที่อยู่ติดต่อในอำเภอชุมแพ") : c.label,
            address: c.detail || undefined, hasMap: absoluteUrl(c.url),
            ...(c.url === directionsUrl && {geo: { "@type": "GeoCoordinates", ...showroomCoordinates }}),
          })),
        ],
        sameAs: social.length ? social : undefined,
        url: absoluteUrl("/"), logo: absoluteUrl("/assets/kd-monogram.png"),
        telephone: phones[0]?.url.slice(4),
        contactPoint: phones.map(phone => ({
          "@type": "ContactPoint", telephone: phone.url.slice(4), contactType: "customer service",
          email, url: absoluteUrl(href(lang, "contact")),
        })),
      },
      {
        "@type": "WebSite", "@id": absoluteUrl("/#website"), url: absoluteUrl("/"),
        name: businessName, inLanguage: ["th-TH", "en"], publisher: { "@id": businessId },
        description: tr(lang, "QUANU furniture catalog with prices, dimensions and ordering enquiries from our Khon Kaen hub.",
          "แคตตาล็อกเฟอร์นิเจอร์ QUANU พร้อมราคา ขนาด และช่องทางสอบถามการสั่งซื้อจากศูนย์กระจายสินค้าขอนแก่น"),
      },
      {
        "@type": "Service", "@id": absoluteUrl("/#furniture-built-ins"),
        name: tr(lang, "Custom built-ins in Northern Thailand and Isan", "งานบิวท์อินในภาคเหนือและอีสาน"),
        serviceType: tr(lang, "Custom built-in furniture", "งานเฟอร์นิเจอร์บิวท์อิน"),
        areaServed, provider: { "@id": businessId }, url: absoluteUrl(href(lang, "projects", { study: "builtin" })),
      },
    ],
  };
}

// The CMS product type identifies the item more precisely than its room does.
const googleCategoryByType = new Map([
  ["โซฟา", "460"],
  ["โต๊ะกลาง", "1395"],
  ["โต๊ะอาหาร", "4355"],
  ["เตียง", "505764"],
  ["เก้าอี้เดี่ยว", "443"],
  ["สตูล", "1463"],
  ["ตู้ข้างเตียง", "462"],
  ["โต๊ะข้างเตียง", "462"],
  ["เก้าอี้อาหาร", "5886"],
  ["โต๊ะวางต้นไม้", "6428"],
  ["ตู้วางทีวี", "457"],
  ["ตู้รองเท้า", "5938"],
]);

export function productStructuredData(lang, product) {
  const url = absoluteUrl(href(lang, "product", { id: product.id }));
  const name = productSearchName(lang, product);
  const image = product.gallery.map(absoluteUrl);
  const code = googleCategoryByType.get(product.typeTh?.trim());
  const category = code ? {
    "@type": "CategoryCode",
    inCodeSet: "https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt",
    codeValue: code,
  } : undefined;
  const offer = (item, offerUrl) => ({
    "@type": "Offer", price: item.price, priceCurrency: "THB", url: offerUrl, seller: { "@id": businessId },
    availability: productAvailability(item, lang)?.url,
  });
  const identity = product.variants?.length ? {
    "@type": "ProductGroup",
    productGroupID: product.id,
    variesBy: ["https://schema.org/size"],
    hasVariant: product.variants.map(variant => {
      const variantUrl = absoluteUrl(href(lang, "product", { id: product.id, variant: variant.sku }));
      const size = tr(lang, variant.label, variant.labelTh);
      return {
        "@type": "Product", "@id": variantUrl + "#product", name: name + " – " + size, sku: variant.sku, size, image,
        description: tr(lang, variant.dimensions, variant.dimensionsTh), url: variantUrl, category,
        offers: offer(variant, variantUrl),
      };
    }),
  } : {
    "@type": "Product", sku: product.sku, offers: offer(product, url),
    size: tr(lang, product.dimensions, product.dimensionsTh),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        ...identity, "@id": url + "#product", name, ...(lang === "th" && { alternateName: product.name }),
        description: tr(lang, product.description, product.th), image,
        category, material: tr(lang, product.material, product.materialTh),
        brand: { "@type": "Brand", name: "QUANU" }, url,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: tr(lang, "Furniture", "เฟอร์นิเจอร์"), item: absoluteUrl(href(lang, "products")) },
          { "@type": "ListItem", position: 2, name: rooms[product.category][lang], item: absoluteUrl(href(lang, "room", { room: product.category })) },
          { "@type": "ListItem", position: 3, name, item: url },
        ],
      },
    ],
  };
}

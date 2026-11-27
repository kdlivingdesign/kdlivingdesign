import { href, money, tr } from "./site.js";
import { absoluteUrl, languageAlternates, siteIndexable } from "./seo.js";
import { productSearchName } from "./productNames.js";
import { packPriceLabel, widthInCentimetres } from "./products.js";
import { pageSeo } from "../../cms/server/page-seo.mjs";

const pageImages = {
  home: ["/assets/kd-living-design-og.jpg", "KD Living Design living room concept with a cream sofa and oak built-ins", "ภาพแนวคิดห้องนั่งเล่น KD Living Design พร้อมโซฟาสีครีมและงานบิวท์อินไม้โอ๊ก"],
  about: ["/assets/material-study.jpg", "Fabric, wood and stone samples", "ตัวอย่างผ้า ไม้ และหิน"],
  products: ["/assets/films/showroom-cream-living.jpg", "Sofas and dining furniture", "โซฟาและเฟอร์นิเจอร์ห้องอาหาร"],
  projects: ["/assets/films/builtin-cover.jpg", "Built-in shelving and wall panels", "ชั้นวางและผนังบิวท์อิน"],
  contact: ["/assets/films/showroom-cream-living.jpg", "Cream sofas in the showroom", "โซฟาสีครีมในโชว์รูม"],
  delivery: ["/assets/films/showroom-cream-living.jpg", "Furniture in the showroom", "เฟอร์นิเจอร์ในโชว์รูม"],
};

const roomPages = {
  Living: {
    title: ["Sofas and living room furniture for Northern Thailand and Isan", "โซฟา โต๊ะกลาง และตู้ทีวีสำหรับภาคเหนือและอีสาน"],
    description: ["Compare living room furniture by width, upholstery and price. See QUANU sofas, armchairs, coffee tables and TV cabinets and ask about stock in Khon Kaen.", "เทียบขนาด วัสดุ และราคาโซฟา อาร์มแชร์ โต๊ะกลาง และตู้วางทีวี QUANU เลือกให้พอดีกับห้องนั่งเล่น แล้วสอบถามสต็อกในขอนแก่น"],
    image: ["/assets/products/senbei-sofa-hd.webp", "Cream bouclé sectional sofa", "โซฟาผ้าบูเคล่สีครีมพร้อมเบาะยาว"],
  },
  Dining: {
    title: ["Dining tables and chairs for Northern Thailand and Isan", "โต๊ะอาหารและเก้าอี้สำหรับภาคเหนือและอีสาน พร้อมราคา"],
    description: ["Compare QUANU dining tables and chair pairs. Check tabletop sizes, finishes and catalog prices before requesting a delivery quote for Northern Thailand or Isan.", "เลือกโต๊ะอาหารและเก้าอี้กินข้าว QUANU ดูขนาดหน้าโต๊ะ วัสดุ และราคาต่อคู่ของเก้าอี้แต่ละรุ่นก่อนสอบถามค่าจัดส่งไปภาคเหนือหรืออีสาน"],
    image: ["/assets/products/marquetry-dining-table-hd.webp", "Walnut veneer dining table", "โต๊ะอาหารหน้าโต๊ะวีเนียร์ไม้วอลนัท"],
  },
  Bedroom: {
    title: ["Beds and bedside furniture for Northern Thailand and Isan", "เตียงนอนและเฟอร์นิเจอร์ห้องนอนสำหรับภาคเหนือและอีสาน"],
    description: ["Browse QUANU beds, nightstands and vanity stools. Compare bed-frame dimensions, upholstery and catalog prices before checking stock in Khon Kaen.", "ดูเตียงนอน โต๊ะข้างเตียง และสตูลโต๊ะเครื่องแป้ง QUANU เทียบขนาดโครงเตียง วัสดุบุ และราคาในแคตตาล็อกก่อนเช็กสต็อกในขอนแก่น"],
    image: ["/assets/products/bauhaus-bed-hd.webp", "Bauhaus bed with black padded headboard", "เตียง Bauhaus หัวเตียงบุหนังสีดำ"],
  },
};

export function pageMetadata(lang, page, item, legacyLocale = false) {
  const product = page === "product" ? item : null;
  const room = page === "room" ? roomPages[item] : null;
  const title = product
    ? productSearchName(lang, product) + " · " + (product.variants?.length ? tr(lang, "Sizes and prices", "ขนาดและราคา") : product.sku)
    : room ? tr(lang, ...room.title) : pageSeo[page].seoTitle[lang];
  const description = product ? productSummary(lang, product)
    : room ? tr(lang, ...room.description) : pageSeo[page].seoDescription[lang];
  const params = product ? { id: product.id } : page === "room" ? { room: item } : {};
  const canonical = href(lang, page, params);
  const [image, altEn, altTh] = product
    ? [product.image, product.name, productSearchName("th", product)]
    : room?.image ?? pageImages[page];
  const cardImage = { url: absoluteUrl(image), alt: tr(lang, altEn, altTh) };
  const openGraphImage = page === "home"
    ? { ...cardImage, width: 1200, height: 630, type: "image/jpeg" }
    : cardImage;
  const index = siteIndexable && !(legacyLocale && lang === "th");
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: languageAlternates(page, params),
    },
    openGraph: {
      title: title + " · KD Living Design",
      description,
      url: absoluteUrl(canonical),
      siteName: "KD Living Design",
      locale: lang === "th" ? "th_TH" : "en_TH",
      alternateLocale: lang === "th" ? "en_TH" : "th_TH",
      type: "website",
      images: [openGraphImage],
    },
    twitter: { card: "summary_large_image", title: title + " · KD Living Design", description, images: [cardImage] },
    robots: { index, follow: true, googleBot: { index, follow: true, "max-image-preview": "large" } },
  };
}

function productSummary(lang, product) {
  if (product.variants?.length) {
    const prices = product.variants.map(option => tr(lang, option.label, option.labelTh) + " " + money(option.price)).join(tr(lang, ", ", " และ"));
    return tr(lang,
      `QUANU catalog prices by size. ${prices}. Compare dimensions and finishes, then check stock and delivery to Northern Thailand or Isan.`,
      `ราคาแคตตาล็อก QUANU แยกตามขนาด ${prices} ดูขนาดและสีไม้ แล้วเช็กสต็อกหรือค่าจัดส่งไปภาคเหนือหรืออีสาน`
    );
  }
  const price = money(product.price) + packPriceLabel(product, lang);
  const width = widthInCentimetres(product, lang);
  return tr(lang,
    `QUANU ${product.sku}. Catalog price ${price}. ${width}${product.packSize ? " per chair" : ""}. ${product.material}. Ask about delivery to Northern Thailand or Isan.`,
    `QUANU รุ่น ${product.sku} ราคาในแคตตาล็อก ${price} ${product.packSize ? "เก้าอี้แต่ละตัว" : ""}${width} ${product.materialTh} สอบถามค่าจัดส่งไปภาคเหนือหรืออีสาน`
  );
}

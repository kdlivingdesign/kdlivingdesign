import { href, money, tr } from "./site.js";
import { languageAlternates, siteIndexable } from "./seo.js";
import { productSearchName } from "./productNames.js";
import { packPriceLabel, widthInCentimetres } from "./products.js";

const pages = {
  home: {
    title: ["Khon Kaen furniture | Check delivery to the North and Isan", "เฟอร์นิเจอร์จากขอนแก่น เช็กค่าจัดส่งภาคเหนือและอีสาน"],
    description: [
      "Shop sofas, dining tables and beds from our Khon Kaen hub. Compare catalog prices online and ask about delivery to your district in northern or northeastern Thailand.",
      "เลือกโซฟา โต๊ะอาหาร และเตียงจากตัวเมืองขอนแก่น ดูรุ่น ขนาด และราคาออนไลน์ อยู่ภาคเหนือหรืออีสาน แจ้งอำเภอเพื่อสอบถามค่าจัดส่งได้",
    ],
    image: ["/assets/limestone-living.jpg", "Living room design in wood and stone", "แบบห้องนั่งเล่นโทนไม้และหิน"],
  },
  about: {
    title: ["Our Khon Kaen furniture hub and Bangkok head office", "ศูนย์กระจายเฟอร์นิเจอร์ขอนแก่นและสำนักงานใหญ่กรุงเทพฯ"],
    description: [
      "KD Home Design has its head office in Bangkok and furniture stock in Khon Kaen city. We plan to distribute from Khon Kaen to northern and northeastern Thailand.",
      "KD Home Design มีสำนักงานใหญ่ที่กรุงเทพฯ สินค้าอยู่ในตัวเมืองขอนแก่น และมีแผนกระจายสินค้าจากขอนแก่นไปภาคเหนือและภาคอีสาน",
    ],
    image: ["/assets/material-study.jpg", "Fabric, wood and stone samples", "ตัวอย่างผ้า ไม้ และหิน"],
  },
  products: {
    title: ["QUANU furniture catalog and prices in Khon Kaen", "แคตตาล็อกเฟอร์นิเจอร์ QUANU ขอนแก่น พร้อมขนาดและราคา"],
    description: [
      "Compare QUANU sofas, beds, dining tables and cabinets by model, material, size and price. Ask about stock in Khon Kaen city or delivery to your province.",
      "เทียบรุ่น วัสดุ ขนาด และราคาโซฟา เตียง โต๊ะอาหาร และตู้ QUANU ดูภาพสินค้า แล้วแจ้งรุ่นเพื่อเช็กสต็อกในตัวเมืองขอนแก่นหรือค่าจัดส่ง",
    ],
    image: ["/assets/films/showroom-cream-living.jpg", "Sofas and dining furniture", "โซฟาและเฟอร์นิเจอร์ห้องอาหาร"],
  },
  projects: {
    title: ["Room ideas and custom built-ins in Khon Kaen", "ตัวอย่างห้องและเฟอร์นิเจอร์บิวท์อินขอนแก่น"],
    description: [
      "See living rooms, dining rooms and bedrooms from the KD Home Design gallery. Choose a photo to discuss built-ins for your home in Khon Kaen province.",
      "ดูตัวอย่างห้องนั่งเล่น ห้องอาหาร ห้องนอน และงานบิวท์อิน เลือกรูปที่ชอบเพื่อปรึกษางานบิวท์อินสำหรับบ้านในจังหวัดขอนแก่น",
    ],
    image: ["/assets/films/builtin-cover.jpg", "Built-in shelving and wall panels", "ชั้นวางและผนังบิวท์อิน"],
  },
  contact: {
    title: ["Order furniture from Khon Kaen or contact us in Chum Phae", "ติดต่อสั่งเฟอร์นิเจอร์ขอนแก่นและแผนที่ชุมแพ"],
    description: [
      "Send a model number and delivery district by LINE or Facebook to check stock and request a quote. Find our phone numbers and the map for our Chum Phae contact address.",
      "แจ้งรหัสรุ่นและอำเภอปลายทางทาง LINE หรือ Facebook เพื่อเช็กสต็อกและขอราคา ดูเบอร์โทรและแผนที่ที่อยู่ติดต่อในอำเภอชุมแพ จังหวัดขอนแก่น",
    ],
    image: ["/assets/films/showroom-cream-living.jpg", "Cream sofas in the showroom", "โซฟาสีครีมในโชว์รูม"],
  },
  delivery: {
    title: ["Furniture delivery enquiries for northern and northeastern Thailand", "สอบถามค่าจัดส่งเฟอร์นิเจอร์จากขอนแก่นไปภาคเหนือและอีสาน"],
    description: [
      "Planning a furniture order from Khon Kaen? Send the model, quantity, district and province to check your delivery area and request a quote before ordering.",
      "ซื้อเฟอร์นิเจอร์จากขอนแก่น แจ้งรุ่น จำนวน อำเภอ และจังหวัดปลายทาง เพื่อเช็กพื้นที่จัดส่งและขอค่าจัดส่งไปภาคเหนือหรือภาคอีสานก่อนสั่งซื้อ",
    ],
    image: ["/assets/films/showroom-cream-living.jpg", "Furniture in the showroom", "เฟอร์นิเจอร์ในโชว์รูม"],
  },
};

const roomPages = {
  Living: {
    title: ["Sofas and living room furniture in Khon Kaen", "เฟอร์นิเจอร์ห้องนั่งเล่นขอนแก่น โซฟา โต๊ะกลาง และตู้ทีวี"],
    description: ["Compare living room furniture by width, upholstery and price. See QUANU sofas, armchairs, coffee tables and TV cabinets and ask about stock in Khon Kaen.", "เทียบขนาด วัสดุ และราคาโซฟา อาร์มแชร์ โต๊ะกลาง และตู้วางทีวี QUANU เลือกให้พอดีกับห้องนั่งเล่น แล้วสอบถามสต็อกในขอนแก่น"],
    image: ["/assets/products/senbei-sofa-hd.webp", "Cream bouclé sectional sofa", "โซฟาผ้าบูเคล่สีครีมพร้อมเบาะยาว"],
  },
  Dining: {
    title: ["Dining tables and chairs in Khon Kaen", "โต๊ะอาหารและเก้าอี้กินข้าวขอนแก่น พร้อมราคา"],
    description: ["Compare QUANU dining tables and chair pairs. Check tabletop sizes, finishes and catalog prices before requesting a delivery quote from Khon Kaen.", "เลือกโต๊ะอาหารและเก้าอี้กินข้าว QUANU ดูขนาดหน้าโต๊ะ วัสดุ และราคาต่อคู่ของเก้าอี้แต่ละรุ่นก่อนสอบถามค่าจัดส่งจากขอนแก่น"],
    image: ["/assets/products/marquetry-dining-table-hd.webp", "Walnut veneer dining table", "โต๊ะอาหารหน้าโต๊ะวีเนียร์ไม้วอลนัท"],
  },
  Bedroom: {
    title: ["Beds and bedside furniture in Khon Kaen", "เตียงนอน โต๊ะข้างเตียง และเฟอร์นิเจอร์ห้องนอนขอนแก่น"],
    description: ["Browse QUANU beds, nightstands and vanity stools. Compare bed-frame dimensions, upholstery and catalog prices before checking stock in Khon Kaen.", "ดูเตียงนอน โต๊ะข้างเตียง และสตูลโต๊ะเครื่องแป้ง QUANU เทียบขนาดโครงเตียง วัสดุบุ และราคาในแคตตาล็อกก่อนเช็กสต็อกในขอนแก่น"],
    image: ["/assets/products/bauhaus-bed-hd.webp", "Bauhaus bed with black padded headboard", "เตียง Bauhaus หัวเตียงบุหนังสีดำ"],
  },
};

export function pageMetadata(lang, page, item, legacyLocale = false) {
  const product = page === "product" ? item : null;
  const pageCopy = page === "room" ? roomPages[item] : pages[page];
  const title = product
    ? productSearchName(lang, product) + " · " + (product.variants?.length ? tr(lang, "Sizes and prices", "ขนาดและราคา") : product.sku)
    : tr(lang, ...pageCopy.title);
  const description = product ? productSummary(lang, product) : tr(lang, ...pageCopy.description);
  const params = product ? { id: product.id } : page === "room" ? { room: item } : {};
  const canonical = href(lang, page, params);
  const [image, altEn, altTh] = product
    ? [product.image, product.name, productSearchName("th", product)]
    : pageCopy.image;
  const index = siteIndexable && !(legacyLocale && lang === "th");
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: languageAlternates(page, params),
    },
    openGraph: {
      title: title + " · KD Home Design",
      description,
      url: canonical,
      siteName: "KD Home Design",
      locale: lang === "th" ? "th_TH" : "en_TH",
      alternateLocale: lang === "th" ? "en_TH" : "th_TH",
      type: "website",
      images: [{ url: image, alt: tr(lang, altEn, altTh) }],
    },
    twitter: { card: "summary_large_image", title: title + " · KD Home Design", description, images: [{ url: image, alt: tr(lang, altEn, altTh) }] },
    robots: { index, follow: true, googleBot: { index, follow: true, "max-image-preview": "large" } },
  };
}

function productSummary(lang, product) {
  if (product.variants?.length) {
    const prices = product.variants.map(option => tr(lang, option.label, option.labelTh) + " " + money(option.price)).join(tr(lang, ", ", " และ"));
    return tr(lang,
      `QUANU catalog prices by size. ${prices}. Compare dimensions and finishes, then check stock and delivery from Khon Kaen.`,
      `ราคาแคตตาล็อก QUANU แยกตามขนาด ${prices} ดูขนาดและสีไม้ แล้วเช็กสต็อกหรือค่าจัดส่งจากขอนแก่น`
    );
  }
  const price = money(product.price) + packPriceLabel(product, lang);
  const width = widthInCentimetres(product, lang);
  return tr(lang,
    `QUANU ${product.sku}. Catalog price ${price}. ${width}${product.packSize ? " per chair" : ""}. ${product.material}. Ask about delivery from Khon Kaen.`,
    `QUANU รุ่น ${product.sku} ราคาในแคตตาล็อก ${price} ${product.packSize ? "เก้าอี้แต่ละตัว" : ""}${width} ${product.materialTh} สอบถามค่าจัดส่งจากขอนแก่น`
  );
}

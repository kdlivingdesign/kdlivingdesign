import { products } from "../../src/lib/products.js";
import { productSearchName } from "../../src/lib/productNames.js";
import { studies } from "../../src/features/showroom/studies.js";
import { defaultChannels } from "../../src/features/contact/channels.js";
import { pageSeo } from "./page-seo.mjs";

const bi = (en, th) => ({ en, th });
const row = (id, data) => ({ id, data });
const page = (id, title, intro) => row(id, { title, intro, ...pageSeo[id] });
const slide = (id, file, en, th) =>
  row(id, { image: "/assets/" + file, alt: bi(en, th), enabled: true, interval: 3 });

export const seeds = {
  products: [...products]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((product) => row(product.id, { ...product, nameTh: productSearchName("th", product) })),
  projects: Object.entries(studies).map(([id, study]) =>
    row(id, {
      ...study,
      images: study.images.map((photo, index) => ({
        ...photo,
        photoNumber: photo.photoNumber ?? index + 1,
      })),
    }),
  ),
  slides: [
    slide(
      "courtyard-sofa",
      "banners/living-1920.webp",
      "Cream sectional sofa beside a sunlit courtyard",
      "โซฟาเข้ามุมสีครีมข้างสวนที่รับแสงแดด",
    ),
    slide(
      "walnut-dining",
      "banners/dining-1920.webp",
      "Walnut dining table and cream chairs beside a sunlit window",
      "โต๊ะอาหารไม้วอลนัทและเก้าอี้สีครีมข้างหน้าต่างรับแสง",
    ),
    slide(
      "walnut-media-wall",
      "banners/builtin-1920.webp",
      "Walnut TV wall with illuminated shelves and cream cabinet doors",
      "ผนังทีวีสีวอลนัทพร้อมชั้นโชว์ซ่อนไฟและตู้บานสีครีม",
    ),
    slide(
      "caramel-bedroom",
      "banners/bedroom-1920.webp",
      "Caramel leather bed with a double-cushion headboard in morning light",
      "เตียงหนังสีคาราเมลพร้อมหัวเตียงเบาะคู่ในห้องที่รับแสงเช้า",
    ),
    slide(
      "olive-reading-chair",
      "banners/reading-1920.webp",
      "Olive green armchair beside a wooden bookcase and sunlit blinds",
      "อาร์มแชร์สีเขียวมะกอกข้างชั้นหนังสือไม้และหน้าต่างบานเกล็ด",
    ),
  ],
  pages: [
    page(
      "home",
      bi("Furniture & built-ins in Khon Kaen", "เฟอร์นิเจอร์และบิวท์อิน ขอนแก่น"),
      bi(
        "Our furniture stock is in Khon Kaen city. To check delivery to northern Thailand or Isan, send the model and your postcode on LINE or Facebook.",
        "สินค้าอยู่ในตัวเมืองขอนแก่น หากต้องการจัดส่งไปภาคเหนือหรือภาคอีสาน แจ้งรุ่นและรหัสไปรษณีย์ทาง LINE หรือ Facebook เพื่อเช็กพื้นที่จัดส่ง",
      ),
    ),
    page(
      "about",
      bi("About KD Home Design", "เกี่ยวกับ KD Home Design"),
      bi(
        "We sell furniture through this website and our Facebook page. Our head office is in Bangkok. Khon Kaen city is our stock and distribution hub, with plans to expand delivery to northern and northeastern Thailand.",
        "เราขายเฟอร์นิเจอร์ผ่านเว็บไซต์และเพจ Facebook สำนักงานใหญ่อยู่ที่กรุงเทพฯ ส่วนสินค้าอยู่ในตัวเมืองขอนแก่น เราใช้ขอนแก่นเป็นศูนย์กระจายสินค้าและมีแผนขยายการจัดส่งไปภาคเหนือและภาคอีสาน",
      ),
    ),
    page("products", bi("Furniture", "เฟอร์นิเจอร์"), bi("", "")),
    page("projects", bi("Room ideas", "ไอเดียแต่งห้อง"), bi("Room visualizations based on our furniture and showroom photos.", "ภาพจำลองห้องจากภาพเฟอร์นิเจอร์และโชว์รูมของเรา")),
    page(
      "delivery",
      bi("Check furniture delivery to the North and Isan", "เช็กพื้นที่จัดส่งเฟอร์นิเจอร์ภาคเหนือและอีสาน"),
      bi(
        "Our furniture ships from Khon Kaen city. Send the model, quantity and destination postcode so we can confirm delivery availability, cost and timing for your address before you order.",
        "สินค้าของเราอยู่ในตัวเมืองขอนแก่น แจ้งรุ่นสินค้า จำนวน และรหัสไปรษณีย์ปลายทาง เพื่อให้เราตรวจสอบว่าจัดส่งถึงที่อยู่ของคุณได้หรือไม่ พร้อมเช็กค่าจัดส่งและวันส่งก่อนสั่งซื้อ",
      ),
    ),
    page(
      "contact",
      bi("Contact KD Home Design", "ติดต่อ KD Home Design"),
      bi(
        "Send the model and your postcode to check stock in Khon Kaen city, the current price and delivery to your address.",
        "แจ้งรุ่นและรหัสไปรษณีย์ เพื่อเช็กสต็อกในตัวเมืองขอนแก่น ราคาปัจจุบัน และค่าจัดส่งถึงบ้าน",
      ),
    ),
  ],
  settings: defaultChannels.map(({ id, ...data }) => row(id, data)),
};

export { validateContent } from "./content-validation.mjs";

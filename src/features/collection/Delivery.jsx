import Link from "@/components/StorefrontLink";

import { productImageProps } from "../../lib/productImages";
import { href, tr } from "../../lib/site";



export default function Delivery({ lang,copy,products }) {
  const table=products.find(p=>p.id==="combination-coffee-table");
  const t = (en, th) => tr(lang, en, th);
  const enquiry = href(lang, "contact", { topic: "delivery" }) + "#consultation";
  return <article className="delivery-guide">
    <header className="delivery-intro">
      <div>
        <h1>{copy.title[lang]}</h1>
        <p>{copy.intro[lang]}</p>
        <Link className="button" href={enquiry}>{t("Check delivery to my address", "เช็กการจัดส่งถึงบ้าน")}</Link>
      </div>
      {table && <Link className="delivery-example" href={href(lang, "product", { id: table.id })}>
        <img {...productImageProps(table, 0, "(max-width: 760px) 90vw, 38vw")} alt="" width={1536} height={1024} />
        <span>{t("View Combination Coffee Table sizes", "ดูขนาดโต๊ะกลาง Combination Coffee Table")}</span>
      </Link>}
    </header>
    <div className="delivery-questions">
      <section>
        <h2>{t("What should I send for a quote?", "ขอราคาและค่าจัดส่ง ต้องแจ้งอะไรบ้าง?")}</h2>
        <p>{t("Send the model code or product link, size, finish and quantity. Include your district, province and postcode. For a condo, mention the floor and whether there is a lift.",
          "ส่งรหัสรุ่นหรือลิงก์สินค้า พร้อมขนาด สี และจำนวน แจ้งอำเภอ จังหวัด และรหัสไปรษณีย์ ถ้าเป็นคอนโด ให้บอกชั้นและว่ามีลิฟต์หรือไม่")}</p>
        <p>{t("For example, “I’d like one 46 cm Combination Coffee Table, model 803395H-2. Can you check stock and delivery to Mueang Chiang Mai, 50000?”",
          "ตัวอย่างข้อความ “สนใจโต๊ะกลางรุ่น 803395H-2 ขนาด 46 ซม. จำนวน 1 ตัว ขอเช็กสต็อกและค่าจัดส่งไปอำเภอเมืองเชียงใหม่ 50000 ค่ะ”")}</p>
      </section>
      <section>
        <h2>{t("What should I confirm before ordering?", "ก่อนสั่งซื้อควรเช็กอะไร?")}</h2>
        <p>{t("Use the catalog price to compare models. Ask for the current price, available finish, delivery charge and earliest delivery date for your address. If you need assembly or delivery upstairs, ask whether it is available and how much it costs.",
          "ใช้ราคาในแคตตาล็อกเทียบแต่ละรุ่น แล้วสอบถามราคาปัจจุบัน สีที่มี ค่าจัดส่ง และวันที่ส่งถึงที่อยู่ของคุณได้ หากต้องการประกอบหรือยกขึ้นชั้น ให้เช็กบริการและค่าใช้จ่ายก่อนยืนยัน")}</p>
        <Link className="text-link" href={href(lang, "products")}>{t("Compare models and catalog prices", "เทียบรุ่นและราคาในแคตตาล็อก")}</Link>
      </section>
      <section>
        <h2>{t("Where do you offer custom built-ins?", "รับงานบิวท์อินที่ไหน?")}</h2>
        <p>{t("We take on custom built-in projects in northern Thailand and Isan. Send your district and province, room measurements and a photo to discuss your project.",
          "เรารับทำบิวท์อินในภาคเหนือและภาคอีสาน แจ้งอำเภอและจังหวัด พร้อมส่งขนาดพื้นที่และรูปห้องมาปรึกษาได้")}</p>
        <Link className="text-link" href={href(lang, "projects", { study: "builtin" })}>{t("See built-in examples", "ดูตัวอย่างงานบิวท์อิน")}</Link>
      </section>
    </div>
  </article>;
}

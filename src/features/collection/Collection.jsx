import Link from "@/components/StorefrontLink";
import Icon from "../../components/Icon";
import { rooms } from "../../lib/products";
import { productImageProps } from "../../lib/productImages";
import { asset, href, tr } from "../../lib/site";
import ProductCard from "./ProductCard";

const roomIntros = {
  Living: [
    "Compare sofa widths, armchairs, coffee tables and TV cabinets. Check the dimensions against your seating area before choosing a model.",
    "เทียบขนาดโซฟา อาร์มแชร์ โต๊ะกลาง และตู้วางทีวี วัดพื้นที่นั่งเล่นและระยะทางเดินก่อนเลือกรุ่น",
  ],
  Dining: [
    "Compare dining table sizes and chair materials. Check whether the catalog price is for a table, one chair or a pair before ordering.",
    "เทียบขนาดโต๊ะอาหารและวัสดุเก้าอี้ ก่อนสั่งซื้อให้ดูว่าราคาเป็นราคาโต๊ะ เก้าอี้หนึ่งตัว หรือเก้าอี้หนึ่งคู่",
  ],
  Bedroom: [
    "Compare beds, headboards and bedside cabinets. Use the outer frame dimensions to check the space beside your bed.",
    "เทียบขนาดเตียง รูปแบบหัวเตียง และตู้ข้างเตียง ใช้ขนาดกรอบเตียงวัดพื้นที่จริงและเผื่อทางเดินข้างเตียง",
  ],
};

export default function Collection({ lang, roomKey, products, copy }) {
  const orderedProducts = [...products].sort((a,b)=>a.displayOrder-b.displayOrder);
  const diningTable=products.find(p=>p.id==="old-money-dining-table");
  const room = roomKey || "all";
  const selection = orderedProducts.filter(product => room === "all" || product.category === room);
  const t = (en, th) => tr(lang, en, th);

  return (
    <>
      {roomKey ? <div className="room-collection-breadcrumb">
        <Link className="text-link" href={href(lang, "products")}>{t("All furniture", "เฟอร์นิเจอร์ทั้งหมด")}</Link>
      </div> : <section className="catalog-edit" aria-labelledby="collection-title">
        <div className="edit-intro">
          <p className="edit-byline"><Icon name="book" size={17} /> QUANU <i aria-hidden="true" /> 2026</p>
          <h1 id="collection-title">{copy.title[lang]}</h1>{copy.intro[lang] && <p>{copy.intro[lang]}</p>}
          <a className="edit-catalog" href={asset("products/quanu-catalog.pdf")} target="_blank" rel="noopener">
            <Icon name="book" size={17} /> {t("Full catalog (PDF, 17 MB)", "แคตตาล็อกฉบับเต็ม (PDF, 17 MB)")}
          </a>
        </div>
        {diningTable && <><Link className="edit-dining" href={href(lang, "product", { id: diningTable.id })}
          aria-label={t("Dining table — view " + diningTable.name, "โต๊ะอาหาร — ดู " + diningTable.name)}>
          <img {...productImageProps(diningTable, 0, "(max-width: 600px) 2.25rem, (max-width: 760px) 48vw, 39vw")}
            alt="" width={648} height={577} />
          <span><Icon name="dining" size={17} /> {t("Dining table", "โต๊ะอาหาร")}</span>
        </Link>
        <Link className="edit-wood" href={href(lang, "product", { id: diningTable.id, view: 2 })}
          aria-label={t("Walnut pattern — view tabletop photo", "ลายไม้วอลนัท — ดูภาพหน้าโต๊ะ")}>
          <span className="wood-image"><img {...productImageProps(diningTable, Math.min(1,diningTable.gallery.length-1), "(max-width: 600px) 2rem, (max-width: 760px) 1.25rem, 11.5rem")}
            alt="" width={230} height={178} /></span>
          <span className="edit-swatch"><Icon name="wood" size={17} /> {t("Walnut pattern", "ลายไม้วอลนัท")}</span>
        </Link>
      </>}
      </section>}
      <section className="catalog-list" aria-label={t("Product list", "รายการสินค้า")}>
        {roomKey && <header className="room-collection-intro">
          <h1 id="collection-title">{t(rooms[room].en + " furniture", "เฟอร์นิเจอร์" + rooms[room].th)}</h1>
          <p>{t(...roomIntros[room])}</p>
        </header>}
        <div className="room-filters">
          <nav className="filter-tabs" aria-label={t("Filter by room", "เลือกตามห้อง")}>
            {Object.entries(rooms).map(([key, details]) => (
              <Link key={key} href={key === "all" ? href(lang, "products") : href(lang, "room", { room: key })}
                data-room={key} className={key === room ? "active" : undefined}
                aria-current={key === room ? "page" : undefined}>
                <Icon name={details.icon} size={19} /><span>{details[lang]}</span>
              </Link>
            ))}
          </nav>
          <span className="catalog-count" role="status">
            {t(`${selection.length} ${selection.length === 1 ? "item" : "items"}`, `${selection.length} รายการ`)}
          </span>
        </div>
        <div className="product-grid catalog-grid">
          {selection.map(product => <ProductCard key={product.id} lang={lang} product={product} heading="h2" />)}
        </div>
        <Link className="text-link delivery-detail-link" href={href(lang, "delivery")}>
          {t("Check delivery to the North and Isan", "เช็กการจัดส่งไปภาคเหนือและภาคอีสาน")}
        </Link>
      </section>
    </>
  );
}

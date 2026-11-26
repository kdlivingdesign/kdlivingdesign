import Link from "@/components/StorefrontLink";
import { href, tr } from "@/lib/site";

export default function MissingPage({ lang }) {
  return <section className="missing-piece" aria-labelledby="missing-title">
    <p className="missing-code">404</p>
    <h1 id="missing-title">{tr(lang, "Page not found", "ไม่พบหน้านี้")}</h1>
    <p>{tr(lang, "This link may have changed. Browse the catalog to find your furniture.",
      "ลิงก์นี้อาจมีการเปลี่ยนแปลง เลือกดูสินค้าในแคตตาล็อกเพื่อค้นหาเฟอร์นิเจอร์ที่ต้องการ")}</p>
    <div className="missing-actions">
      <Link className="button" href={href(lang, "products")}>{tr(lang, "Browse furniture", "ดูเฟอร์นิเจอร์")}</Link>
      <Link className="text-link" href={href(lang, "home")}>{tr(lang, "Back to home", "กลับหน้าแรก")}</Link>
    </div>
  </section>;
}

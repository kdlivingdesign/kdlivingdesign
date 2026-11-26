import Link from "@/components/StorefrontLink";
import Icon from "../../components/Icon";
import { asset, href, tr } from "../../lib/site";
import FilmPlayer from "./FilmPlayer";

export default function About({ lang,copy }) {
  const t = (en, th) => tr(lang, en, th);
  const visit = href(lang, "contact", { topic: "visit" }) + "#consultation";
  const materials = [
    ["fabric", t("Bouclé", "ผ้าบูเคล่")],
    ["wood", t("Walnut", "ไม้วอลนัท")],
    ["layers", t("Stone", "หิน")],
  ];
  const services = [
    ["sofa", href(lang, "products"), t("Browse furniture", "ดูเฟอร์นิเจอร์")],
    ["cabinet", href(lang, "projects", { study: "builtin" }), t("See built-in examples", "ดูตัวอย่างงานบิวท์อิน")],
    ["pin", href(lang, "delivery"), t("Furniture delivery", "การจัดส่งเฟอร์นิเจอร์")],
  ];

  return (
    <>
      <section className="atelier-intro">
        <div className="atelier-copy">
          <h1>{copy.title[lang]}</h1>
          <p className="lead">{copy.intro[lang]}</p>
          <Link className="button outline atelier-visit" href={visit}><Icon name="message" size={17}/>{t("Arrange a showroom visit", "นัดหมายชมโชว์รูม")}</Link>
          <ul className="atelier-materials" aria-label={t("Materials shown", "วัสดุในภาพ")}>
            {materials.map(([symbol, name]) => (
              <li key={symbol}><Icon name={symbol} size={23} /><span>{name}</span></li>
            ))}
          </ul>
        </div>
        <div className="atelier-plates">
          <figure className="atelier-main">
            <img src={asset("material-study.jpg")} decoding="async" alt={t(
              "Bouclé fabric, walnut, brass and pale stone",
              "ผ้าบูเคล่ ไม้วอลนัท ทองเหลือง และหินสีอ่อน"
            )} />
            <figcaption>{t("Material concept", "ภาพจำลองวัสดุ")}</figcaption>
          </figure>
          <figure className="atelier-secondary">
            <img src={asset("showroom-consultation.jpg")} decoding="async" alt={t(
              "People looking at samples around a showroom table",
              "คนกำลังดูตัวอย่างวัสดุที่โต๊ะในโชว์รูม"
            )} />
            <figcaption>{t("At the showroom", "ที่โชว์รูม")}</figcaption>
          </figure>
        </div>
      </section>
      <nav className="atelier-services" aria-label={t("Our services", "บริการของเรา")}>
        {services.map(([symbol, url, label]) => (
          <Link key={symbol} href={url}><Icon name={symbol} size={30} /><span>{label}</span></Link>
        ))}
      </nav>
      <section className="atelier-film" aria-labelledby="atelier-film-title">
        <div className="atelier-film-heading">
          <h2 id="atelier-film-title">{lang === "th" ? "วิดีโอพาชมโชว์รูม" : <>Showroom <em>video</em></>}</h2>
        </div>
        <div className="atelier-film-detail">
          <p className="lead">{t(
            "See sofas, dining tables and cabinets on display. Bring a room photo or floor plan when you visit to discuss sizes and materials.",
            "ดูโซฟา โต๊ะอาหาร และตู้ในโชว์รูม นำรูปห้องหรือแปลนบ้านมาคุยเรื่องขนาดและวัสดุได้"
          )}</p>
        </div>
        <FilmPlayer lang={lang} className="atelier-film-player" file="furniture-film.mp4"
          poster="furniture-cover.jpg" label={t("Showroom furniture video", "วิดีโอเฟอร์นิเจอร์ในโชว์รูม")} />
      </section>
    </>
  );
}

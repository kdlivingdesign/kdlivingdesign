import Link from "@/components/StorefrontLink";
import Icon from "../../components/Icon";
import { asset, href, tr } from "../../lib/site";
import { showroomCompany, showroomTaxId } from "../../lib/showroomContact";
import { contactChannels, consultationLink } from "./channels";
import { Consultation, LineContact } from "./Enquiry";
import styles from "./contact.module.css";

export default function Contact({ lang, copy, channels, products, studies }) {
  const t = (en, th) => tr(lang, en, th);
  const options = contactChannels(lang, channels);
  const maps = options.filter(item => item.type === "map");
  const form = consultationLink(lang, options).draft;
  const methods = options.filter(item => item.type !== "map" && !consultationLink(lang, [item]).draft);
  const mapOnly = !form && !methods.length && maps.length > 0;

  return <>
    <section className="invitation-hero">
      <figure className="invitation-photo">
        <img src={asset("films/showroom-cream-living.jpg")} fetchPriority="high"
          alt={t("Cream sofas and dining furniture in the showroom", "โซฟาสีครีมและโต๊ะอาหารในโชว์รูม")} />
      </figure>
      <div className="invitation-note">
        <h1>{copy?.title?.[lang] || t("Contact KD Living Design", "ติดต่อ KD Living Design")}</h1>
        {copy?.intro?.[lang] && <p className="lead">{copy.intro[lang]}</p>}
        <div className={styles.heroActions}>
          {options.length > 0 && <a className="button" href={mapOnly ? "#contact-map" : "#consultation"}><Icon name={mapOnly ? "pin" : "message"} size={18} />{form ? t("Ask the showroom", "สอบถามโชว์รูม") : t("Contact options", "ดูช่องทางติดต่อ")}</a>}
          <Link className="text-link" href={href(lang, "delivery")}>{t("Check delivery details", "ดูรายละเอียดการจัดส่ง")}</Link>
        </div>
      </div>
    </section>
    {(methods.length > 0 || (!form && !mapOnly)) && <section id={form ? "contact-methods" : "consultation"} className={styles.methods} aria-label={t("Contact options", "ช่องทางติดต่อ")}>
      {methods.map(item => item.type === "line" ? <LineContact key={item.id} lang={lang} item={item} anchor={item.id === options.find(channel => channel.type === "line")?.id}/>
        : <a className={styles.method} href={item.url} key={item.id}>
          <span className={styles.methodTitle}><Icon name={item.icon} size={24}/><strong>{item.label}</strong></span>
          {item.detail && <small className={styles.methodDetail}>{item.detail}</small>}
        </a>)}
      {!options.length && <p>{t("Contact details are being updated.", "กำลังอัปเดตช่องทางติดต่อ")}</p>}
    </section>}
    <section className="invitation-visit">
      <video controls playsInline preload="none" poster={asset("films/showroom-cover.jpg")} aria-label={t("KD Living Design showroom video", "วิดีโอโชว์รูม KD Living Design")}>
        <source src={asset("films/showroom-film.mp4")} type="video/mp4" />
        <a href={asset("films/showroom-film.mp4")}>{t("Watch the showroom video", "ดูวิดีโอโชว์รูม")}</a>
      </video>
      <div>
        {maps.map((item, index) => <div key={item.id} id={index === 0 ? "contact-map" : undefined}>
          <h2>{item.label}</h2>
          {item.detail && <address className="showroom-address">{item.detail}</address>}
          <p>{t("Confirm the meeting place before visiting.", "นัดเวลาและยืนยันสถานที่ก่อนเดินทาง")}</p>
          <a className="button outline" href={item.url}><Icon name="pin" size={18}/>{t("Open map", "เปิดแผนที่")}</a>
        </div>)}
        <div className="visit-links">
          <a className="invitation-poster" href={asset("kdlivingdesign-poster.jpg")} target="_blank" rel="noopener"><Icon name="book" size={17} />{t("View showroom poster", "ดูโปสเตอร์โชว์รูม")}</a>
        </div>
        <div className="company-contact">
          <h3>{showroomCompany[lang]}</h3>
          <p>{t("Head office in Bangkok", "สำนักงานใหญ่ กรุงเทพฯ")}</p>
          <p>{t("Tax ID", "เลขประจำตัวผู้เสียภาษี")} {showroomTaxId}</p>
        </div>
      </div>
    </section>
    {form && <Consultation lang={lang} contacts={options} products={products} studies={studies}/>}
  </>;
}

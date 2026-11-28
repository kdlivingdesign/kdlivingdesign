import Link from "@/components/StorefrontLink";
import Icon from "../../components/Icon";
import { asset, href, tr } from "../../lib/site";
import HeroSlides from "./HeroSlides";
import {
  directionsUrl, facebookPageName, facebookPageUrl, facebookSearchUrl, showroomCompany, showroomMapEmbed,
} from "../../lib/showroomContact";
import ProductCard from "../collection/ProductCard";
import { contactChannels, consultationLink, enquiryEmail } from "../contact/channels";
import FacebookTimeline from "./FacebookTimeline";
import MaterialStudy from "./MaterialStudy";

const rooms = [
  ["sofa","Living","ห้องนั่งเล่น","room",{room:"Living"}],
  ["dining","Dining","ห้องอาหาร","room",{room:"Dining"}],
  ["bed","Bedroom","ห้องนอน","room",{room:"Bedroom"}],
  ["cabinet","Built-ins","งานบิวท์อิน","projects",{study:"builtin"}],
];
const selectedPieces = ["creamy-senbei-sofa","old-money-dining-table","lamb-wool-single-chair"];
const showroomImage = asset("previews/films/builtin-tv-wall-restored-home");
const showroomSrcSet = [384, 768, 1280].map(width => `${showroomImage}-${width}.webp ${width}w`).join(", ");

export default function Home({ lang,copy,products,slides,channels }) {
  const social=channels.find(c=>c.type==="facebook"&&c.enabled);
  const map=channels.find(c=>c.type==="map"&&c.enabled);
  const isShowroomMap = map?.url === directionsUrl;
  const contacts = contactChannels(lang, channels);
  const hasEmailEnquiry = consultationLink(lang, contacts).draft && enquiryEmail(contacts);
  const t = (en, th) => tr(lang, en, th);
  return <>
    <HeroSlides lang={lang} slides={slides.filter(s=>s.enabled)}/>
    <MaterialStudy lang={lang} copy={copy}/>
    <nav className="room-ribbon" aria-label={t("Browse by room","เลือกตามห้อง")}>
      {rooms.map(([name,en,th,route,params]) => <Link key={name} href={href(lang,route,params)}><Icon name={name} size={25}/><span>{t(en,th)}</span></Link>)}
    </nav>
    <section className="featured-collection section-wrap"><div className="collection-head">
      <h2>{lang === "th" ? "เฟอร์นิเจอร์แนะนำ" : <>Featured <em>furniture</em></>}</h2>
      <Link className="text-link" href={href(lang,"products")}>{t("View all furniture","ดูสินค้าทั้งหมด")}</Link>
    </div><div className="product-grid selected-pieces">{products.filter(p=>selectedPieces.includes(p.id)).map(product => <ProductCard key={product.id} lang={lang} product={product}/>)}</div></section>
    <section className="home-showroom" aria-labelledby="home-showroom-title">
      <Link className="showroom-frame" href={href(lang,"projects",{study:"builtin"})} aria-label={t("See built-in examples","ดูตัวอย่างงานบิวท์อิน")}>
        <img loading="lazy" decoding="async" width="1280" height="720"
          src={showroomImage + "-768.webp"} srcSet={showroomSrcSet}
          sizes="auto, (max-width: 760px) calc(100vw - 2.75rem), 46vw"
          alt={t("Walnut-tone shelves, hidden lights and stone-look wall panels","ชั้นวางสีวอลนัทพร้อมไฟซ่อนและผนังลายหิน")} />
      </Link>
      <div className="showroom-copy">
        <h2 id="home-showroom-title">{lang === "th" ? "ห้องตัวอย่างในโชว์รูม" : <>Rooms in our <em>showroom</em></>}</h2>
        <p className="lead">{t("See how sofas, TV walls and cabinets fit together. For built-ins in northern Thailand and Isan, send us a room photo and rough measurements.","ดูตัวอย่างการจัดวางโซฟา ผนังทีวี และตู้ ถ้าสนใจทำบิวท์อินในภาคเหนือหรือภาคอีสาน ส่งรูปห้องและขนาดคร่าว ๆ มาคุยได้")}</p>
        <div className="showroom-actions">
          <Link className="button outline" href={href(lang,"projects")}><Icon name="projects" size={17}/><span>{t("View room photos","ดูรูปห้องตัวอย่าง")}</span></Link>
          <Link className="text-link" href={href(lang,"contact",{topic:"visit"})+"#consultation"}>{t("Arrange a visit","นัดชมโชว์รูม")}</Link>
        </div>
      </div>
    </section>
    <section className="home-find-us section-wrap" aria-label={t("Facebook and contact address", "Facebook และที่อยู่ติดต่อ")}>
      <div className="find-us-grid">
        {social && <article className="find-us-card find-us-social">
          <div className="find-us-info">
            <h2 lang="en"><a href={social.url} target="_blank" rel="noopener noreferrer">
              <Icon name="facebook" size={36} />
              <span className="find-us-page-name"><small>Facebook</small>{social.detail[lang]}</span>
            </a></h2>
          </div>
          {facebookPageUrl
            ? <FacebookTimeline pageUrl={social.url} lang={lang} title={t("Facebook posts from " + facebookPageName, "โพสต์ Facebook ของ " + facebookPageName)} />
            : <img className="find-us-media find-us-cover" src={asset("previews/room-dining-768.webp")}
                srcSet={asset("previews/room-dining-384.webp") + " 384w, " + asset("previews/room-dining-768.webp") + " 768w"}
                sizes="(max-width: 760px) 90vw, 38vw" width={768} height={576} loading="lazy" decoding="async"
                alt={t("Dining tables in the showroom", "มุมโต๊ะอาหารในโชว์รูม")} />}
        </article>}
        {map && <div className="find-us-card">
          <div className="find-us-info">
            <h2>{isShowroomMap ? showroomCompany[lang] : map.label[lang]}</h2>
            <address>{map.detail[lang]}</address>
            <a className="text-link" href={map.url} target="_blank" rel="noopener noreferrer">
              <Icon name="pin" size={22} /><span>{isShowroomMap ? t("Open in Google Maps", "เปิดใน Google Maps") : t("Open map", "เปิดแผนที่")}</span>
            </a>
          </div>
          {isShowroomMap && <iframe className="find-us-media find-us-map"
            title={t("Map of our Chum Phae contact address", "แผนที่ที่อยู่ติดต่อในอำเภอชุมแพ")}
            src={showroomMapEmbed(lang)} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
        </div>}
      </div>
    </section>
    <section className="home-planning section-wrap" aria-labelledby="planning-title">
      <div><h2 id="planning-title">{t("Before you order", "ก่อนสั่งซื้อ")}</h2>
        <p className="lead">{t("Looking for delivery to northern or northeastern Thailand? Send the model and your postcode so we can check the route, cost and estimated arrival date.","สนใจให้ส่งเฟอร์นิเจอร์ไปภาคเหนือหรือภาคอีสาน แจ้งรุ่นและรหัสไปรษณีย์เพื่อเช็กพื้นที่จัดส่ง ค่าขนส่ง และวันที่คาดว่าจะได้รับสินค้า")}</p>
        <Link className="text-link" href={href(lang, "contact", {topic:"delivery"}) + "#consultation"}>{t("Ask about price and delivery","สอบถามราคาและการจัดส่ง")}</Link>
      </div>
      <div className="planning-questions">
        <details><summary>{t("Where do you deliver furniture?", "จัดส่งเฟอร์นิเจอร์ไปที่ไหนบ้าง?")}</summary>
          <p>{t("We deliver furniture from our stock in Khon Kaen city to northern Thailand and Isan (the Northeast). Send your postcode so we can confirm the route and delivery fee.", "เราจัดส่งเฟอร์นิเจอร์จากสต็อกในตัวเมืองขอนแก่นไปภาคเหนือและภาคอีสาน แจ้งรหัสไปรษณีย์ปลายทางเพื่อเช็กเส้นทางและค่าจัดส่งได้")}</p>
          <Link className="text-link" href={href(lang, "delivery")}>{t("Delivery to the North and Isan", "การจัดส่งไปภาคเหนือและภาคอีสาน")}</Link>
        </details>
        <details><summary>{t("Where do you take on built-in projects?", "รับทำบิวท์อินที่ไหนบ้าง?")}</summary>
          <p>{t("We take on built-in projects in northern Thailand and Isan. Send us your district, province and room measurements.", "เรารับทำบิวท์อินในภาคเหนือและภาคอีสาน แจ้งอำเภอ จังหวัด และขนาดห้องเพื่อปรึกษางานได้")}</p>
        </details>
        <details><summary>{t("How do I check a price?", "เช็กราคาสินค้าได้อย่างไร?")}</summary>
          <p>{hasEmailEnquiry
            ? t("Each product page shows the catalog price. Choose “Ask about price and stock” to open the enquiry form with your model selected. To email the showroom, choose “Open email draft” and review your message before sending.",
              "หน้าสินค้าแสดงราคาในแคตตาล็อก กด “สอบถามราคาและสต็อก” เพื่อเปิดแบบฟอร์มพร้อมรุ่นที่เลือก หากต้องการส่งอีเมล ให้กด “เปิดอีเมลฉบับร่าง” แล้วตรวจข้อความก่อนส่ง")
            : t("Each product page shows the catalog price. Choose “Ask about price and stock” to contact the showroom for the current price.",
              "หน้าสินค้าแสดงราคาในแคตตาล็อก กด “สอบถามราคาและสต็อก” เพื่อติดต่อโชว์รูมและเช็กราคาปัจจุบัน")}</p>
        </details>
        <details><summary>{t("What should I bring to the showroom?", "ไปโชว์รูมควรเตรียมอะไรบ้าง?")}</summary>
          <p>{t("Bring a room photo, measurements or a floor plan. Tell us your budget and the style you like. Call ahead to arrange a visit.","เตรียมรูปห้อง ขนาดห้อง หรือแปลนบ้าน บอกงบและแบบที่ชอบ โทรนัดก่อนเข้าชม")}</p>
        </details>
      </div>
    </section>
  </>;
}

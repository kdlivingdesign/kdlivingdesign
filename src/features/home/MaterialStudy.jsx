"use client";

import Link from "@/components/StorefrontLink";
import { useRef, useState } from "react";
import { asset, href, tr } from "../../lib/site";
import Icon from "../../components/Icon";

const roomPreviewWidths = [384, 640, 768, 1080, 1280];
const roomSrcSet = [
  ...roomPreviewWidths.map(width => `${asset("previews/limestone-living-" + width + ".webp")} ${width}w`),
  `${asset("limestone-living.jpg")} 1672w`,
].join(", ");

const finishes = [
  { name: ["Room","ภาพห้อง"], file: "limestone-living.jpg", description: ["Living room concept with pale oak and limestone","ภาพจำลองห้องนั่งเล่นตกแต่งด้วยไม้โอ๊กและหินปูนสีอ่อน"] },
  { name: ["Oak","ไม้โอ๊ก"], file: "oak-study.webp", description: ["Pale oak cabinet with narrow vertical grooves","หน้าบานไม้โอ๊กสีอ่อนเซาะร่องแนวตั้ง"] },
  { name: ["Bouclé","ผ้าบูเคล่"], file: "boucle-study.webp", description: ["Cream bouclé sofa fabric","ผ้าบูเคล่สีครีมหุ้มโซฟา"] },
  { name: ["Stone","หิน"], file: "stone-study.webp", description: ["Pale stone grain on the coffee table edge","ลายหินสีอ่อนที่ขอบโต๊ะกลาง"] },
];

export default function MaterialStudy({ lang,copy }) {
  const [frames, setFrames] = useState([{ id: 0, index: 0 }]);
  const [pending, setPending] = useState(null);
  const [failed, setFailed] = useState(false);
  const latestRequest = useRef(0);
  const displayed = frames.at(-1);
  const selected = pending?.index ?? displayed.index;
  const finish = finishes[displayed.index];
  const t = (en, th) => tr(lang, en, th);

  function select(index) {
    if (pending?.index === index) return;
    const id = ++latestRequest.current;
    setFailed(false);
    setPending(index === displayed.index ? null : { id, index });
  }

  function loadFailed(frame) {
    if (frame.id !== latestRequest.current) return;
    setFailed(true);
    setPending(null);
  }

  async function reveal(image, frame) {
    try {
      await image.decode?.();
    } catch {
      loadFailed(frame);
      return;
    }
    if (frame.id !== latestRequest.current) return;
    setFrames(current => [...current, frame]);
    setPending(null);
  }

  function finishFade(id) {
    setFrames(current => {
      const position = current.findIndex(frame => frame.id === id);
      // Keep the opaque image under any newer fade, including during rapid taps.
      return position > 0 ? current.slice(position) : current;
    });
  }

  return <section className="folio">
    <div className="folio-copy">
      <h1>{copy.title[lang]}</h1>
      <p className="lead">{copy.intro[lang]}</p>
      <div className="folio-actions">
        <Link href={href(lang, "products")} className="button folio-cta"><Icon name="grid" size={16}/><span>{t("Browse furniture","ดูเฟอร์นิเจอร์")}</span></Link>
        <Link href={href(lang, "contact", { topic: "built-in" }) + "#consultation"} className="button outline folio-cta"><Icon name="message" size={16}/><span>{t("Discuss built-ins","ปรึกษางานบิวท์อิน")}</span></Link>
      </div>
    </div>
    <figure className="folio-image">
      <div id="finish-view" aria-busy={Boolean(pending)}>
        {(pending ? [...frames, pending] : frames).map(frame => {
          const item = finishes[frame.index];
          const loading = frame.id === pending?.id;
          const active = frame.id === displayed.id;
          return <img key={frame.id} id={active ? "finish-image" : undefined}
            className={loading ? "finish-waiting" : frame.id ? "finish-reveal" : undefined}
            srcSet={frame.index === 0 ? roomSrcSet : undefined}
            sizes={frame.index === 0 ? "(max-width: 760px) calc(100vw - 3.1875rem), max(38.4rem, 58vw)" : undefined}
            src={asset(item.file)} width="1672" height="941" fetchPriority={frame.id === 0 ? "high" : "auto"}
            alt={active ? t(...item.description) : ""} aria-hidden={active ? undefined : true}
            onLoad={loading ? event => reveal(event.currentTarget, frame) : undefined}
            onError={loading ? () => loadFailed(frame) : undefined}
            onAnimationEnd={() => finishFade(frame.id)} />;
        })}
      </div>
      <figcaption><Icon name="swatch" size={14}/><span aria-live="polite" aria-atomic="true">
        {failed ? t("Image unavailable. Try again.", "โหลดรูปไม่ได้ ลองอีกครั้ง")
          : displayed.index ? t(...finish.name) : t("Living room concept","ภาพจำลองห้องนั่งเล่น")}
      </span></figcaption>
    </figure>
    <div className="finish-library"><span className="finish-label" id="finish-label">{t("View materials","ดูวัสดุ")}</span>
      <div className="finish-options" role="group" aria-labelledby="finish-label">
        {finishes.map((item,i) => <button key={item.file} type="button" className="finish-option" aria-pressed={selected === i} aria-controls="finish-view" onClick={() => select(i)}>
          <span className={`finish-disc finish-${i}`}>{i === 0 && <Icon name="projects" size={19}/>}</span>{t(...item.name)}
        </button>)}
      </div>
    </div>
  </section>;
}

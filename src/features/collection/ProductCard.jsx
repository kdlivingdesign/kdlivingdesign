import Link from "@/components/StorefrontLink";
import { productImageProps } from "../../lib/productImages";
import { getStartingVariant, packPriceLabel, widthInCentimetres } from "../../lib/products";
import { href, money, tr } from "../../lib/site";

export default function ProductCard({ lang, product, heading: Heading = "h3" }) {
  const startingVariant = getStartingVariant(product);
  const destination = href(lang, "product", { id: product.id, ...(startingVariant && { variant: startingVariant.sku }) });

  return (
    <Link className="product-card" href={destination}>
      <div className="card-photo">
        <img {...productImageProps(product, 0, "auto, (max-width: 760px) calc((100vw - 3.5rem) / 2), 31vw")}
          alt="" loading="lazy" decoding="async" />
      </div>
      <div className="card-info">
        <Heading className="card-title" lang="en">
          {lang === "th" && <span className="product-type" lang="th">{product.typeTh} </span>}
          {product.shortName}
        </Heading>
        <div className="card-facts">
          <span className="card-price">
            {startingVariant && tr(lang, "From ", "เริ่มที่ ")}{money(startingVariant?.price ?? product.price)}{packPriceLabel(product, lang)}
          </span>
          <span className="card-width">{widthInCentimetres(startingVariant || product, lang)}</span>
        </div>
      </div>
    </Link>
  );
}

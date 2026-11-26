import { packPriceLabel, products as initialProducts } from "../../lib/products.js";
import { href, money, tr } from "../../lib/site.js";
import { answerQuestion } from "./answers.js";

export function answerTurn(lang, entry, { products = initialProducts, contacts, studyIds, builtInPhotos } = {}) {
  const reply = answerQuestion({ lang, text: entry.question, context: entry.before, products, contacts, studyIds, builtInPhotos });
  const cards = (reply.cards || []).flatMap(card => {
    const product = products.find(item => item.id === card.productId);
    if (!product) return [];
    const variant = product.variants?.find(item => item.sku === card.variant);
    return [{
      name: product.shortName,
      type: lang === "th" ? product.typeTh : "",
      label: variant ? tr(lang, variant.label, variant.labelTh) : "",
      detail: card.detail || "",
      image: product.galleryThumbnails?.[0] || product.image,
      price: money(variant?.price ?? product.price) + packPriceLabel(product, lang),
      href: href(lang, "product", {id: product.id, ...(variant && {variant: variant.sku})}),
    }];
  });
  return { ...entry, reply: { ...reply, cards } };
}

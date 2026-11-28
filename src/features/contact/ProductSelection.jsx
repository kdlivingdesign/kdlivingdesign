import { rooms } from "../../lib/products";
import { tr } from "../../lib/site";
import ChoiceDialog from "./ChoiceDialog";

export default function ProductSelection({ lang, products, category, modelId, variantSku, quantity, onChange, showProductFields = true }) {
  const t = (en, th) => tr(lang, en, th);
  const product = products.find(model => model.id === modelId && model.category === category);
  if (!products.length || (!showProductFields && !product)) return null;

  const variants = product?.variants || [];
  const categories = Object.entries(rooms).filter(([key]) => products.some(model => model.category === key));
  const models = products.filter(model => model.category === category)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return <fieldset className="project-fields">
    {showProductFields && <legend>{t("Product selection", "เลือกสินค้า")}</legend>}
    <div className="project-fields-grid">
      {showProductFields && <ChoiceDialog
        name="catalog-category" lang={lang} label={t("Product category", "หมวดหมู่สินค้า")}
        placeholder={t("Choose a category (optional)", "เลือกหมวดหมู่สินค้า (ถ้ามี)")}
        value={category} options={categories.map(([value, label]) => ({ value, label: label[lang] }))}
        onChange={value => onChange({ category: value, modelId: "", variantSku: "", quantity: "" })}
      />}
      {showProductFields && models.length > 0 && <ChoiceDialog
        name="catalog-model" lang={lang} label={t("Product model", "รุ่นสินค้า")}
        placeholder={t("Choose a model (optional)", "เลือกรุ่นสินค้า (ถ้ามี)")}
        value={product?.id || ""} options={models.map(model => ({
          value: model.id,
          label: t(model.name, model.nameTh || [model.typeTh, model.name].filter(Boolean).join(" ")) + " · " + model.sku,
          thumbnail: model.galleryThumbnails?.[0] || model.gallery?.[0] || model.image,
        }))}
        onChange={value => onChange({ category, modelId: value, variantSku: "", quantity: value ? quantity : "" })}
      />}
      {showProductFields && variants.length > 0 && <ChoiceDialog
        name="catalog-variant" lang={lang} label={t("Variant", "ตัวเลือกสินค้า")}
        placeholder={t("Choose a variant (optional)", "เลือกตัวเลือกสินค้า (ถ้ามี)")}
        value={variantSku} options={variants.map(variant => ({
          value: variant.sku, label: t(variant.label, variant.labelTh) + " · " + variant.sku,
        }))}
        onChange={value => onChange({ category, modelId, variantSku: value, quantity })}
      />}
      {product && <label>
        <span>{t("Quantity", "จำนวน")} <small>{t("(optional)", "(ถ้ามี)")}</small></span>
        <input name="catalog-quantity" type="number" inputMode="numeric" min="1" step="1" value={quantity}
          onChange={event => onChange({ category, modelId, variantSku, quantity: event.target.value })} />
      </label>}
    </div>
  </fieldset>;
}

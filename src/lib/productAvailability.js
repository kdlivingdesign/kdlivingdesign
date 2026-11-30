export const availabilityOptions = [
  { code: "InStock", en: "In stock", th: "มีสินค้า" },
  { code: "LimitedAvailability", en: "Limited stock", th: "สินค้ามีจำนวนจำกัด" },
  { code: "OutOfStock", en: "Out of stock", th: "สินค้าหมด" },
  { code: "PreOrder", en: "Available for preorder", th: "เปิดให้สั่งซื้อล่วงหน้า" },
  { code: "BackOrder", en: "Available on backorder", th: "สั่งจองได้ระหว่างรอสินค้าเข้า" },
  { code: "Discontinued", en: "Discontinued", th: "เลิกจำหน่ายแล้ว" },
];

export function productAvailability(item, lang) {
  if (item.variants?.length) return;
  const status = availabilityOptions.find(option => option.code === item.availability);
  if (status) return { url: "https://schema.org/" + status.code, label: lang === "th" ? status.th : status.en };
}

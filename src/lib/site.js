export const languages = ["en", "th"];
export const showroomPhones = [
  { number: "+66814159319", label: "081 415 9319" },
  { number: "+66652169724", label: "065 216 9724" },
];
export const pageNames = {
  home: ["Home", "หน้าแรก"],
  about: ["About", "เกี่ยวกับเรา"],
  products: ["Furniture", "เฟอร์นิเจอร์"],
  product: ["Product details", "รายละเอียดสินค้า"],
  projects: ["Room gallery", "ตัวอย่างห้อง"],
  delivery: ["Furniture delivery", "การจัดส่งเฟอร์นิเจอร์"],
  contact: ["Contact", "ติดต่อเรา"],
};

export const tr = (lang, en, th) => lang === "th" ? th : en;
export const asset = name => name.startsWith("/") ? name : "/assets/" + name;
const priceFormat = new Intl.NumberFormat("en-US");
export const money = value => "฿" + priceFormat.format(value);

export function href(lang, page, extra = {}) {
  const params = new URLSearchParams(extra);
  let path = lang === "en" ? "/en/" : "/";
  if (page === "product") {
    const id = params.get("id");
    path += "products/" + (id ? encodeURIComponent(id) + "/" : "");
    params.delete("id");
  } else if (page === "room") {
    path += "products/rooms/" + encodeURIComponent(params.get("room").toLowerCase()) + "/";
    params.delete("room");
  } else if (page !== "home") {
    path += page + "/";
  }
  const search = params.toString();
  return path + (search ? "?" + search : "");
}

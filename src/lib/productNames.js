import { tr } from "./site.js";

const thaiProductNames = {
  "creamy-senbei-sofa": "โซฟาผ้าบูเคล่สีครีม Creamy Senbei",
  "combination-coffee-table": "โต๊ะกลางไม้ทรงรีและโต๊ะข้างทรงกลม",
  "old-money-dining-table": "โต๊ะอาหารวีเนียร์ไม้วอลนัทลายแฉก",
  "bauhaus-leather-bed": "เตียงหนังแท้สีดำ Bauhaus",
  "lamb-wool-single-chair": "เก้าอี้เดี่ยวผ้าขนแกะสีเขียว",
  "curved-rounded-sofa": "โซฟาผ้าขนแกะสีเขียว ที่วางแขนโค้ง",
  "bear-headboard-bed": "เตียงนอนสีเขียวพาสเทล หัวเตียงลายหมี",
  "round-upholstered-stool": "สตูลกลมบุหนังสังเคราะห์สำหรับโต๊ะเครื่องแป้ง",
  "lindberg-bedside-cabinet": "ตู้ข้างเตียงลายไม้ 2 ลิ้นชัก",
  "leather-swivel-lounge-chair": "เก้าอี้พักผ่อนหนังแท้ ฐานหมุน 360 องศา",
  "marble-look-dining-table": "โต๊ะอาหารลายหินอ่อนขาสีทอง",
  "curved-back-dining-chairs": "เก้าอี้กินข้าวพนักพิงโค้ง ขาไม้ 2 ตัว",
  "round-plant-stand": "โต๊ะวางต้นไม้ทรงสูงหน้ากลม",
  "two-drawer-tv-cabinet": "ตู้วางทีวี 2 ลิ้นชัก ท็อปกระจกนิรภัย",
  "two-drawer-nightstand": "โต๊ะข้างเตียงสีครีม 2 ลิ้นชัก มือจับสีทอง",
  "padded-arm-leather-sofa": "โซฟาหนังสีครีม ที่วางแขนบุนวม",
  "double-cushion-leather-bed": "เตียงบุหนัง หัวเตียงบุนวมสองชั้น",
  "sofa-back-upholstered-bed": "เตียงผ้าหัวเตียงเอนแบบพนักพิงโซฟา",
  "modern-creamy-shoe-cabinet": "ตู้รองเท้าบานกระจกเงาพร้อมชั้นวางมีไฟ",
  "soft-square-dining-table": "โต๊ะอาหารท็อปกระจกมุมมน ขาไม้สีดำ",
  "two-tone-dining-chair-pair": "เก้าอี้กินข้าวทูโทน ขาโลหะ 2 ตัว",
  "minimal-warm-tv-cabinet": "ตู้วางทีวีโทนไม้ ลิ้นชักสีครีม",
};

export function productSearchName(lang, product) {
  return tr(lang, product.name, product.nameTh ?? thaiProductNames[product.id] ?? product.typeTh + " " + product.shortName);
}

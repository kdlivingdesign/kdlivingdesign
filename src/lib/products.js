import { catalogFurniture } from "./catalogFurniture.js";

export const rooms = {
  "all": {
    "en": "All",
    "th": "ทั้งหมด",
    "icon": "grid"
  },
  "Living": {
    "en": "Living room",
    "th": "ห้องนั่งเล่น",
    "icon": "sofa"
  },
  "Dining": {
    "en": "Dining room",
    "th": "ห้องอาหาร",
    "icon": "dining"
  },
  "Bedroom": {
    "en": "Bedroom",
    "th": "ห้องนอน",
    "icon": "bed"
  }
};

export function getStartingVariant(product) {
  return product.variants?.reduce((lowest, variant) =>
    !lowest || variant.price < lowest.price ? variant : lowest, null);
}

export function widthInCentimetres(item, lang) {
  // Some catalog models list two widths for the same price.
  const width = item.dimensions.split("×")[0];
  const values = width.match(/[\d,]+(?:\.\d+)?/g) || [];
  const cm = values.map(value => Number(value.replaceAll(",", "")) / 10);
  const label = cm.join(lang === "th" ? " หรือ " : " or ");
  return lang === "th" ? "กว้าง " + label + " ซม." : label + " cm wide";
}

export function packPriceLabel(product, lang) {
  if (!product.packSize) return "";
  return lang === "th" ? " / " + product.packSize + " ตัว" : " / " + product.packSize + " chairs";
}

export const products = [
  {
    "id": "creamy-senbei-sofa",
    "dimensionDrawing": [1016, 339],
    "displayOrder": 1,
    "name": "Creamy Senbei Sofa",
    "shortName": "Creamy Senbei",
    "typeTh": "โซฟา",
    "sku": "210016A",
    "category": "Living",
    "price": 46800,
    "material": "Bouclé fabric",
    "dimensions": "3,370 W × 1,630 D × 720 H mm",
    "description": "Low, rounded sofa with a chaise seat and cream bouclé fabric. Move the armrests and remove the covers for washing.",
    "th": "โซฟาทรงเตี้ยขอบมน มีเบาะยาว หุ้มผ้าบูเคล่สีครีม ที่วางแขนย้ายได้ ปลอกผ้าทุกส่วนถอดซักได้",
    "page": 49,
    "details": [
      { label: ["Single-seat module", "ส่วนที่นั่งเดี่ยว"], value: ["850 × 1,010 × 720 mm", "850 × 1,010 × 720 มม."] },
      { label: ["Corner module", "ส่วนเข้ามุม"], value: ["1,630 × 1,080 × 720 mm", "1,630 × 1,080 × 720 มม."] },
      { label: ["Chaise module", "ส่วนเบาะยาว"], value: ["1,440 × 1,010 × 720 mm", "1,440 × 1,010 × 720 มม."] },
      { label: ["Back cushions", "เบาะพิง"], value: ["Goose down filling", "ไส้ขนห่าน"] },
    ],
    "galleryWidths": [1677, 1535, 1537],
    "image": "/assets/products/senbei-sofa-hd.webp",
    "materialTh": "ผ้าบูเคล่",
    "galleryCaptions": [
      [
        "Overview",
        "ภาพรวม"
      ],
      [
        "Armrest",
        "ที่วางแขน"
      ],
      [
        "Bouclé fabric",
        "เนื้อผ้าบูเคล่"
      ]
    ],
    "dimensionsTh": "กว้าง 3,370 × ลึก 1,630 × สูง 720 มม.",
    "materialIcon": "fabric",
    "galleryThumbnails": [
      "/assets/products/previews/senbei-sofa-192.webp",
      "/assets/products/previews/senbei-arm-192.webp",
      "/assets/products/previews/senbei-upholstery-192.webp"
    ],
    "gallery": [
      "/assets/products/senbei-sofa-hd.webp",
      "/assets/products/senbei-arm-hd.webp",
      "/assets/products/senbei-upholstery-hd.webp"
    ]
  },
  {
    "id": "combination-coffee-table",
    "dimensionDrawing": [365, 490],
    "displayOrder": 4,
    "name": "All Solid Wood Combination Coffee Table",
    "shortName": "Combination Coffee Table",
    "typeTh": "โต๊ะกลาง",
    "sku": "803395H-1",
    "category": "Living",
    "price": 13900,
    "material": "Rubberwood frame and layered board with a real wood veneer",
    "dimensions": "1,300 W × 700 D × 420 H mm (large table)",
    "description": "Both sizes come in Natural Wood or Light Walnut. Place them together or use the smaller table beside a sofa.",
    "th": "ทั้งสองขนาดมีสีไม้ธรรมชาติและสีวอลนัทอ่อน วางคู่กันหรือแยกโต๊ะเล็กไว้ข้างโซฟาได้",
    "page": 14,
    "details": [
      { label: ["Edge finish", "ขอบโต๊ะ"], value: ["Sanded and rounded on both sizes", "ขอบโต๊ะทั้งสองขนาดขัดเรียบและลบมุม"] },
    ],
    "galleryWidths": [1536, 1536, 1536],
    "variants": [
      {
        "label": "Large table",
        "sku": "803395H-1",
        "price": 13900,
        "dimensions": "1,300 W × 700 D × 420 H mm",
        "dimensionsTh": "กว้าง 1,300 × ลึก 700 × สูง 420 มม.",
        "labelTh": "โต๊ะใหญ่",
        "details": [
          { label: ["Tabletop shape", "รูปทรงหน้าโต๊ะ"], value: ["Oval", "ทรงรี"] }
        ]
      },
      {
        "label": "Small table",
        "sku": "803395H-2",
        "price": 5200,
        "dimensions": "460 W × 460 D × 500 H mm",
        "dimensionsTh": "กว้าง 460 × ลึก 460 × สูง 500 มม.",
        "labelTh": "โต๊ะเล็ก",
        "details": [
          { label: ["Tabletop shape", "รูปทรงหน้าโต๊ะ"], value: ["Round, 46 cm across", "ทรงกลม เส้นผ่านศูนย์กลาง 46 ซม."] }
        ]
      }
    ],
    "image": "/assets/products/combination-table-hd.webp",
    "materialTh": "โครงไม้ยางพาราและแผ่นไม้หลายชั้นปิดผิววีเนียร์ไม้จริง",
    "galleryCaptions": [
      [
        "Overview",
        "ภาพรวม"
      ],
      [
        "Natural Wood",
        "สีไม้ธรรมชาติ"
      ],
      [
        "Light Walnut",
        "สีวอลนัทอ่อน"
      ]
    ],
    "dimensionsTh": "กว้าง 1,300 × ลึก 700 × สูง 420 มม. (โต๊ะใหญ่)",
    "materialIcon": "wood",
    "galleryThumbnails": [
      "/assets/products/previews/combination-table-192.webp",
      "/assets/products/previews/combination-natural-192.webp",
      "/assets/products/previews/combination-walnut-192.webp"
    ],
    "gallery": [
      "/assets/products/combination-table-hd.webp",
      "/assets/products/combination-natural-hd.webp",
      "/assets/products/combination-walnut-hd.webp"
    ]
  },
  {
    "id": "old-money-dining-table",
    "dimensionDrawing": [970, 321],
    "displayOrder": 3,
    "name": "Old Money Style Dining Table",
    "shortName": "Marquetry Dining Table",
    "typeTh": "โต๊ะอาหาร",
    "sku": "FY0030-2",
    "category": "Dining",
    "price": 24000,
    "material": "Patterned walnut veneer with stainless steel trim around the base",
    "dimensions": "1,600 or 1,800 W × 900 D × 745 H mm",
    "description": "Walnut veneer fans out from the center of the tabletop to its rounded edges.",
    "th": "หน้าโต๊ะขอบมน ปูวีเนียร์ไม้วอลนัทเป็นลายแผ่ออกจากตรงกลาง",
    "page": 22,
    "details": [
      { label: ["Size shown", "ขนาดในภาพประกอบ"], value: ["The dimension drawing shows the 1,600 mm table.", "ภาพระบุขนาดเป็นโต๊ะกว้าง 1,600 มม."] },
      { label: ["Base", "ฐานโต๊ะ"], value: ["Two Y-shaped supports with arched cutouts and stainless steel feet", "ขาทรง Y สองขา เว้าด้านในเป็นซุ้มโค้ง หุ้มปลายขาด้วยสแตนเลส"] },
    ],
    "galleryWidths": [1330, 1426, 1418],
    "image": "/assets/products/marquetry-dining-table-hd.webp",
    "materialTh": "วีเนียร์ไม้วอลนัท ฐานขอบสแตนเลส",
    "galleryCaptions": [
      [
        "Overview",
        "ภาพรวม"
      ],
      [
        "Tabletop pattern",
        "ลายไม้หน้าโต๊ะ"
      ],
      [
        "Arched legs",
        "ขาโต๊ะทรงโค้ง"
      ]
    ],
    "dimensionsTh": "กว้าง 1,600 หรือ 1,800 × ลึก 900 × สูง 745 มม.",
    "materialIcon": "wood",
    "galleryThumbnails": [
      "/assets/products/previews/marquetry-dining-table-192.webp",
      "/assets/products/previews/marquetry-tabletop-192.webp",
      "/assets/products/previews/marquetry-leg-192.webp"
    ],
    "gallery": [
      "/assets/products/marquetry-dining-table-hd.webp",
      "/assets/products/marquetry-tabletop-hd.webp",
      "/assets/products/marquetry-leg-hd.webp"
    ]
  },
  {
    "id": "bauhaus-leather-bed",
    "dimensionDrawing": [415, 421],
    "displayOrder": 5,
    "name": "Bauhaus Leather Bed",
    "shortName": "Bauhaus Bed",
    "typeTh": "เตียง",
    "sku": "93633",
    "category": "Bedroom",
    "price": 33900,
    "material": "Genuine leather and stainless steel",
    "dimensions": "2,000 W × 2,310 D × 820 H mm",
    "description": "Black leather bed with a low frame and a double-layer padded headboard.",
    "th": "เตียงหนังแท้สีดำ โครงเตียงทรงเตี้ย หัวเตียงบุนวมสองชั้น",
    "page": 53,
    "details": [
      { label: ["Headboard filling", "วัสดุบุหัวเตียง"], value: ["Foam padding on both sides of the backrest", "พนักพิงซ้ายและขวาบุฟองน้ำ"] },
      { label: ["Trim", "ขอบตกแต่ง"], value: ["Stainless steel around the headboard and double stitching on the leather", "หัวเตียงแต่งขอบสแตนเลส หนังเย็บตะเข็บคู่"] },
    ],
    "galleryWidths": [1668, 1594, 1584],
    "image": "/assets/products/bauhaus-bed-hd.webp",
    "materialTh": "หนังแท้และสแตนเลส",
    "galleryCaptions": [
      [
        "Overview",
        "ภาพรวม"
      ],
      [
        "Padded headboard",
        "หัวเตียงบุนวม"
      ],
      [
        "Steel trim",
        "ขอบสแตนเลส"
      ]
    ],
    "dimensionsTh": "กว้าง 2,000 × ลึก 2,310 × สูง 820 มม.",
    "materialIcon": "swatch",
    "galleryThumbnails": [
      "/assets/products/previews/bauhaus-bed-192.webp",
      "/assets/products/previews/bauhaus-headboard-192.webp",
      "/assets/products/previews/bauhaus-metal-trim-192.webp"
    ],
    "gallery": [
      "/assets/products/bauhaus-bed-hd.webp",
      "/assets/products/bauhaus-headboard-hd.webp",
      "/assets/products/bauhaus-metal-trim-hd.webp"
    ]
  },
  {
    "id": "lamb-wool-single-chair",
    "displayOrder": 2,
    "name": "Lamb Wool Single Chair",
    "shortName": "Lamb Wool Chair",
    "typeTh": "เก้าอี้เดี่ยว",
    "sku": "28317A",
    "category": "Living",
    "price": 12700,
    "material": "Lamb wool upholstery in Wakakusa Green",
    "dimensions": "1,050 × 930 × 840 mm",
    "description": "Wakakusa Green armchair with textured lamb wool covering the seat, back and sides.",
    "th": "เก้าอี้สีเขียวอ่อน หุ้มผ้าขนแกะทั้งเบาะ พนักพิง และด้านข้าง",
    "page": 77,
    "details": [
      { label: ["Cushion filling", "วัสดุบุเบาะ"], value: ["Foam seat and a goose-down lumbar cushion", "เบาะนั่งบุฟองน้ำ หมอนรองเอวบุขนห่าน"] },
      { label: ["Back and arms", "พนักพิงและที่วางแขน"], value: ["Two-level backrest with M-shaped curved arms", "พนักพิงสองระดับ ที่วางแขนโค้งทรง M"] },
    ],
    "galleryWidths": [1536, 1387, 1401],
    "image": "/assets/products/wakakusa-chair-hd.webp",
    "materialTh": "ผ้าขนแกะสีเขียวอ่อน (Wakakusa Green)",
    "galleryCaptions": [
      [
        "Overview",
        "ภาพรวม"
      ],
      [
        "Rounded armrest",
        "ที่วางแขนโค้งมน"
      ],
      [
        "Back cushion",
        "เบาะพนักพิง"
      ]
    ],
    "dimensionsTh": "1,050 × 930 × 840 มม.",
    "materialIcon": "fabric",
    "galleryThumbnails": [
      "/assets/products/previews/wakakusa-chair-192.webp",
      "/assets/products/previews/wakakusa-arm-192.webp",
      "/assets/products/previews/wakakusa-back-192.webp"
    ],
    "gallery": [
      "/assets/products/wakakusa-chair-hd.webp",
      "/assets/products/wakakusa-arm-hd.webp",
      "/assets/products/wakakusa-back-hd.webp"
    ]
  },
  {
    "id": "curved-rounded-sofa",
    "dimensionDrawing": [380, 265],
    "displayOrder": 6,
    "name": "Curved Rounded Sofa",
    "shortName": "Curved Rounded Sofa",
    "typeTh": "โซฟา",
    "sku": "210025A",
    "category": "Living",
    "price": 26000,
    "material": "Lamb wool upholstery and high-resilience foam",
    "dimensions": "1,270 × 970 × 810 mm",
    "description": "Green sofa with comma-shaped arms and a back that wraps around the seat.",
    "th": "โซฟาสีเขียว ที่วางแขนโค้งทรงลูกน้ำ พนักพิงโอบรอบเบาะนั่ง",
    "page": 23,
    "details": [
      { label: ["Seat depth", "ความลึกที่นั่ง"], value: ["62 cm", "62 ซม."] },
      { label: ["Grey model", "รุ่นสีเทา"], value: ["210025B · High-polymer comfort fabric. Ask for the price of this model.", "210025B · หุ้มผ้าไฮโพลิเมอร์ สอบถามราคาของรุ่นนี้"] },
    ],
    "galleryWidths": [1672, 1498, 1774],
    "image": "/assets/products/curved-rounded-sofa-hd.webp",
    "materialTh": "ผ้าขนแกะและโฟมคืนตัวสูง",
    "galleryCaptions": [
      [
        "Overview",
        "ภาพรวม"
      ],
      [
        "Curved armrest",
        "ที่วางแขนโค้งมน"
      ],
      [
        "Fabric texture",
        "เนื้อผ้า"
      ]
    ],
    "dimensionsTh": "1,270 × 970 × 810 มม.",
    "materialIcon": "fabric",
    "galleryThumbnails": [
      "/assets/products/previews/curved-rounded-sofa-192.webp",
      "/assets/products/previews/curved-arm-192.webp",
      "/assets/products/previews/curved-fabric-192.webp"
    ],
    "gallery": [
      "/assets/products/curved-rounded-sofa-hd.webp",
      "/assets/products/curved-arm-hd.webp",
      "/assets/products/curved-fabric-hd.webp"
    ]
  },
  ...catalogFurniture,
];

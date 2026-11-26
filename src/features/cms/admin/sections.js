export const sections = {
  dashboard: { th: "ภาพรวม", en: "Overview", icon: "grid" },
  products: { th: "สินค้า", en: "Products", icon: "sofa" },
  projects: { th: "ห้องตัวอย่าง", en: "Showroom projects", icon: "projects" },
  slides: { th: "สไลด์หน้าแรก", en: "Homepage slides", icon: "layers" },
  pages: { th: "หน้าเว็บไซต์", en: "Website pages", icon: "book" },
  settings: { th: "ช่องทางติดต่อ", en: "Contact channels", icon: "message" },
  users: { th: "ผู้ใช้งาน", en: "Users", icon: "users", restricted: true },
  usage: { th: "การใช้งานระบบ", en: "Service usage", icon: "usage", restricted: true },
  logs: { th: "ประวัติการแก้ไข", en: "Activity log", icon: "clock", restricted: true },
  trash: { th: "ถังขยะ", en: "Trash", icon: "trash" },
};

export function cmsPath(section) {
  return section === "dashboard" ? "/cms/" : "/cms/" + section + "/";
}

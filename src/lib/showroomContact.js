// Contact address from the company card and pin from the supplied Maps listing.
export const showroomEmail = "kdmy.service2025@gmail.com";
export const showroomCoordinates = { latitude: 16.5547902, longitude: 102.072021 };
export const showroomCompany = { en: "KD. MY SERVICE CO., LTD.", th: "บริษัท เคดีไมน์ เซอร์วิส จำกัด" };
export const showroomTaxId = "0405566003628";
export const facebookPageName = "KD Living Design";
export const facebookPageUrl = "https://www.facebook.com/profile.php?id=61584665499701";
export const facebookSearchUrl = "https://www.facebook.com/search/pages/?q=" + encodeURIComponent(facebookPageName);

export const directionsUrl = "https://maps.app.goo.gl/JCdVc6zXvgQwNCWj8";

export function showroomAddress(lang) {
  return lang === "th"
    ? "44 หมู่ 10 ตำบลชุมแพ อำเภอชุมแพ จังหวัดขอนแก่น 40130"
    : "44 Moo 10, Chum Phae Subdistrict, Chum Phae District, Khon Kaen 40130";
}

export function showroomMapEmbed(lang) {
  const { latitude, longitude } = showroomCoordinates;
  const bounds = [longitude - 0.004, latitude - 0.002, longitude + 0.004, latitude + 0.002];
  const params = new URLSearchParams({
    bbox: bounds.join(","), layer: "mapnik", marker: `${latitude},${longitude}`, locale: lang,
  });
  return "https://www.openstreetmap.org/export/embed.html?" + params;
}

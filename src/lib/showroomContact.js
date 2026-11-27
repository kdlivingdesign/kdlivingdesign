// Showroom address and map pin from the supplied KD My Service contact card.
export const showroomEmail = "kdmy.service2025@gmail.com";
export const showroomCoordinates = { latitude: 16.5547953, longitude: 102.0694461 };
export const showroomCompany = { en: "KD. MY SERVICE CO., LTD.", th: "บริษัท เคดี. ไมน์ เซอร์วิส จำกัด" };
export const showroomTaxId = "0405566003628";
export const facebookPageName = "KD Living Design";
export const facebookPageUrl = "https://www.facebook.com/profile.php?id=61584665499701";
export const facebookSearchUrl = "https://www.facebook.com/search/pages/?q=" + encodeURIComponent(facebookPageName);

const pin = showroomCoordinates.latitude + "," + showroomCoordinates.longitude;
export const directionsUrl = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(pin);

export function showroomAddress(lang) {
  return lang === "th"
    ? "44 หมู่ 10 ตำบลชุมแพ อำเภอชุมแพ จังหวัดขอนแก่น 40130"
    : "44 Moo 10, Chum Phae Subdistrict, Chum Phae District, Khon Kaen 40130";
}

export function showroomMapEmbed(lang) {
  const params = new URLSearchParams({ q: pin, z: "17", hl: lang, output: "embed" });
  return "https://maps.google.com/maps?" + params;
}

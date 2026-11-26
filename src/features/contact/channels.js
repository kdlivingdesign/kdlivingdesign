import { href, showroomPhones } from "../../lib/site.js";
import {
  directionsUrl,
  facebookPageName,
  facebookPageUrl,
  showroomAddress,
  showroomEmail,
} from "../../lib/showroomContact.js";
import { directChat, friendUrl, lineId } from "./line.js";

const bi = (en, th = en) => ({ en, th });
const channel = (id, type, label, detail, url) => ({ id, type, label, detail, url, enabled: true });

export const defaultChannels = [
  channel(
    "enquiry",
    "enquiry",
    bi("Ask about furniture", "สอบถามสินค้า"),
    bi(""),
    "/contact/#consultation",
  ),
  channel("line", "line", bi("LINE"), bi(lineId), directChat || friendUrl || "/contact/#showroom-line"),
  channel("facebook", "facebook", bi("Facebook"), bi(facebookPageName), facebookPageUrl),
  ...showroomPhones.map((phone, i) =>
    channel(
      i ? "phone-" + (i + 1) : "phone",
      "phone",
      bi("Call us", "โทรหาเรา"),
      bi(phone.label),
      "tel:" + phone.number,
    ),
  ),
  channel("email", "email", bi("Email", "อีเมล"), bi(showroomEmail), "mailto:" + showroomEmail),
  channel(
    "map",
    "map",
    bi("Contact address", "ที่อยู่ติดต่อ"),
    bi(showroomAddress("en"), showroomAddress("th")),
    directionsUrl,
  ),
];

export function localizedContactUrl(lang, value) {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    /^\/(?:assets|cms-media|icons|api)\//.test(value)
  )
    return value;
  const path = value.replace(/^\/(?:th|en)(?=\/|[?#]|$)/, "") || "/";
  return (lang === "en" ? "/en" : "") + (path.startsWith("/") ? path : "/" + path);
}

export function contactChannels(lang, channels = defaultChannels) {
  return channels
    .filter((item) => item.enabled && item.url)
    .map((item) => ({
      id: item.id,
      type: item.type,
      label: item.label[lang],
      detail: item.detail[lang],
      url: localizedContactUrl(lang, item.url),
      icon:
        {
          phone: "phone",
          map: "pin",
          facebook: "facebook",
          line: "line",
          email: "email",
          enquiry: "message",
          whatsapp: "message",
        }[item.type] || "globe",
    }));
}

export function consultationLink(lang, channels, params = {}) {
  const entry = channels.find((item) => item.type === "enquiry");
  if (!entry) return { href: href(lang, "contact") };
  const url = new URL(entry.url, "https://local.invalid");
  if (
    url.origin !== "https://local.invalid" ||
    !/^\/(?:en\/)?contact\/?$/.test(url.pathname) ||
    url.hash !== "#consultation"
  )
    return { href: entry.url };
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return { href: url.pathname + url.search + url.hash, draft: true };
}

export function enquiryEmail(contacts) {
  return contacts.find(item => {
    if (item.type !== "email" || item.enabled === false) return false;
    const address = /^mailto:([^?#]+)(?:[?#].*)?$/i.exec(item.url)?.[1];
    if (!address) return false;
    try {
      const recipient = decodeURIComponent(address);
      return !/[\s,;<>?#:\x00-\x1f\x7f]/u.test(recipient) && /^[^@]+@[^@]+\.[^@]+$/u.test(recipient);
    } catch {
      return false;
    }
  });
}

export function lineContactDetails(item) {
  if (!item) return {};
  const url = new URL(item.url, "https://local.invalid");
  const direct =
    url.hostname === "line.me" && /^\/R\/oaMessage\/[^/]+\/?$/.test(url.pathname)
      ? url.origin + url.pathname.replace(/\/$/, "")
      : "";
  return { id: item.detail, direct, link: url.origin === "https://local.invalid" ? "" : item.url };
}

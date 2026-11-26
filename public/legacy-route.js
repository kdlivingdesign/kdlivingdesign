// Bookmarks from the original showroom put the language and product in the query.
const params = new URLSearchParams(window.location.search);
const file = window.location.pathname.split("/").pop();
const page = file.replace(/\.html$/, "");
const lang = params.get("lang") === "en" ? "en" : "th";
params.delete("lang");
let path = lang === "en" ? "/en/" : "/";
if (page === "product") {
  path += "products/" + encodeURIComponent(params.get("id") ?? "creamy-senbei-sofa") + "/";
  params.delete("id");
} else if (page !== "index") {
  path += page + "/";
}
const search = params.toString();
window.location.replace(path + (search ? "?" + search : "") + window.location.hash);

import MissingPage from "@/components/MissingPage";
import "../styles/globals.css";
import "../styles/product.css";

export const metadata = { title: "ไม่พบหน้านี้ · KD Living Design", robots: { index: false } };

export default function GlobalNotFound() {
  return <html lang="th"><body><main><MissingPage lang="th" /></main></body></html>;
}

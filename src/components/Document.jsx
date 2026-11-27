import "../styles/globals.css";
import "../styles/home.css";
import "../styles/about.css";
import "../styles/products.css";
import "../styles/product.css";
import "../styles/projects.css";
import "../styles/contact.css";
import { connection } from "next/server";
import { usesBundledCatalog } from "@cms/runtime";
import SiteShell from "./SiteShell";
import StructuredData from "./StructuredData";
import { siteOrigin, websiteStructuredData } from "../lib/seo";
import { published } from "../lib/published";
import { builtInChatPhotos } from "../features/showroom/chatPhotos";

export const baseMetadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "KD Living Design", template: "%s · KD Living Design" },
  icons: {icon: "/assets/kd-monogram-144.png"},
};

export default async function Document({ lang, children }) {
  // Editable storefronts must see the current published revision on each request.
  if (!usesBundledCatalog()) await connection();
  const [channels, products, projects] = await Promise.all(["settings", "products", "projects"].map(kind => published(kind)));
  return <html lang={lang} data-scroll-behavior="smooth"><body>
    <StructuredData data={websiteStructuredData(lang, channels)}/>
    <SiteShell lang={lang} channels={channels} products={products} studyIds={projects.map(study => study.id)}
      builtInPhotos={builtInChatPhotos(lang, projects)}>{children}</SiteShell>
  </body></html>;
}

import { redirectLegacyRoom } from "@/features/collection/legacyRoom";
import Storefront from "@/components/Storefront";
import { publishedMetadata } from "@/lib/published";

export const dynamic = "force-dynamic";
export async function generateMetadata({params}) {
  return publishedMetadata((await params).lang || "th", "products", false);
}
export default async function Page({ params, searchParams }) {
  const lang = (await params).lang || "th";
  redirectLegacyRoom(lang, await searchParams);
  return <Storefront lang={lang} page="products" />;
}

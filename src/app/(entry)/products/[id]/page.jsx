import { notFound } from "next/navigation";
import ProductDetail from "@/features/collection/ProductDetail";
import { published } from "@/lib/published";
import { pageMetadata } from "@/lib/metadata";
import StructuredData from "@/components/StructuredData";
import { productStructuredData } from "@/lib/seo";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }) {
  const { id } = await params;
  const products = await published("products");
  const product = products.find(item => item.id === id);
  if (!product) notFound();
  return pageMetadata("th", "product", product);
}
export default async function ProductPage({ params, searchParams }) {
  const { id } = await params;
  const products = await published("products");
  const product = products.find(item => item.id === id);
  if (!product) notFound();
  return <><StructuredData data={productStructuredData("th", product)}/><ProductDetail lang="th" product={product} products={products} initialQuery={await searchParams} channels={await published("settings")}/></>;
}

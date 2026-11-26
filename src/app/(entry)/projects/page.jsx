import Storefront from "@/components/Storefront";
import { publishedMetadata } from "@/lib/published";

export const dynamic = "force-dynamic";
export async function generateMetadata({params}) {
  return publishedMetadata((await params).lang || "th", "projects", false);
}
export default async function Page({params}) {
  return <Storefront lang={(await params).lang || "th"} page="projects" />;
}

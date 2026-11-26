import { notFound } from "next/navigation";
import Document, { baseMetadata } from "@/components/Document";
import { languages } from "@/lib/site";
import LegacyLocaleRedirect from "@/components/LegacyLocaleRedirect";

export const dynamic = "force-dynamic";
export const metadata = baseMetadata;
export const viewport = { themeColor: "#fffcf5" };
export const dynamicParams = false;
export function generateStaticParams() {
  return languages.map(lang => ({lang}));
}
export default async function LanguageLayout({ children, params }) {
  const { lang } = await params;
  if (!languages.includes(lang)) notFound();
  return <Document lang={lang}>{lang === "th" && <LegacyLocaleRedirect/>}{children}</Document>;
}

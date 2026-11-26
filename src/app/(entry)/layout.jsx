import Document, { baseMetadata } from "@/components/Document";

export const dynamic = "force-dynamic";
export const metadata = baseMetadata;
export const viewport = { themeColor: "#fffcf5" };
export default function EntryLayout({ children }) {
  return <Document lang="th">{children}</Document>;
}

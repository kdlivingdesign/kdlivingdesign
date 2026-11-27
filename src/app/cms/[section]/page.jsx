import Workspace from "../../../features/cms/admin/Workspace";
import { sections } from "../../../features/cms/admin/sections";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(sections)
    .filter((key) => key !== "dashboard")
    .map((section) => ({ section }));
}

export async function generateMetadata({ params }) {
  const { section } = await params;
  return { title: sections[section]?.en + " · KD Living Design CMS" };
}

export default async function CmsSectionPage({ params }) {
  const { section } = await params;
  return <Workspace section={section} />;
}

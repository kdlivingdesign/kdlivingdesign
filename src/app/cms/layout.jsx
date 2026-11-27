import "../../styles/globals.css";
import "../../features/cms/admin/workspace.css";

export const metadata = {
  title: "Content studio · KD Living Design",
  robots: { index: false, follow: false, nocache: true },
  icons: { icon: "/assets/kd-monogram-144.png" },
};

export default function CmsLayout({ children }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}

"use client";

import { usePathname } from "next/navigation";
import MissingPage from "@/components/MissingPage";

export default function NotFound() {
  const path = usePathname() || "/";
  return <MissingPage lang={/^\/en(?:\/|$)/.test(path) ? "en" : "th"} />;
}

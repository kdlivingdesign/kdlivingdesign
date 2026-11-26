"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function LegacyLocaleRedirect() {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (!/^\/th(?=\/|$)/.test(pathname)) return;
    const route = pathname.replace(/^\/th(?=\/|$)/, "") || "/";
    router.replace(route + window.location.search + window.location.hash, { scroll: false });
  }, [pathname, router]);
  return null;
}

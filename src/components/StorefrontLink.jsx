"use client";

import Link from "next/link";
import { useState } from "react";

// Warm a destination when a visitor shows interest, including keyboard navigation.
export default function StorefrontLink({ href, children, ...props }) {
  const [intendedHref, setIntendedHref] = useState(null);
  function warm() {
    const network = navigator.connection;
    if (network?.saveData || ["slow-2g", "2g"].includes(network?.effectiveType) ||
        window.matchMedia("(prefers-reduced-data: reduce)").matches) return;
    setIntendedHref(href);
  }

  return <Link {...props} href={href} prefetch={intendedHref === href ? null : false}
    onPointerEnter={event => { if (event.pointerType === "mouse") warm(); }}
    onFocus={event => { if (event.currentTarget.matches(":focus-visible")) warm(); }}>
    {children}
  </Link>;
}

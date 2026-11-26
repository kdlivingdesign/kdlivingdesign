"use client";

import { useEffect, useRef, useState } from "react";

export default function FacebookTimeline({ pageUrl, title, lang }) {
  const host = useRef(null);
  const [size, setSize] = useState(null);

  useEffect(() => {
    const frame = host.current;
    let timer;
    function measure() {
      const width = Math.min(420, frame.clientWidth);
      const height = frame.clientHeight;
      setSize(previous => previous?.width === width && previous.height === height
        ? previous : { width, height });
    }
    measure();
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(measure, 150);
    });
    observer.observe(frame);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  const params = size && new URLSearchParams({
    href: pageUrl, tabs: "timeline", width: String(size.width), height: String(size.height),
    locale: lang === "th" ? "th_TH" : "en_US", adapt_container_width: "true",
    small_header: "false", hide_cover: "false", show_facepile: "true",
  });
  return <div ref={host} className="find-us-timeline">
    {size?.width >= 180 && <iframe title={title} loading="lazy" allowFullScreen
      width={size.width} height={size.height} referrerPolicy="strict-origin-when-cross-origin"
      allow="autoplay; encrypted-media; picture-in-picture; web-share"
      src={"https://www.facebook.com/plugins/page.php?" + params} />}
  </div>;
}

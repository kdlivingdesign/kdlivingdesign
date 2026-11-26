"use client";

import { useState } from "react";
import { asset, tr } from "../../lib/site";

export default function FilmPlayer({ lang, poster, file, label, className }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className={className}>
      <video
        controls
        playsInline
        preload="none"
        className={playing ? "playing" : undefined}
        poster={asset("films/" + poster)}
        src={asset("films/" + file)}
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onError={() => setFailed(true)}
      />
      {failed && (
        <a className="text-link video-fallback" href={asset("films/" + file)}>
          {tr(lang, "Open video file", "เปิดไฟล์วิดีโอ")}
        </a>
      )}
    </div>
  );
}

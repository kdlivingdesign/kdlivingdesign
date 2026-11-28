const suppliedIcons = {
  email: "/icons/Email.svg?palette=gold",
  facebook: "/icons/Facebook.svg?palette=gold",
  line: "/icons/LINE.svg",
  phone: "/icons/Phone.svg?palette=gold",
  pin: "/icons/Location.svg?palette=gold",
};

const drawings = {
  check: <><path d="m4 12 5 5L20 6"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  menu: <><path d="M3 7h18M3 12h18M9 17h12"/></>,
  globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx=".7"/><rect x="14" y="3" width="7" height="7" rx=".7"/><rect x="3" y="14" width="7" height="7" rx=".7"/><rect x="14" y="14" width="7" height="7" rx=".7"/></>,
  home: <><path d="m2.5 10 9.5-7 9.5 7M5.5 9v11h5v-6h3v6h5V9"/></>,
  studio: <><path d="m12 3-7 16m7-16 7 16m-2.1-4.8a7.8 7.8 0 0 1-9.8.1M12 2v3"/><circle cx="12" cy="6" r="1.6"/></>,
  projects: <><rect x="3" y="5" width="18" height="14" rx="1"/><path d="m4 16 5.8-5 3.8 3.2 3-2.6 4.4 3.5"/><circle cx="16.5" cy="9.5" r="1"/></>,
  sofa: <><path d="M5 10V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2M6 14h12M4.5 18v2m15-2v2"/><path d="M5.8 12a2.1 2.1 0 0 0-4.2 0v3.5A2.5 2.5 0 0 0 4.1 18h15.8a2.5 2.5 0 0 0 2.5-2.5V12a2.1 2.1 0 0 0-4.2 0v2H5.8Z"/></>,
  dining: <><path d="M3 10.5h18M7 10.5l-1 8.7m11-8.7 1 8.7M2 8.5v6h4m16-6v6h-4M3 14.5v4m18-4v4M10.5 8h3"/></>,
  bed: <><path d="M3 14V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M4 18v2m16-2v2"/><rect x="2" y="12" width="20" height="6" rx="1.5"/><path d="M5 12V9h6v3m2 0V9h6v3"/></>,
  layers: <><path d="m2.5 8 9.5-5 9.5 5-9.5 5-9.5-5Zm0 4.2L12 17l9.5-4.8M2.5 16.3 12 21l9.5-4.7"/></>,
  book: <><path d="M12 6v14m0-14C8.9 3.8 5.1 3.8 2.5 4.5v14c3.2-.9 6.5-.7 9.5 1.5 3-2.2 6.3-2.4 9.5-1.5v-14C18.6 3.8 15 3.8 12 6Z"/></>,
  sliders: <><path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></>,
  ruler: <><path d="m2.5 15.5 13-13 6 6-13 13zM13 5l2 2m-5 1 2 2m-5 1 2 2m-5 1 2 2"/></>,
  tag: <><path d="m3 12 9-9h8v8l-9 9z"/><circle cx="16.5" cy="6.5" r="1"/></>,
  expand: <><path d="M3.5 9V3.5H9M15 3.5h5.5V9M20.5 15v5.5H15M9 20.5H3.5V15"/></>,
  message: <><path d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9l-5.5 4v-4A1.5 1.5 0 0 1 2 16V6a1.5 1.5 0 0 1 2-1.5Z"/><path d="M7 9h10M7 12.5h7"/></>,
  copy: <><rect x="8" y="8" width="12" height="13" rx="1.5"/><path d="M16 8V3H3v14h5"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4.5 2.5"/></>,
  play: <><path d="m8 5 11 7-11 7z"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M7.5 2.5v5m9-5v5M3 10h18m-13 5h3"/></>,
  wood: <><rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M7 3c-2 5 5 7 2 12-1 2-2 3-1 6m4-18c-2 4 4 6 3 11m2-11c-2 4 3 7 3 12M11 21c0-3 3-4 3-6"/></>,
  swatch: <><rect x="3" y="3" width="6" height="18" rx="1"/><path d="m9 13 6-8 5 3-9 12m.5-4.5 9-.5v6H7M4 8h4M4 12h4"/><circle cx="6" cy="17" r=".7"/></>,
  cabinet: <><rect x="3" y="3.5" width="18" height="16.5" rx=".6"/><path d="M10.5 4v16m0-8H21M7.5 10v3m6-5h4m-4 7.5h4M4 20v1.3M20 20v1.3"/></>,
  fabric: <><path d="m3 5 2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2 2-2v16l-2 2-2-2-2 2-2-2-2 2-2-2-2 2-2-2-2 2zM7 10l2-2m2 4 3-3m1 6 2-2"/></>,
};

export default function Icon({ name, size = 20 }) {
  const length = `${size / 16}rem`;
  if (name === "close") {
    return <span className="ui-icon ui-icon-close" style={{ width: length, height: length }} aria-hidden="true" />;
  }
  const file = suppliedIcons[name];
  return <svg className="ui-icon" width={length} height={length} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {file ? <image href={file} width="24" height="24" /> : drawings[name]}
  </svg>;
}

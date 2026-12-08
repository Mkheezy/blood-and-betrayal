const shape = {
  sound: <path d="M3 9h4l5-4v14l-5-4H3zM15 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14" />,
  mute: <path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6" />,
  transcript: <path d="M4 4h16v16H4zM7 8h10M7 12h10M7 16h7" />,
  compare: <path d="M3 4h7v16H3zM14 4h7v16h-7zM6 8h1m10 0h1" />,
  lift: (
    <path d="M3 5h18v16H3zM12 5v16M7 12V8m-2 2 2-2 2 2m7 3v4m-2-2 2 2 2-2M9 2h6" />
  ),
  door: <path d="M4 21V3h14v18M4 3l10 3v15L4 19m6-7v2m8 0h4m-2-2 2 2-2 2" />,
  map: (
    <>
      <path d="m2 5 6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15" />
    </>
  ),
  expand: <path d="M3 9V3h6m6 0h6v6M3 15v6h6m12-6v6h-6" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  left: <path d="m13 6-6 6 6 6M7 12h13" />,
  right: <path d="m12 6 6 6-6 6M18 12H5" />,
  inspect: (
    <>
      <path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 12h8m-4-4v8" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.6 2.6 0 1 1 3.7 2.4c-1 .5-1.2 1.2-1.2 2.3m0 2.4v.2" />
    </>
  ),
  grid: (
    <>
      <path d="M3 4h7v6H3zm11 0h7v6h-7zM3 14h7v6H3zm11 0h7v6h-7z" />
    </>
  ),
  look: (
    <>
      <path d="m1.5 12 2.6-2.6c4.4-4.4 11.4-4.4 15.8 0l2.6 2.6-2.6 2.6c-4.4 4.4-11.4 4.4-15.8 0z" />
      <circle cx="12" cy="12" r="2.9" />
    </>
  ),
};
export function Glyph({
  kind,
  size = 18,
}: {
  kind: keyof typeof shape;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shape[kind]}
    </svg>
  );
}

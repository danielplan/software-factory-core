// An address as a QR code, for a phone's or an iPad's camera: the server
// gives its side, in squares, and the dark squares as an SVG path
// (server/src/app/reach.ts, qrOf).

export type Qr = { size: number; path: string };

export function QrCode({ qr, label }: Readonly<{ qr: Qr; label: string }>) {
  const { size, path } = qr;
  return (
    <svg
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      role="img"
      aria-label={label}
      className="mx-auto size-56 rounded-lg bg-white"
      shapeRendering="crispEdges"
    >
      <path d={path} fill="#101828" />
    </svg>
  );
}

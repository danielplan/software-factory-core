// An address as a QR code, for a phone's or an iPad's camera: the factory's
// own address for the owner's devices (app/reach.ts), and a running
// prototype's address for the phone (prototypes/mode.ts).

import { encode } from "uqr";

// Its side, in squares, and the dark squares as an SVG path.
export type Qr = { size: number; path: string };

export function qrOf(text: string): Qr {
  const { data, size } = encode(text, { border: 2 });
  const path = data
    .flatMap((row, y) =>
      row.map((dark, x) => (dark ? `M${String(x)} ${String(y)}h1v1h-1z` : "")),
    )
    .join("");
  return { size, path };
}

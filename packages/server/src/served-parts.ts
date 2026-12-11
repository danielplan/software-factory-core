// The parts as the page reads them: as the launcher sees them, with a
// phone app's address for the owner's phone also as a QR code, for the
// phone's camera (the System tab's "On your phone").

import type { PartView } from "@software-factory/launcher";

import { type Qr, qrOf } from "./qr.ts";

export type ServedPart = Omit<PartView, "phone"> & {
  phone: { url: string; qr: Qr } | null;
};

export function servedParts(parts: PartView[]): ServedPart[] {
  return parts.map((part) => ({
    ...part,
    phone: part.phone ? { url: part.phone, qr: qrOf(part.phone) } : null,
  }));
}

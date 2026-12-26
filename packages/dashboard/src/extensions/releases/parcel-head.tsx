// Parcel's face, beside what it keeps ready.

import { KoboldHead } from "@/components/kobold-face";
import { memberOf } from "@/lib/kobolds";

const parcel = memberOf("releaser");

export function ParcelHead({ size }: Readonly<{ size: number }>) {
  return <KoboldHead size={size} hat={parcel.hat} color={parcel.color} />;
}

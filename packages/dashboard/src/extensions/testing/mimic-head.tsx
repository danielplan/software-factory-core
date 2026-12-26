// Mimic's face, beside what it asks and plans.

import { KoboldHead } from "@/components/kobold-face";
import { KOBOLDS } from "@/lib/kobolds";

const mimic = KOBOLDS.find((kobold) => kobold.id === "tester");

export function MimicHead({ size }: Readonly<{ size: number }>) {
  return <KoboldHead size={size} hat={mimic?.hat} color={mimic?.color} />;
}

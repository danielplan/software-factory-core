// Bolt, the builder kobold, as the Factory page shows him: his name and his
// face (asleep when the builder is off), in the builder pill, over a card's
// live trace and hammering on the card being built here.

import { KoboldHead } from "@/components/kobold-face";
import { KOBOLDS } from "@/lib/kobolds";

const BOLT = KOBOLDS.find((one) => one.id === "builder");

export const BOLT_NAME = BOLT?.name ?? "";

export function BoltFace({
  size,
  asleep = false,
  className,
  eyesClassName,
}: Readonly<{
  size: number;
  asleep?: boolean;
  className?: string;
  eyesClassName?: string;
}>) {
  return (
    <KoboldHead
      size={size}
      asleep={asleep}
      hat={BOLT?.hat ?? "trucker"}
      color={BOLT?.color}
      className={className}
      eyesClassName={eyesClassName}
    />
  );
}

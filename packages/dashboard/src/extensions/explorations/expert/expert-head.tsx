// The Expert's face, wherever it shows.

import { KoboldHead } from "@/components/kobold-face";

import { EXPERT } from "./expert-face";

export function ExpertHead({
  size = 18,
  className,
}: Readonly<{ size?: number; className?: string }>) {
  return (
    <KoboldHead
      size={size}
      hat={EXPERT.hat}
      color={EXPERT.color}
      className={className}
    />
  );
}

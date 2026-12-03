// How the page draws the Expert, the chat's member who looks at product,
// screens and tech together: a kobold with round glasses, in violet; and
// each point's area as a small tag in a tint of its own.

import type { ExplorationPage } from "@/api/client";
import type { KoboldHat } from "@/components/kobold-face";

export const EXPERT: { hat: KoboldHat; color: string } = {
  hat: "glasses",
  color: "#6d4ad8",
};

export type Point = NonNullable<
  ExplorationPage["talk"]["messages"][number]["point"]
>;

export const AREA_TINTS: Record<Point["area"], string> = {
  product: "bg-[#e3f4f0] text-[#0d7a6d]",
  screens: "bg-[#efe9fd] text-[#5b3fb0]",
  tech: "bg-[#eef1f5] text-[#475569]",
};

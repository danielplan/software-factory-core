// How the page draws the Expert, the chat's member who looks at product,
// screens and tech together: a kobold with round glasses, in violet.

import type { ExplorationPage } from "@/api/client";
import type { KoboldHat } from "@/components/kobold-face";

export const EXPERT: { hat: KoboldHat; color: string } = {
  hat: "glasses",
  color: "#6d4ad8",
};

export type Point = NonNullable<
  ExplorationPage["talk"]["messages"][number]["point"]
>;

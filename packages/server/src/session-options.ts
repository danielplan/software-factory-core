import type {
  Available,
  Claude,
  Codex,
  Templates,
} from "@software-factory/core";

import type { CoachOptions } from "./coach/setup-coach.ts";
import type { Installable } from "./installables.ts";

export type SessionOptions = {
  project: string;
  available: Available;
  templates: Templates;
  onChange: () => void;
  coach: CoachOptions;
  codex?: Claude & Partial<Pick<Codex, "models" | "status">>;
  tools: Installable[];
};

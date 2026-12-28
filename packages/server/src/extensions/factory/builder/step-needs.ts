// What a turn needs besides its prompt: a browser, and what its session is
// told (env).

import type { Apps } from "./app-lines.ts";
import type { PhoneNeed } from "../phone/step.ts";

export type StepNeeds = {
  browser: boolean;
  env?: Record<string, string>;
  // The phone app the step tries (phone/step.ts).
  phone?: PhoneNeed;
  // The apps the factory started for the turn, for what they wrote.
  apps?: Apps;
};

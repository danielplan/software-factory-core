// What a turn needs besides its prompt: a browser, and what its session is
// told (env).

import type { PhoneNeed } from "../phone/step.ts";

export type StepNeeds = {
  browser: boolean;
  env?: Record<string, string>;
  // The phone app the step tries (phone/step.ts).
  phone?: PhoneNeed;
};

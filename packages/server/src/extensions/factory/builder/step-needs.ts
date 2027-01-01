// What a turn needs besides its prompt: a browser, what its session is told
// (env), and where its waits are kept.

import type { Apps } from "./app-lines.ts";
import type { PhoneNeed } from "../phone/step.ts";
import type { During } from "./step-parts.ts";
import type { TestProject } from "./test-project.ts";
import type { LineReport } from "./page-tools.ts";

export type StepNeeds = {
  browser: boolean;
  // The test project a step that tries the product sets up (test-project.ts).
  testProjects?: TestProject[];
  env?: Record<string, string>;
  // The phone app the step tries (phone/step.ts).
  phone?: PhoneNeed;
  // The apps the factory started for the turn, for what they wrote.
  apps?: Apps;
  // Keeps the turn's waits for Claude in the card's run (step-parts.ts).
  during?: During;
  // Run the checks: what was seen of a line is kept, nothing is committed.
  report?: (seen: LineReport) => string;
  readOnly?: boolean;
};

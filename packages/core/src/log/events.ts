// What Kobble writes into its log: every kind of event, with the words the
// window and `software-factory log` show for it. A new kind of event is a
// line here, and a test that makes it happen (server/test/log-events.test.ts
// fails to type check without one).

export const LOG_WORDS = {
  "kobble.started": "Kobble started",
  "kobble.stopped": "Kobble stopped",
  "kobble.restarting": "Kobble is starting again",
  "kobble.crashed": "Kobble crashed",
  "kobble.ended-unknown": "Kobble ended without saying why",
  "kobble.error": "An error was caught, Kobble went on",
  "update.found": "Update found",
  "update.taken": "Update taken",
  "update.installed": "Update installed",
  "update.waiting": "Update waiting",
  "update.failed": "Update failed",
  "update.test-again": "Upgrade's test run again",
  "card.step-begun": "Step begun",
  "card.step-ended": "Step ended",
  "card.waiting": "Card waiting",
  "card.paused": "Card paused",
  "card.resumed": "Card picked up again",
  "card.cut-off": "Card cut off",
  "card.retried": "Card tried again",
  "card.gave-up": "Card given up",
  "agent.begun": "Agent session begun",
  "agent.ended": "Agent session ended",
  "merge.asked": "Merge asked",
  "merge.step": "Merge step",
  "merge.ended": "Merge ended",
  "release.step": "Release step",
  "release.ended": "Release ended",
  "builder.switched": "Bolt switched",
  "builder.held": "Bolt holds",
  "database.started": "Test database started",
  "database.removed": "Test database removed",
  "database.unavailable": "No test database could be started",
  refused: "Refused",
  "passed-over": "Error passed over",
} as const;

export type LogEvent = keyof typeof LOG_WORDS;
export const LOG_EVENTS = Object.keys(LOG_WORDS) as LogEvent[];
